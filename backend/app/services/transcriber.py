import json
import re
from google.genai import types

from app.core.config import GEMINI_API_KEY, GEMINI_EXTRACT_MODEL
from app.schemas.chat import TranscribeResponse
from app.services.llm_client import generate_with_fallback

ALLOWED_AUDIO_MIME_TYPES = {
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/m4a",
    "audio/x-m4a",
    "audio/aac",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/flac",
}

TRANSCRIBE_SYSTEM = """You are an ultra-accurate multilingual medical speech-to-text transcription engine.
Listen carefully to the user's audio in ANY language, accent, dialect, or mixed-language speech (including Hindi, Hinglish, Bengali, Tamil, Telugu, Marathi, Gujarati, Punjabi, Kannada, Malayalam, Odia, Assamese, Bhojpuri, Urdu, English, Spanish, French, German, Arabic, Chinese, Japanese, Korean, Russian, Portuguese, Turkish, Indonesian, Swahili, Nepali, Thai, Vietnamese, etc.).

CRITICAL RULES:
1. Transcribe EXACTLY what the speaker said—word for word—without summarizing, translating, or answering the question.
2. Pay special attention to medical terms, symptoms, medicine names, and NUMBERS (for example: temperature like 102 F / 38.9 C, blood pressure like 140/90, blood sugar like 186 mg/dL, HbA1c, creatinine, days like "3 din"). Never distort numbers (e.g., do not turn "one hundred two" / "ek so do" into "120").
3. Preserve the natural script/language spoken:
   - If pure English -> English script.
   - If Hindi / Devanagari speech -> clean Devanagari Hindi (or keep English medical terms natural if mixed).
   - If any other language -> that language's standard script.
4. Ignore background noise or brief silence; if no intelligible speech is heard, return an empty string for `transcript`.
5. Return STRICT JSON ONLY matching this schema (no markdown fences):
{
  "transcript": "exact verbatim transcription of what the user said",
  "detected_language": "human-readable language name (e.g., Hindi, Hinglish, English, Bengali, Spanish, Arabic)",
  "detected_bcp47": "best BCP-47 locale tag (e.g., hi-IN, en-IN, bn-IN, ta-IN, es-ES, ar-SA, fr-FR, zh-CN)"
}"""


def _clean_json(raw: str) -> str:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def transcribe_audio_clip(audio_bytes: bytes, mime_type: str) -> TranscribeResponse:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")

    # Normalize non-standard audio MIME variants for Gemini API
    norm_mime = (mime_type or "audio/webm").split(";", 1)[0].strip().lower()
    if norm_mime == "audio/x-m4a":
        norm_mime = "audio/m4a"
    elif norm_mime == "audio/x-wav":
        norm_mime = "audio/wav"
    elif norm_mime == "audio/mp3":
        norm_mime = "audio/mpeg"

    contents = [
        types.Part.from_bytes(data=audio_bytes, mime_type=norm_mime),
        "Transcribe the spoken audio verbatim with exact medical terms and numbers. Detect the language automatically. Return JSON only.",
    ]

    raw_text, model_used = generate_with_fallback(
        primary_model=GEMINI_EXTRACT_MODEL,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=TRANSCRIBE_SYSTEM,
            response_mime_type="application/json",
            temperature=0.0,
        ),
    )

    parsed = None
    cleaned = _clean_json(raw_text)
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
        return TranscribeResponse(
            transcript=cleaned,
            detected_language="Auto-detected",
            detected_bcp47="en-US",
            model_used=model_used,
        )

    return TranscribeResponse(
        transcript=str(parsed.get("transcript") or "").strip(),
        detected_language=str(parsed.get("detected_language") or "Auto-detected").strip(),
        detected_bcp47=str(parsed.get("detected_bcp47") or "en-US").strip(),
        model_used=model_used,
    )
