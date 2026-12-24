import json
import re
from google.genai import types

from app.core.config import GEMINI_EXTRACT_MODEL
from app.schemas.chat import ExtractedClinicalData
from app.services.llm_client import generate_with_fallback

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}

EXTRACTION_PROMPT = """You are a clinical data extraction engine.
Read the user message and any attached lab report (image or PDF).
Extract ONLY values explicitly stated. Never guess, fabricate, or estimate missing numbers.

Return STRICT JSON matching this exact shape (use null or omit keys not present):
{
  "symptoms": ["list of symptoms mentioned by the user"],
  "report_findings": ["concise bullet strings of abnormal or notable findings from the report"],
  "heart": {
    "age": number_or_null,
    "sex": "1 for male, 0 for female, or null",
    "cp": "0=typical angina, 1=atypical, 2=non-anginal, 3=asymptomatic, or null",
    "trestbps": number_or_null,
    "chol": number_or_null,
    "fbs": "1 if fasting blood sugar > 120 mg/dL, 0 if <= 120, or null",
    "restecg": "0, 1, or 2, or null",
    "thalach": number_or_null,
    "exang": "1 if exercise-induced angina yes, 0 if no, or null",
    "oldpeak": number_or_null,
    "slope": "0, 1, or 2, or null",
    "ca": "0 to 4, or null",
    "thal": "0 to 3, or null"
  },
  "diabetes": {
    "pregnancies": number_or_null,
    "glucose": number_or_null,
    "blood_pressure": "diastolic BP in mm Hg or null",
    "skin_thickness": number_or_null,
    "insulin": number_or_null,
    "bmi": number_or_null,
    "diabetes_pedigree": number_or_null,
    "age": number_or_null
  },
  "kidney": {
    "age": number_or_null,
    "bp": number_or_null,
    "sg": number_or_null,
    "al": number_or_null,
    "su": number_or_null,
    "bgr": number_or_null,
    "bu": number_or_null,
    "sc": "serum creatinine mg/dL or null",
    "sod": number_or_null,
    "pot": number_or_null,
    "hemo": number_or_null,
    "pcv": number_or_null,
    "wc": "WBC count e.g. 8200 or null",
    "rc": "RBC count millions/cmm e.g. 4.6 or null",
    "rbc": "normal | abnormal | null",
    "pc": "normal | abnormal | null",
    "pcc": "present | notpresent | null",
    "ba": "present | notpresent | null",
    "htn": "yes | no | null",
    "dm": "yes | no | null",
    "cad": "yes | no | null",
    "appet": "good | poor | null",
    "pe": "yes | no | null",
    "ane": "yes | no | null"
  }
}

Return JSON only, with no markdown fences or extra commentary."""


def _clean_json_text(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _drop_nulls(data: dict) -> dict:
    cleaned = {}
    for k, v in (data or {}).items():
        if v is None:
            continue
        if isinstance(v, str):
            val = v.strip()
            if not val or val.lower() == "null":
                continue
            cleaned[k] = val
        else:
            cleaned[k] = v
    return cleaned


def extract_clinical_data(
    message: str,
    file_bytes: bytes | None = None,
    mime_type: str | None = None,
) -> ExtractedClinicalData:
    contents = [EXTRACTION_PROMPT]
    if file_bytes and mime_type:
        contents.append(types.Part.from_bytes(data=file_bytes, mime_type=mime_type))
    if message.strip():
        contents.append(f"User message:\n{message.strip()}")

    raw_text, _ = generate_with_fallback(
        primary_model=GEMINI_EXTRACT_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(response_mime_type="application/json"),
    )

    try:
        parsed = json.loads(_clean_json_text(raw_text))
    except json.JSONDecodeError:
        return ExtractedClinicalData()

    def _coerce_dict(raw_d: dict | None, string_fields: set[str] | None = None) -> dict:
        if not isinstance(raw_d, dict):
            return {}
        out = {}
        str_set = string_fields or set()
        int_fields = {"sex", "cp", "fbs", "restecg", "exang", "slope", "ca", "thal", "pregnancies", "age"}
        for k, v in _drop_nulls(raw_d).items():
            if k in str_set:
                out[k] = str(v).lower()
            else:
                try:
                    num = float(v)
                    out[k] = int(num) if num.is_integer() and k in int_fields else num
                except (TypeError, ValueError):
                    continue
        return out

    if not isinstance(parsed, dict):
        return ExtractedClinicalData()

    raw_symptoms = parsed.get("symptoms") or []
    raw_findings = parsed.get("report_findings") or []
    if not isinstance(raw_symptoms, list):
        raw_symptoms = []
    if not isinstance(raw_findings, list):
        raw_findings = []

    kidney_str_cols = {"rbc", "pc", "pcc", "ba", "htn", "dm", "cad", "appet", "pe", "ane"}
    return ExtractedClinicalData(
        symptoms=[str(s).strip() for s in raw_symptoms if s is not None and str(s).strip()],
        report_findings=[str(f).strip() for f in raw_findings if f is not None and str(f).strip()],
        heart=_coerce_dict(parsed.get("heart")),
        diabetes=_coerce_dict(parsed.get("diabetes")),
        kidney=_coerce_dict(parsed.get("kidney"), kidney_str_cols),
    )