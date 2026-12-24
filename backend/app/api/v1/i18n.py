import hashlib
import json
import re
from collections import OrderedDict
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.config import GEMINI_API_KEY, GEMINI_EXTRACT_MODEL
from app.core.database import get_db
from app.models.ui_translation import UiTranslation
from app.services.chat_agent import LANGUAGE_LABELS
from app.services.llm_client import generate_with_fallback

router = APIRouter(prefix="/i18n", tags=["Internationalization"])

# Lightweight in-memory LRU cache for live report/transcript translations
_CONTENT_CACHE: OrderedDict[str, dict] = OrderedDict()
_CONTENT_CACHE_MAX = 256


class TranslateRequest(BaseModel):
    target_language: str = Field(..., min_length=2, max_length=32)
    strings: dict[str, str]


class TranslateResponse(BaseModel):
    lang_code: str
    cached: bool
    translations: dict[str, str]


class TranslateContentRequest(BaseModel):
    target_language: str = Field(..., min_length=2, max_length=32)
    transcript: str | None = None
    clinical_report: dict | None = None
    symptoms: list[str] = Field(default_factory=list)
    findings: list[str] = Field(default_factory=list)


class TranslateContentResponse(BaseModel):
    lang_code: str
    cached: bool
    transcript: str | None = None
    clinical_report: dict | None = None
    symptoms: list[str] = Field(default_factory=list)
    findings: list[str] = Field(default_factory=list)


def _hash_payload(obj) -> str:
    canonical = json.dumps(obj, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _clean_json(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _lang_instruction(code: str) -> str:
    return LANGUAGE_LABELS.get(
        code,
        f"natural, simple everyday language corresponding to locale '{code}'",
    )


def _translate_with_gemini(target_code: str, strings: dict[str, str]) -> dict[str, str]:
    if not GEMINI_API_KEY:
        return strings

    system_prompt = (
        f"You are a professional UI localization translator. Translate EVERY JSON value "
        f"into {_lang_instruction(target_code)}.\n"
        "Rules:\n"
        "1. Keep ALL JSON keys EXACTLY identical (do NOT translate or drop any key).\n"
        "2. Keep numbers like 108, 112, 5 MB, AUC, SHAP, PDF, ECG, BMI, BP, HbA1c, WhatsApp natural and accurate.\n"
        "3. Use concise, friendly, native UI phrasing (short button labels stay short!).\n"
        "4. Return STRICT JSON object ONLY matching the exact keys."
    )

    raw_text, _ = generate_with_fallback(
        primary_model=GEMINI_EXTRACT_MODEL,
        contents=[json.dumps(strings, ensure_ascii=False)],
        config=types.GenerateContentConfig(
            system_instruction=system_prompt,
            response_mime_type="application/json",
            temperature=0.1,
        ),
        timeout_ms=15000,
    )

    cleaned = _clean_json(raw_text)
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Invalid translation payload returned by model.")

    merged: dict[str, str] = {}
    for k, orig_val in strings.items():
        val = parsed.get(k)
        merged[k] = str(val).strip() if val is not None and str(val).strip() else orig_val
    return merged


def _translate_content_with_gemini(target_code: str, payload: dict) -> dict:
    if not GEMINI_API_KEY:
        return payload

    system_prompt = (
        f"You are a precise medical & clinical report translator. Translate all human-readable "
        f"text values in the provided JSON into {_lang_instruction(target_code)}.\n"
        "CRITICAL RULES:\n"
        "1. Keep the EXACT same JSON structure, keys, array lengths, and nesting.\n"
        "2. DO NOT translate or change enum/code fields: `urgency_level` (routine|soon|urgent|emergency), "
        "`likelihood` (high|moderate|low), `status` (normal|borderline|low|high|critical), or boolean `rx_required`.\n"
        "3. Preserve EVERY medical number, unit, and test value accurately (e.g., 102°F, 186 mg/dL, 8.1%, 148/92 mmHg).\n"
        "4. Translate `voice_script` into warm, simple, natural spoken sentences ready for text-to-speech in the target language (no markdown or symbols).\n"
        "5. Keep `transcript` faithful and accurate to what the speaker said.\n"
        "6. Return STRICT JSON ONLY."
    )

    raw_text, _ = generate_with_fallback(
        primary_model=GEMINI_EXTRACT_MODEL,
        contents=[json.dumps(payload, ensure_ascii=False)],
        config=types.GenerateContentConfig(
            system_instruction=system_prompt,
            response_mime_type="application/json",
            temperature=0.1,
        ),
        timeout_ms=15000,
    )

    cleaned = _clean_json(raw_text)
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Invalid translated content payload.")

    # Safely lock enum/boolean fields from original report to guarantee UI styling stays exact
    orig_report = payload.get("clinical_report")
    new_report = parsed.get("clinical_report")
    if isinstance(orig_report, dict) and isinstance(new_report, dict):
        new_report["urgency_level"] = orig_report.get("urgency_level", "routine")
        if isinstance(orig_report.get("possible_conditions"), list) and isinstance(new_report.get("possible_conditions"), list):
            for i, orig_c in enumerate(orig_report["possible_conditions"]):
                if i < len(new_report["possible_conditions"]) and isinstance(new_report["possible_conditions"][i], dict):
                    new_report["possible_conditions"][i]["likelihood"] = orig_c.get("likelihood", "moderate")
        if isinstance(orig_report.get("biomarkers"), list) and isinstance(new_report.get("biomarkers"), list):
            for i, orig_b in enumerate(orig_report["biomarkers"]):
                if i < len(new_report["biomarkers"]) and isinstance(new_report["biomarkers"][i], dict):
                    new_report["biomarkers"][i]["status"] = orig_b.get("status", "normal")
        if isinstance(orig_report.get("medication_guidance"), list) and isinstance(new_report.get("medication_guidance"), list):
            for i, orig_m in enumerate(orig_report["medication_guidance"]):
                if i < len(new_report["medication_guidance"]) and isinstance(new_report["medication_guidance"][i], dict):
                    new_report["medication_guidance"][i]["rx_required"] = bool(orig_m.get("rx_required", False))
        parsed["clinical_report"] = new_report

    return {
        "transcript": parsed.get("transcript", payload.get("transcript")),
        "clinical_report": parsed.get("clinical_report", payload.get("clinical_report")),
        "symptoms": parsed.get("symptoms") if isinstance(parsed.get("symptoms"), list) else payload.get("symptoms", []),
        "findings": parsed.get("findings") if isinstance(parsed.get("findings"), list) else payload.get("findings", []),
    }


@router.post("/translate", response_model=TranslateResponse)
async def translate_ui_strings(
    payload: TranslateRequest,
    db: Session = Depends(get_db),
):
    code = payload.target_language.strip()
    if not payload.strings or len(payload.strings) > 250:
        raise HTTPException(status_code=400, detail="Invalid strings dictionary size.")

    if code in ("en-IN", "en-US", "auto"):
        return TranslateResponse(lang_code=code, cached=True, translations=payload.strings)

    dict_hash = _hash_payload(payload.strings)
    existing = db.query(UiTranslation).filter(UiTranslation.lang_code == code).first()
    if existing and existing.dict_hash == dict_hash and existing.translations:
        return TranslateResponse(
            lang_code=code,
            cached=True,
            translations=existing.translations,
        )

    try:
        translated = await run_in_threadpool(_translate_with_gemini, code, payload.strings)
    except genai_errors.APIError as exc:
        raise HTTPException(status_code=502, detail=f"Translation error: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Translation failed: {exc}") from exc

    if existing:
        existing.dict_hash = dict_hash
        existing.translations = translated
        existing.updated_at = datetime.now(timezone.utc)
        db.add(existing)
    else:
        db.add(
            UiTranslation(
                lang_code=code,
                dict_hash=dict_hash,
                translations=translated,
            )
        )
    db.commit()

    return TranslateResponse(lang_code=code, cached=False, translations=translated)


@router.post("/translate-content", response_model=TranslateContentResponse)
async def translate_clinical_content(payload: TranslateContentRequest):
    code = payload.target_language.strip()
    if code == "auto":
        return TranslateContentResponse(
            lang_code=code,
            cached=True,
            transcript=payload.transcript,
            clinical_report=payload.clinical_report,
            symptoms=payload.symptoms,
            findings=payload.findings,
        )

    if not payload.transcript and not payload.clinical_report and not payload.symptoms and not payload.findings:
        return TranslateContentResponse(lang_code=code, cached=True)

    source_bundle = {
        "transcript": payload.transcript,
        "clinical_report": payload.clinical_report,
        "symptoms": payload.symptoms,
        "findings": payload.findings,
    }
    cache_key = f"{code}:{_hash_payload(source_bundle)}"

    if cache_key in _CONTENT_CACHE:
        _CONTENT_CACHE.move_to_end(cache_key)
        hit = _CONTENT_CACHE[cache_key]
        return TranslateContentResponse(lang_code=code, cached=True, **hit)

    try:
        translated = await run_in_threadpool(_translate_content_with_gemini, code, source_bundle)
    except genai_errors.APIError as exc:
        raise HTTPException(status_code=502, detail=f"Content translation error: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Content translation failed: {exc}") from exc

    _CONTENT_CACHE[cache_key] = translated
    while len(_CONTENT_CACHE) > _CONTENT_CACHE_MAX:
        _CONTENT_CACHE.popitem(last=False)

    return TranslateContentResponse(lang_code=code, cached=False, **translated)
