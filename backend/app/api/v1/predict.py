from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.family_member import FamilyMember
from app.models.prediction import PredictionRecord
from app.models.user import User
from app.schemas.diabetes import DiabetesInput
from app.schemas.heart import HeartInput
from app.schemas.kidney import KidneyInput
from app.schemas.response import PredictionResponse
from app.services.model_loader import registry
from app.services.predictor import run_prediction

router = APIRouter(prefix="/predict", tags=["Predictions"])


def _predict_and_save(
    disease: str,
    payload: dict,
    db: Session,
    user_id: int,
    family_member_id: int | None = None,
) -> PredictionResponse:
    if family_member_id is not None:
        owned = (
            db.query(FamilyMember.id)
            .filter(
                FamilyMember.id == family_member_id,
                FamilyMember.user_id == user_id,
            )
            .first()
        )
        if not owned:
            raise HTTPException(status_code=404, detail="Selected family member not found")
    result = run_prediction(disease, payload)
    record = PredictionRecord(
        user_id=user_id,
        family_member_id=family_member_id,
        disease=disease,
        model_name=result["model_name"],
        risk_score=result["risk_score"],
        risk_tier=result["risk_tier"],
        input_data=payload,
        top_factors=result["top_factors"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    result["id"] = record.id
    return PredictionResponse(**result)


@router.get("/metadata")
def get_models_metadata():
    return registry.metadata


@router.post("/heart", response_model=PredictionResponse)
def predict_heart(
    data: HeartInput,
    family_member_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _predict_and_save("heart", data.model_dump(), db, current_user.id, family_member_id)


@router.post("/diabetes", response_model=PredictionResponse)
def predict_diabetes(
    data: DiabetesInput,
    family_member_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _predict_and_save("diabetes", data.model_dump(), db, current_user.id, family_member_id)


@router.post("/kidney", response_model=PredictionResponse)
def predict_kidney(
    data: KidneyInput,
    family_member_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _predict_and_save("kidney", data.model_dump(), db, current_user.id, family_member_id)


@router.get("/features/{disease}")
def get_disease_features(disease: str):
    if disease not in registry.metadata:
        raise HTTPException(status_code=404, detail=f"Unknown disease: {disease}")
    return registry.metadata[disease]["features"]
