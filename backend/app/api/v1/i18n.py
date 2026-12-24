import hashlib
import json
import re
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


class TranslateRequest(BaseModel):
    target_language: str = Field(..., min_length=2, max_length=32)
    strings: dict[str, str]


class TranslateResponse(BaseModel):
    lang_code: str
    cached: bool
    translations: dict[str, str]


def _hash_strings(strings: dict[str, str]) -> str:
    canonical = json.dumps(strings, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _clean_json(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _translate_with_gemini(target_code: str, strings: dict[str, str]) -> dict[str, str]:
    if not GEMINI_API_KEY:
        return strings

    lang_desc = LANGUAGE_LABELS.get(
        target_code,
        f"natural, simple everyday language corresponding to locale '{target_code}'",
    )

    system_prompt = (
        f"You are a professional UI localization translator. Translate EVERY JSON value "
        f"into {lang_desc}.\n"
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

    dict_hash = _hash_strings(payload.strings)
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
