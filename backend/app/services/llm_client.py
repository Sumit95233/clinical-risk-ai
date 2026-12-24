import time
from google import genai
from google.genai import errors, types

from app.core.config import GEMINI_API_KEY, GEMINI_FALLBACK_MODELS

RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


def generate_with_fallback(
    primary_model: str,
    contents: list,
    config: types.GenerateContentConfig | None = None,
    timeout_ms: int = 28000,
) -> tuple[str, str]:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")

    # Preserve order while deduplicating models
    models_to_try = list(dict.fromkeys([primary_model, *GEMINI_FALLBACK_MODELS]))
    client = genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            timeout=max(int(timeout_ms), 12000),
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )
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
                time.sleep(0.35)
                continue
            raise
        except Exception as exc:
            # Fail over immediately on network/read timeouts from a stalled endpoint
            err_name = type(exc).__name__.lower()
            if "timeout" in err_name or "timed out" in str(exc).lower() or "connection" in err_name:
                last_error = exc
                continue
            raise

    err_str = str(last_error or "")
    if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower():
        raise RuntimeError(
            "AI free-tier daily quota is temporarily exhausted across all configured models. "
            "Please wait for quota reset or update GEMINI_API_KEY in backend/.env."
        )
    raise RuntimeError(
        "AI service is temporarily busy across all fallback models. Please try again in a few seconds."
    )
