import mimetypes

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from google.genai import errors as genai_errors
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.config import MAX_UPLOAD_MB
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.family_member import FamilyMember
from app.models.report_analysis import ReportAnalysis
from app.models.user import User
from app.schemas.chat import ChatAnalyzeResponse, ReportHistoryItem, TranscribeResponse
from app.schemas.family import AssignMemberRequest
from app.services.chat_agent import analyze_symptoms_and_report
from app.services.report_parser import ALLOWED_MIME_TYPES
from app.services.transcriber import ALLOWED_AUDIO_MIME_TYPES, transcribe_audio_clip

router = APIRouter(prefix="/chat", tags=["Chat & Lab Reports"])

MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_AUDIO_BYTES = 12 * 1024 * 1024  # Up to ~12 MB voice clip


def _resolve_audio_mime(upload: UploadFile) -> str:
    content_type = (upload.content_type or "").split(";", 1)[0].strip().lower()
    if content_type in ALLOWED_AUDIO_MIME_TYPES:
        return content_type
    if upload.filename:
        guessed, _ = mimetypes.guess_type(upload.filename)
        if guessed and guessed.lower() in ALLOWED_AUDIO_MIME_TYPES:
            return guessed.lower()
    return content_type or "audio/webm"


@router.post("/transcribe", response_model=TranscribeResponse)
async def chat_transcribe(
    audio: UploadFile = File(...),
    current_user: User = Depends(get_current_user),  # noqa: ARG001
):
    mime_type = _resolve_audio_mime(audio)
    if mime_type not in ALLOWED_AUDIO_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported audio format: {mime_type}. "
                "Supported: WebM, OGG, MP4/M4A, WAV, MP3, AAC, FLAC."
            ),
        )

    data = await audio.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio clip exceeds 12 MB limit.")
    if not data:
        raise HTTPException(status_code=400, detail="Audio clip is empty.")

    try:
        return await run_in_threadpool(transcribe_audio_clip, data, mime_type)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except genai_errors.APIError as exc:
        code = getattr(exc, "code", None)
        detail = getattr(exc, "message", None) or str(exc)
        status = code if isinstance(code, int) and 400 <= code < 600 else 502
        raise HTTPException(
            status_code=status,
            detail=f"Audio transcription error ({code or 'unknown'}): {detail}",
        ) from exc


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
    language: str = Form(default="auto"),
    family_member_id: int | None = Form(default=None),
    report: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    clean_message = (message or "").strip()
    if family_member_id is not None:
        owned = (
            db.query(FamilyMember.id)
            .filter(
                FamilyMember.id == family_member_id,
                FamilyMember.user_id == current_user.id,
            )
            .first()
        )
        if not owned:
            raise HTTPException(status_code=404, detail="Selected family member not found")
    file_bytes: bytes | None = None
    mime_type: str | None = None
    file_name: str | None = None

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
        file_name = report.filename[:255]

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
            file_name,
            current_user.id,
            language,
            family_member_id,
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


@router.get("/history", response_model=list[ReportHistoryItem])
def list_report_history(
    family_member_id: int | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(ReportAnalysis).filter(ReportAnalysis.user_id == current_user.id)
    if family_member_id is not None:
        query = query.filter(ReportAnalysis.family_member_id == family_member_id)
    return query.order_by(ReportAnalysis.created_at.desc()).limit(limit).all()


@router.patch("/history/{analysis_id}/assign", response_model=ReportHistoryItem)
def assign_report_to_member(
    analysis_id: int,
    payload: AssignMemberRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(ReportAnalysis)
        .filter(
            ReportAnalysis.id == analysis_id,
            ReportAnalysis.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Report analysis not found")
    if payload.family_member_id is not None:
        owned = (
            db.query(FamilyMember.id)
            .filter(
                FamilyMember.id == payload.family_member_id,
                FamilyMember.user_id == current_user.id,
            )
            .first()
        )
        if not owned:
            raise HTTPException(status_code=404, detail="Family member not found")
    record.family_member_id = payload.family_member_id
    db.commit()
    db.refresh(record)
    return record


@router.delete("/history/{analysis_id}")
def delete_report_history(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(ReportAnalysis)
        .filter(
            ReportAnalysis.id == analysis_id,
            ReportAnalysis.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Report analysis not found")
    db.delete(record)
    db.commit()
    return {"deleted": analysis_id}
