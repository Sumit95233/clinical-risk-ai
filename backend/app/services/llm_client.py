import time
from google import genai
from google.genai import errors, types

from app.core.config import GEMINI_API_KEY, GEMINI_FALLBACK_MODELS

RETRYABLE_STATUS_CODES = {429, 500, 503, 504}


def generate_with_fallback(
    primary_model: str,
    contents: list,
    config: types.GenerateContentConfig | None = None,
) -> tuple[str, str]:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")

    # Preserve order while deduplicating models
    models_to_try = list(dict.fromkeys([primary_model, *GEMINI_FALLBACK_MODELS]))
    client = genai.Client(api_key=GEMINI_API_KEY)
    last_error = None

    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
            return (response.text or "").strip(), model_name
        except errors.APIError as exc:
            status_code = getattr(exc, "code", None)
            if status_code in RETRYABLE_STATUS_CODES:
                last_error = exc
                time.sleep(0.5)
                continue
            raise

    raise RuntimeError(f"All Gemini models unavailable: {last_error}")