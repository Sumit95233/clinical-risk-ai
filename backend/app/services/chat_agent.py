import json
import re
from google.genai import types
from sqlalchemy.orm import Session

from app.core.config import GEMINI_API_KEY, GEMINI_MODEL
from app.models.prediction import PredictionRecord
from app.models.report_analysis import ReportAnalysis
from app.schemas.chat import (
    AutoRiskAssessment,
    BiomarkerReading,
    ChatAnalyzeResponse,
    ClinicalReport,
    DEFAULT_MEDICINE_DISCLAIMER,
    ExtractedClinicalData,
    MedicationGuidance,
    PossibleCondition,
)
from app.schemas.response import PredictionResponse
from app.services.llm_client import generate_with_fallback
from app.services.model_loader import registry
from app.services.predictor import DISCLAIMER, run_prediction
from app.services.report_parser import extract_clinical_data

MIN_REQUIRED_RULES = {
    "heart": {"min_count": 5, "key_any": {"chol", "trestbps", "thalach", "oldpeak", "ca"}},
    "diabetes": {"min_count": 3, "key_any": {"glucose", "bmi", "insulin"}},
    "kidney": {"min_count": 4, "key_any": {"sc", "bu", "hemo", "al", "sg", "pcv"}},
}

ALLOWED_KIDNEY_CATS = {
    "rbc": {"normal", "abnormal"},
    "pc": {"normal", "abnormal"},
    "pcc": {"present", "notpresent"},
    "ba": {"present", "notpresent"},
    "htn": {"yes", "no"},
    "dm": {"yes", "no"},
    "cad": {"yes", "no"},
    "appet": {"good", "poor"},
    "pe": {"yes", "no"},
    "ane": {"yes", "no"},
}

ALLOWED_URGENCY = {"routine", "soon", "urgent", "emergency"}
ALLOWED_STATUS = {"normal", "borderline", "low", "high", "critical"}
ALLOWED_LIKELIHOOD = {"high", "moderate", "low"}

LANGUAGE_LABELS = {
    "auto": "the same language the user spoke or wrote (automatically match ANY language worldwide)",
    "en-IN": "simple, easy-to-understand English",
    "en-US": "simple, easy-to-understand English",
    "hi-IN": "simple everyday Hindi in Devanagari script (सरल हिन्दी)",
    "hinglish": "simple friendly Hinglish (Hindi words written in Roman/English letters)",
    "bn-IN": "simple everyday Bengali in Bengali script (সহজ বাংলা)",
    "ta-IN": "simple everyday Tamil in Tamil script (எளிய தமிழ்)",
    "te-IN": "simple everyday Telugu in Telugu script (సరళమైన తెలుగు)",
    "mr-IN": "simple everyday Marathi in Devanagari script (सोपी मराठी)",
    "gu-IN": "simple everyday Gujarati in Gujarati script (સરળ ગુજરાતી)",
    "pa-IN": "simple everyday Punjabi in Gurmukhi script (ਆਸਾਨ ਪੰਜਾਬੀ)",
    "kn-IN": "simple everyday Kannada in Kannada script (ಸರಳ ಕನ್ನಡ)",
    "ml-IN": "simple everyday Malayalam in Malayalam script (ലളിതമായ മലയാളം)",
    "or-IN": "simple everyday Odia in Odia script (ସରଳ ଓଡ଼ିଆ)",
    "as-IN": "simple everyday Assamese in Assamese script (সহজ অসমীয়া)",
    "ur-IN": "simple everyday Urdu in Urdu script (آسان اردو)",
    "ne-NP": "simple everyday Nepali in Devanagari script (सरल नेपाली)",
    "si-LK": "simple everyday Sinhala",
    "es-ES": "simple everyday Spanish (Español)",
    "fr-FR": "simple everyday French (Français)",
    "de-DE": "simple everyday German (Deutsch)",
    "pt-BR": "simple everyday Portuguese (Português)",
    "it-IT": "simple everyday Italian (Italiano)",
    "nl-NL": "simple everyday Dutch (Nederlands)",
    "pl-PL": "simple everyday Polish (Polski)",
    "ru-RU": "simple everyday Russian (Русский)",
    "uk-UA": "simple everyday Ukrainian (Українська)",
    "tr-TR": "simple everyday Turkish (Türkçe)",
    "ar-SA": "simple everyday Arabic (العربية)",
    "fa-IR": "simple everyday Persian / Farsi (فارسی)",
    "he-IL": "simple everyday Hebrew (עברית)",
    "zh-CN": "simple everyday Simplified Chinese (简体中文)",
    "zh-TW": "simple everyday Traditional Chinese (繁體中文)",
    "ja-JP": "simple everyday Japanese (日本語)",
    "ko-KR": "simple everyday Korean (한국어)",
    "vi-VN": "simple everyday Vietnamese (Tiếng Việt)",
    "th-TH": "simple everyday Thai (ภาษาไทย)",
    "id-ID": "simple everyday Indonesian (Bahasa Indonesia)",
    "ms-MY": "simple everyday Malay (Bahasa Melayu)",
    "tl-PH": "simple everyday Filipino / Tagalog",
    "sw-KE": "simple everyday Swahili (Kiswahili)",
    "el-GR": "simple everyday Greek (Ελληνικά)",
    "sv-SE": "simple everyday Swedish (Svenska)",
    "ro-RO": "simple everyday Romanian (Română)",
    "cs-CZ": "simple everyday Czech (Čeština)",
    "hu-HU": "simple everyday Hungarian (Magyar)",
}

CLINICAL_REPORT_SYSTEM = """You are a senior clinical decision-support and accessible voice-first medical report interpretation assistant inside an Explainable Clinical Risk AI platform.

Safety & Quality Rules:
1. NEVER present a confirmed medical diagnosis or write a personal prescription dosage. Present possible conditions clearly as potential conditions/risks to confirm with a physician.
2. When a lab report (PDF/image) is attached, read EVERY visible lab test parameter, value, unit, and printed reference range carefully. Flag abnormal/critical readings accurately. Do NOT fabricate numbers not present in the report or message.
3. If calibrated ML+SHAP predictions are provided, incorporate their risk %, tier, and top SHAP driving factors clearly into the summary and supporting reasoning.
4. For `medication_guidance`, list practical, safe educational guidance:
   - OTC supportive options where appropriate (e.g., Oral Rehydration Salts, paracetamol for mild fever—explicitly noting to check allergies/contraindications with a pharmacist).
   - Commonly evaluated prescription medication CLASSES (e.g., "Biguanides (e.g., Metformin class)", "ACE Inhibitors / ARBs", "Statins", "Loop Diuretics") with `rx_required: true`, their general purpose, and note "Prescription required — discuss suitability and dosing with your physician". Never prescribe an exact personal mg dose for Rx drugs.
5. Output EVERY text field in the REQUIRED response language specified in the prompt. Use clear, warm, empathetic wording—especially in `voice_script`, which will be read aloud directly to elderly or low-literacy patients!
6. `voice_script` must be 4–6 short, natural spoken sentences (no markdown, no bullets, no symbols, no complex jargon) explaining: (a) overall urgency & possible problem, (b) top 2-3 precautions they can do right now, (c) safe reminder to ask a doctor/pharmacist before taking medicines, and (d) when to go to the hospital immediately.
7. Return STRICT JSON ONLY matching this exact schema (no markdown fences):
{
  "headline": "Short 1-line clinical takeaway (max 120 chars)",
  "urgency_level": "routine | soon | urgent | emergency",
  "summary": "2-4 sentence clear overview of findings, ML risk scores (if any), and overall picture",
  "voice_script": "4-6 short warm spoken sentences with zero markdown or jargon, ready for text-to-speech playback",
  "possible_conditions": [
    {
      "name": "Condition name",
      "likelihood": "high | moderate | low",
      "reasoning": "Why this condition is possible based on specific symptoms/biomarkers/ML scores",
      "supporting_markers": ["HbA1c 7.4%", "Fasting glucose 168 mg/dL"]
    }
  ],
  "biomarkers": [
    {
      "name": "Test name",
      "value": "Value with unit",
      "reference_range": "Standard or printed reference range",
      "status": "normal | borderline | low | high | critical",
      "interpretation": "Brief plain-language meaning"
    }
  ],
  "precautions": ["Specific actionable precautions"],
  "lifestyle_tips": ["Practical diet, hydration, sleep, exercise, or tracking tips"],
  "medication_guidance": [
    {
      "category": "OTC Supportive Care | Prescription Class (Doctor Evaluation) | Supportive Care",
      "name": "Option or drug class name",
      "purpose": "What it is commonly used for",
      "note": "Safety note / doctor discussion point (no personal Rx dosing)",
      "rx_required": true
    }
  ],
  "recommended_tests": ["Recommended confirmatory/follow-up lab tests"],
  "recommended_specialists": ["e.g., General Physician, Endocrinologist, Cardiologist, Nephrologist"],
  "red_flags": ["Specific symptoms requiring immediate emergency medical care"]
}"""


def _clean_json_text(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _as_str_list(val) -> list[str]:
    if not isinstance(val, list):
        return []
    return [str(x).strip() for x in val if x is not None and str(x).strip()]


def _parse_clinical_report(raw_text: str) -> ClinicalReport:
    cleaned = _clean_json_text(raw_text)
    parsed = None
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                parsed = json.loads(match.group(0))
            except json.JSONDecodeError:
                parsed = None

    if not isinstance(parsed, dict):
        return ClinicalReport(
            headline="Clinical Guidance Summary",
            urgency_level="routine",
            summary=(raw_text or "Unable to generate structured analysis right now.").strip(),
            medicine_disclaimer=DEFAULT_MEDICINE_DISCLAIMER,
        )

    urgency = str(parsed.get("urgency_level") or "routine").strip().lower()
    if urgency not in ALLOWED_URGENCY:
        urgency = "routine"

    conditions: list[PossibleCondition] = []
    for item in parsed.get("possible_conditions") or []:
        if not isinstance(item, dict) or not str(item.get("name") or "").strip():
            continue
        lik = str(item.get("likelihood") or "moderate").strip().lower()
        if lik not in ALLOWED_LIKELIHOOD:
            lik = "moderate"
        conditions.append(
            PossibleCondition(
                name=str(item.get("name")).strip(),
                likelihood=lik,
                reasoning=str(item.get("reasoning") or "").strip(),
                supporting_markers=_as_str_list(item.get("supporting_markers")),
            )
        )

    biomarkers: list[BiomarkerReading] = []
    for item in parsed.get("biomarkers") or []:
        if not isinstance(item, dict) or not str(item.get("name") or "").strip():
            continue
        st = str(item.get("status") or "normal").strip().lower()
        if st not in ALLOWED_STATUS:
            st = "normal"
        biomarkers.append(
            BiomarkerReading(
                name=str(item.get("name")).strip(),
                value=str(item.get("value") or "").strip(),
                reference_range=str(item.get("reference_range") or "").strip(),
                status=st,
                interpretation=str(item.get("interpretation") or "").strip(),
            )
        )

    meds: list[MedicationGuidance] = []
    for item in parsed.get("medication_guidance") or []:
        if not isinstance(item, dict) or not str(item.get("name") or "").strip():
            continue
        category = str(item.get("category") or "Supportive Care").strip()
        rx_val = item.get("rx_required")
        rx_required = bool(rx_val) if isinstance(rx_val, bool) else ("prescription" in category.lower() or "rx" in category.lower())
        meds.append(
            MedicationGuidance(
                category=category,
                name=str(item.get("name")).strip(),
                purpose=str(item.get("purpose") or "").strip(),
                note=str(item.get("note") or "").strip(),
                rx_required=rx_required,
            )
        )

    summary_text = str(parsed.get("summary") or "").strip()
    voice_script = str(parsed.get("voice_script") or "").strip() or summary_text

    return ClinicalReport(
        headline=str(parsed.get("headline") or "Clinical Report Summary").strip(),
        urgency_level=urgency,
        summary=summary_text,
        voice_script=voice_script,
        possible_conditions=conditions,
        biomarkers=biomarkers,
        precautions=_as_str_list(parsed.get("precautions")),
        lifestyle_tips=_as_str_list(parsed.get("lifestyle_tips")),
        medication_guidance=meds,
        recommended_tests=_as_str_list(parsed.get("recommended_tests")),
        recommended_specialists=_as_str_list(parsed.get("recommended_specialists")),
        red_flags=_as_str_list(parsed.get("red_flags")),
        medicine_disclaimer=DEFAULT_MEDICINE_DISCLAIMER,
    )


def _render_markdown_reply(report: ClinicalReport) -> str:
    parts: list[str] = []
    if report.summary:
        parts.append(report.summary)
    if report.possible_conditions:
        parts.append("### Possible Conditions to Discuss")
        for c in report.possible_conditions:
            parts.append(f"- **{c.name}** ({c.likelihood.title()} likelihood): {c.reasoning}")
    if report.precautions:
        parts.append("### Precautions")
        for p in report.precautions:
            parts.append(f"- {p}")
    if report.medication_guidance:
        parts.append("### Medication Guidance (Educational)")
        for m in report.medication_guidance:
            tag = "Rx Class" if m.rx_required else "Supportive / OTC"
            parts.append(f"- **{m.name}** *({tag})*: {m.purpose}")
    if report.red_flags:
        parts.append("### Red Flags (Seek Urgent Care)")
        for r in report.red_flags:
            parts.append(f"- {r}")
    return "\n\n".join(parts) if parts else (report.headline or "Analysis complete.")


def _sanitize_for_model(disease: str, values: dict) -> dict:
    if disease not in registry.artifacts:
        return {}
    artifact = registry.artifacts[disease]
    valid_feats = set(artifact["raw_features"])
    cleaned = {}
    for k, v in values.items():
        if k not in valid_feats or v is None:
            continue
        if disease == "kidney" and k in ALLOWED_KIDNEY_CATS:
            if str(v).lower() in ALLOWED_KIDNEY_CATS[k]:
                cleaned[k] = str(v).lower()
        else:
            cleaned[k] = v
    return cleaned


def _maybe_run_ml_models(
    extracted: ExtractedClinicalData,
    db: Session,
    user_id: int | None = None,
    family_member_id: int | None = None,
) -> list[AutoRiskAssessment]:
    assessments: list[AutoRiskAssessment] = []
    disease_payloads = {
        "heart": extracted.heart,
        "diabetes": extracted.diabetes,
        "kidney": extracted.kidney,
    }

    for disease, raw_vals in disease_payloads.items():
        cleaned = _sanitize_for_model(disease, raw_vals)
        rule = MIN_REQUIRED_RULES[disease]
        has_key = bool(set(cleaned.keys()) & rule["key_any"])
        if len(cleaned) < rule["min_count"] or not has_key:
            continue

        artifact = registry.artifacts[disease]
        all_feats = artifact["raw_features"]
        provided = sorted(cleaned.keys())
        imputed = [f for f in all_feats if f not in cleaned]

        result = run_prediction(disease, cleaned)
        record = PredictionRecord(
            user_id=user_id,
            family_member_id=family_member_id,
            disease=disease,
            model_name=result["model_name"],
            risk_score=result["risk_score"],
            risk_tier=result["risk_tier"],
            input_data=cleaned,
            top_factors=result["top_factors"],
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        result["id"] = record.id

        assessments.append(
            AutoRiskAssessment(
                disease=disease,
                provided_fields=provided,
                imputed_fields=imputed,
                prediction=PredictionResponse(**result),
            )
        )
    return assessments


def analyze_symptoms_and_report(
    message: str,
    db: Session,
    file_bytes: bytes | None = None,
    mime_type: str | None = None,
    file_name: str | None = None,
    user_id: int | None = None,
    language: str = "auto",
    family_member_id: int | None = None,
) -> ChatAnalyzeResponse:
    if not GEMINI_API_KEY:
        msg = (
            "**GEMINI_API_KEY is not configured.**\n\n"
            "1. Create a free API key at https://aistudio.google.com/apikey\n"
            "2. Add `GEMINI_API_KEY=your_key_here` to `backend/.env`\n"
            "3. Restart or reload the backend server and try again."
        )
        return ChatAnalyzeResponse(
            file_name=file_name,
            reply=msg,
            extracted_symptoms=[],
            report_findings=[],
            ml_assessments=[],
            clinical_report=None,
            model_used="none",
            disclaimer=DISCLAIMER,
        )

    extracted = extract_clinical_data(message, file_bytes=file_bytes, mime_type=mime_type)
    ml_assessments = _maybe_run_ml_models(
        extracted,
        db,
        user_id=user_id,
        family_member_id=family_member_id,
    )

    ml_summary = [
        {
            "disease": a.disease,
            "risk_percent": a.prediction.risk_percent,
            "risk_tier": a.prediction.risk_tier,
            "provided_fields": a.provided_fields,
            "imputed_fields_count": len(a.imputed_fields),
            "top_shap_factors": [f.model_dump() for f in a.prediction.top_factors[:5]],
        }
        for a in ml_assessments
    ]

    lang_key = (language or "auto").strip()
    if lang_key in LANGUAGE_LABELS:
        lang_instruction = LANGUAGE_LABELS[lang_key]
    else:
        lang_instruction = f"simple, everyday language corresponding to locale '{lang_key}' (clear and jargon-free)"

    context_prompt = (
        f"REQUIRED RESPONSE LANGUAGE: {lang_instruction}\n"
        f"User message: {message.strip() or 'Please perform a complete structured clinical analysis of the attached lab report.'}\n\n"
        f"Extracted symptoms: {json.dumps(extracted.symptoms)}\n"
        f"Notable report findings: {json.dumps(extracted.report_findings)}\n"
        f"Extracted vitals/labs: {json.dumps({'heart': extracted.heart, 'diabetes': extracted.diabetes, 'kidney': extracted.kidney})}\n"
        f"Triggered calibrated ML+SHAP assessments: {json.dumps(ml_summary)}"
    )

    contents = [context_prompt]
    if file_bytes and mime_type:
        contents.insert(0, types.Part.from_bytes(data=file_bytes, mime_type=mime_type))

    raw_json, model_used = generate_with_fallback(
        primary_model=GEMINI_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=CLINICAL_REPORT_SYSTEM,
            response_mime_type="application/json",
        ),
    )

    clinical_report = _parse_clinical_report(raw_json)
    reply_text = _render_markdown_reply(clinical_report)

    analysis_id = None
    if user_id is not None:
        saved = ReportAnalysis(
            user_id=user_id,
            family_member_id=family_member_id,
            file_name=file_name,
            user_message=message.strip() or "Analyze attached lab report.",
            model_used=model_used,
            urgency_level=clinical_report.urgency_level,
            headline=clinical_report.headline[:300],
            extracted_symptoms=extracted.symptoms,
            report_findings=extracted.report_findings,
            clinical_report=clinical_report.model_dump(),
            ml_assessments=[a.model_dump() for a in ml_assessments],
            reply=reply_text,
        )
        db.add(saved)
        db.commit()
        db.refresh(saved)
        analysis_id = saved.id

    return ChatAnalyzeResponse(
        analysis_id=analysis_id,
        family_member_id=family_member_id,
        file_name=file_name,
        reply=reply_text,
        extracted_symptoms=extracted.symptoms,
        report_findings=extracted.report_findings,
        ml_assessments=ml_assessments,
        clinical_report=clinical_report,
        model_used=model_used,
        disclaimer=DISCLAIMER,
    )
