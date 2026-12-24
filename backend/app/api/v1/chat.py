import mimetypes

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google.genai import errors as genai_errors
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.config import MAX_UPLOAD_MB
from app.core.database import get_db
from app.schemas.chat import ChatAnalyzeResponse
from app.services.chat_agent import analyze_symptoms_and_report
from app.services.report_parser import ALLOWED_MIME_TYPES

router = APIRouter(prefix="/chat", tags=["Chat"])

MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024


def _resolve_mime_type(upload: UploadFile) -> str | None:
    content_type = (upload.content_type or "").split(";", 1)[0].strip().lower()
    if content_type in ALLOWED_MIME_TYPES:
        return content_type
    if upload.filename:
        guessed, _ = mimetypes.guess_type(upload.filename)
        if guessed and guessed.lower() in ALLOWED_MIME_TYPES:
            return guessed.lower()
    return content_type or None


@router.post("/analyze", response_model=ChatAnalyzeResponse)
async def chat_analyze(
    message: str = Form(default=""),
    report: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
):
    clean_message = (message or "").strip()
    file_bytes: bytes | None = None
    mime_type: str | None = None

    if report is not None and report.filename:
        mime_type = _resolve_mime_type(report)
        if mime_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Unsupported file type: {mime_type or 'unknown'}. "
                    "Allowed types: PDF, JPEG, PNG, WebP."
                ),
            )

        data = await report.read(MAX_UPLOAD_BYTES + 1)
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds the {MAX_UPLOAD_MB} MB upload limit.",
            )
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        file_bytes = data

    if not clean_message and file_bytes is None:
        raise HTTPException(
            status_code=400,
            detail="Please provide a symptom description or attach a lab report.",
        )

    try:
        return await run_in_threadpool(
            analyze_symptoms_and_report,
            clean_message,
            db,
            file_bytes,
            mime_type,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except genai_errors.APIError as exc:
        code = getattr(exc, "code", None)
        detail = getattr(exc, "message", None) or str(exc)
        status = code if isinstance(code, int) and 400 <= code < 600 else 502
        raise HTTPException(
            status_code=status,
            detail=f"Gemini API error ({code or 'unknown'}): {detail}",
        ) from exc
