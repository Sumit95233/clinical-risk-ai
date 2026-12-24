from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.prediction import PredictionRecord
from app.schemas.response import HistoryItem

router = APIRouter(prefix="/history", tags=["History"])


@router.get("", response_model=list[HistoryItem])
def list_history(
    disease: str | None = Query(default=None, description="heart, diabetes, or kidney"),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(PredictionRecord)
    if disease:
        query = query.filter(PredictionRecord.disease == disease.lower())
    return query.order_by(PredictionRecord.created_at.desc()).limit(limit).all()


@router.delete("/{record_id}")
def delete_history_item(record_id: int, db: Session = Depends(get_db)):
    record = db.query(PredictionRecord).filter(PredictionRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"deleted": record_id}