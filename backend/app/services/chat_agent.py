import json
from google.genai import types
from sqlalchemy.orm import Session

from app.core.config import GEMINI_API_KEY, GEMINI_MODEL
from app.models.prediction import PredictionRecord
from app.schemas.chat import AutoRiskAssessment, ChatAnalyzeResponse, ExtractedClinicalData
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

CLINICAL_ASSISTANT_SYSTEM = """You are an educational healthcare triage assistant inside an Explainable Clinical Risk AI app.
Rules:
1. Never claim a confirmed medical diagnosis. Present possibilities clearly as potential conditions to discuss with a doctor.
2. If ML model predictions (with SHAP factors) are provided, summarize the risk %, tier, and top driving factors clearly—and note if any fields were estimated using dataset medians.
3. Organize your reply concisely in Markdown with these sections:
   - **Possible Conditions to Discuss** (bullet list with brief reasoning tied to user symptoms/report values)
   - **Key Risk / Lab Insights** (referencing report findings or ML+SHAP scores if present)
   - **Suggested Precautions & Next Steps** (practical home care or recommended lab tests / specialist type)
   - **Red Flags (Seek Urgent Care If...)**
4. Reply in the same language the user used (English, Hindi, or Hinglish).
5. Keep tone calm, clear, and supportive."""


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
) -> ChatAnalyzeResponse:
    if not GEMINI_API_KEY:
        return ChatAnalyzeResponse(
            reply=(
                "**GEMINI_API_KEY set nahi hai.**\n\n"
                "1. Free API key banaiye: https://aistudio.google.com/apikey\n"
                "2. `backend/.env` mein add kijiye: `GEMINI_API_KEY=your_key_here`\n"
                "3. Server auto-reload ke baad dobara try kijiye."
            ),
            extracted_symptoms=[],
            report_findings=[],
            ml_assessments=[],
            model_used="none",
            disclaimer=DISCLAIMER,
        )

    extracted = extract_clinical_data(message, file_bytes=file_bytes, mime_type=mime_type)
    ml_assessments = _maybe_run_ml_models(extracted, db)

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

    context_prompt = (
        f"User message: {message.strip() or 'Please analyze the attached lab report.'}\n\n"
        f"Extracted symptoms: {json.dumps(extracted.symptoms)}\n"
        f"Report findings: {json.dumps(extracted.report_findings)}\n"
        f"Triggered ML+SHAP assessments: {json.dumps(ml_summary)}"
    )

    contents = [context_prompt]
    if file_bytes and mime_type:
        contents.insert(0, types.Part.from_bytes(data=file_bytes, mime_type=mime_type))

    reply_text, model_used = generate_with_fallback(
        primary_model=GEMINI_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=CLINICAL_ASSISTANT_SYSTEM,
        ),
    )

    return ChatAnalyzeResponse(
        reply=reply_text or "Unable to generate a response right now.",
        extracted_symptoms=extracted.symptoms,
        report_findings=extracted.report_findings,
        ml_assessments=ml_assessments,
        model_used=model_used,
        disclaimer=DISCLAIMER,
    )