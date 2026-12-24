from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.family_member import FamilyMember
from app.models.prediction import PredictionRecord
from app.models.report_analysis import ReportAnalysis
from app.models.user import User
from app.schemas.family import (
    FamilyMemberCreate,
    FamilyMemberOut,
    FamilyMemberSummary,
    FamilyMemberUpdate,
    FamilyOverviewResponse,
    FamilyRiskSnapshot,
)

router = APIRouter(prefix="/family", tags=["Family Health Vault"])

URGENCY_RANK = {
    "emergency": 4,
    "urgent": 3,
    "soon": 2,
    "routine": 1,
}

RANK_TO_LEVEL = {
    4: "emergency",
    3: "urgent",
    2: "soon",
    1: "routine",
    0: "none",
}


def _to_utc_ts(dt: datetime | None) -> float:
    if dt is None:
        return 0.0
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc).timestamp()
    return dt.astimezone(timezone.utc).timestamp()


def _dedupe_str_list(items: list[str], limit: int = 8) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for raw in items:
        s = str(raw or "").strip()
        if not s:
            continue
        key = s.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(s)
        if len(out) >= limit:
            break
    return out


def _get_owned_member(db: Session, user_id: int, member_id: int) -> FamilyMember:
    member = (
        db.query(FamilyMember)
        .filter(FamilyMember.id == member_id, FamilyMember.user_id == user_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Family member not found")
    return member


def _serialize_report(r: ReportAnalysis) -> dict:
    return {
        "id": r.id,
        "family_member_id": r.family_member_id,
        "file_name": r.file_name,
        "user_message": r.user_message,
        "model_used": r.model_used,
        "urgency_level": r.urgency_level,
        "headline": r.headline,
        "extracted_symptoms": r.extracted_symptoms or [],
        "report_findings": r.report_findings or [],
        "clinical_report": r.clinical_report or {},
        "ml_assessments": r.ml_assessments or [],
        "reply": r.reply or "",
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }


def _serialize_prediction(p: PredictionRecord) -> dict:
    return {
        "id": p.id,
        "family_member_id": p.family_member_id,
        "disease": p.disease,
        "model_name": p.model_name,
        "risk_score": p.risk_score,
        "risk_percent": round(p.risk_score * 100.0, 1),
        "risk_tier": p.risk_tier,
        "input_data": p.input_data or {},
        "top_factors": p.top_factors or [],
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


def _build_member_summary(
    member: FamilyMember,
    reports: list[ReportAnalysis],
    preds: list[PredictionRecord],
) -> FamilyMemberSummary:
    reports_sorted = sorted(reports, key=lambda r: _to_utc_ts(r.created_at), reverse=True)
    preds_sorted = sorted(preds, key=lambda p: _to_utc_ts(p.created_at), reverse=True)

    # Latest ML prediction snapshot per disease
    latest_risks: dict[str, FamilyRiskSnapshot] = {}
    high_risk_count = 0
    for p in preds_sorted:
        if p.risk_tier == "High":
            high_risk_count += 1
        if p.disease not in latest_risks:
            latest_risks[p.disease] = FamilyRiskSnapshot(
                id=p.id,
                disease=p.disease,
                risk_score=p.risk_score,
                risk_percent=round(p.risk_score * 100.0, 1),
                risk_tier=p.risk_tier,
                model_name=p.model_name,
                created_at=p.created_at,
            )

    # Determine worst clinical severity across latest reports & latest disease risk tiers
    rank = 0
    latest_urgency = ""
    latest_headline = ""
    primary_report: ReportAnalysis | None = None

    if reports_sorted:
        newest = reports_sorted[0]
        latest_urgency = newest.urgency_level or "routine"
        latest_headline = newest.headline or (newest.clinical_report or {}).get("headline", "")
        # Pick highest-urgency report within the member's 3 most recent reports for precautions focus
        top_recent = reports_sorted[:3]
        primary_report = max(
            top_recent,
            key=lambda r: (URGENCY_RANK.get((r.urgency_level or "").lower(), 0), _to_utc_ts(r.created_at)),
        )
        rank = max(rank, URGENCY_RANK.get((primary_report.urgency_level or "").lower(), 1))

    for snap in latest_risks.values():
        if snap.risk_tier == "High":
            rank = max(rank, 3)  # Urgent review needed for High calibrated risk
        elif snap.risk_tier == "Moderate":
            rank = max(rank, 2)
        else:
            rank = max(rank, 1)

    # Aggregate safety-critical guidance from recent reports
    red_flags_raw: list[str] = []
    precautions_raw: list[str] = []
    lifestyle_raw: list[str] = []
    tests_raw: list[str] = []
    specialists_raw: list[str] = []
    meds_out: list[dict] = []

    focus_reports = []
    if primary_report is not None:
        focus_reports.append(primary_report)
    for r in reports_sorted[:3]:
        if primary_report is None or r.id != primary_report.id:
            focus_reports.append(r)

    for r in focus_reports:
        cr = r.clinical_report or {}
        red_flags_raw.extend(cr.get("red_flags") or [])
        precautions_raw.extend(cr.get("precautions") or [])
        lifestyle_raw.extend(cr.get("lifestyle_tips") or [])
        tests_raw.extend(cr.get("recommended_tests") or [])
        specialists_raw.extend(cr.get("recommended_specialists") or [])
        if not meds_out and (cr.get("medication_guidance") or []):
            meds_out = list(cr.get("medication_guidance") or [])[:6]

    latest_activity_at: datetime | None = None
    candidates = []
    if reports_sorted and reports_sorted[0].created_at:
        candidates.append(reports_sorted[0].created_at)
    if preds_sorted and preds_sorted[0].created_at:
        candidates.append(preds_sorted[0].created_at)
    if candidates:
        latest_activity_at = max(candidates, key=_to_utc_ts)

    return FamilyMemberSummary(
        id=member.id,
        name=member.name,
        relation=member.relation,
        age=member.age,
        sex=member.sex,
        blood_group=member.blood_group,
        notes=member.notes or "",
        created_at=member.created_at,
        updated_at=member.updated_at,
        severity_level=RANK_TO_LEVEL[rank],
        severity_rank=rank,
        needs_attention=rank >= 2,
        report_count=len(reports_sorted),
        prediction_count=len(preds_sorted),
        high_risk_count=high_risk_count,
        latest_headline=latest_headline,
        latest_urgency=latest_urgency,
        latest_activity_at=latest_activity_at,
        latest_risks=latest_risks,
        red_flags=_dedupe_str_list(red_flags_raw, limit=8),
        precautions=_dedupe_str_list(precautions_raw, limit=8),
        lifestyle_tips=_dedupe_str_list(lifestyle_raw, limit=6),
        medication_guidance=meds_out,
        recommended_tests=_dedupe_str_list(tests_raw, limit=6),
        recommended_specialists=_dedupe_str_list(specialists_raw, limit=6),
        recent_reports=[_serialize_report(r) for r in reports_sorted[:20]],
        recent_predictions=[_serialize_prediction(p) for p in preds_sorted[:20]],
    )


@router.get("", response_model=list[FamilyMemberOut])
def list_family_members(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(FamilyMember)
        .filter(FamilyMember.user_id == current_user.id)
        .order_by(FamilyMember.name.asc())
        .all()
    )


@router.get("/overview", response_model=FamilyOverviewResponse)
def get_family_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    members = (
        db.query(FamilyMember)
        .filter(FamilyMember.user_id == current_user.id)
        .all()
    )
    all_reports = (
        db.query(ReportAnalysis)
        .filter(ReportAnalysis.user_id == current_user.id)
        .all()
    )
    all_preds = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .all()
    )

    reports_by_member: dict[int, list[ReportAnalysis]] = {}
    unassigned_reports = 0
    for r in all_reports:
        if r.family_member_id is None:
            unassigned_reports += 1
        else:
            reports_by_member.setdefault(r.family_member_id, []).append(r)

    preds_by_member: dict[int, list[PredictionRecord]] = {}
    unassigned_preds = 0
    for p in all_preds:
        if p.family_member_id is None:
            unassigned_preds += 1
        else:
            preds_by_member.setdefault(p.family_member_id, []).append(p)

    summaries = [
        _build_member_summary(
            m,
            reports_by_member.get(m.id, []),
            preds_by_member.get(m.id, []),
        )
        for m in members
    ]

    # Sort serious / urgent family members right to the top!
    summaries.sort(
        key=lambda s: (s.severity_rank, _to_utc_ts(s.latest_activity_at), s.name.lower()),
        reverse=True,
    )

    return FamilyOverviewResponse(
        total_members=len(summaries),
        attention_count=sum(1 for s in summaries if s.needs_attention),
        critical_count=sum(1 for s in summaries if s.severity_rank >= 3),
        total_reports=len(all_reports),
        total_predictions=len(all_preds),
        unassigned_reports_count=unassigned_reports,
        unassigned_predictions_count=unassigned_preds,
        members=summaries,
    )


@router.post("", response_model=FamilyMemberOut, status_code=status.HTTP_201_CREATED)
def create_family_member(
    payload: FamilyMemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = FamilyMember(
        user_id=current_user.id,
        name=payload.name.strip(),
        relation=payload.relation.strip() or "Family",
        age=payload.age,
        sex=payload.sex,
        blood_group=payload.blood_group.strip().upper() if payload.blood_group else None,
        notes=payload.notes.strip(),
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.patch("/{member_id}", response_model=FamilyMemberOut)
def update_family_member(
    member_id: int,
    payload: FamilyMemberUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = _get_owned_member(db, current_user.id, member_id)
    if payload.name is not None:
        member.name = payload.name.strip()
    if payload.relation is not None:
        member.relation = payload.relation.strip() or "Family"
    if payload.age is not None:
        member.age = payload.age
    if payload.sex is not None:
        member.sex = payload.sex
    if payload.blood_group is not None:
        member.blood_group = payload.blood_group.strip().upper() or None
    if payload.notes is not None:
        member.notes = payload.notes.strip()
    member.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(member)
    return member


@router.delete("/{member_id}")
def delete_family_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    member = _get_owned_member(db, current_user.id, member_id)
    # Safely preserve linked medical records by unlinking instead of cascading deletion
    db.query(PredictionRecord).filter(
        PredictionRecord.user_id == current_user.id,
        PredictionRecord.family_member_id == member.id,
    ).update({PredictionRecord.family_member_id: None}, synchronize_session=False)
    db.query(ReportAnalysis).filter(
        ReportAnalysis.user_id == current_user.id,
        ReportAnalysis.family_member_id == member.id,
    ).update({ReportAnalysis.family_member_id: None}, synchronize_session=False)
    db.delete(member)
    db.commit()
    return {"deleted": member_id}
