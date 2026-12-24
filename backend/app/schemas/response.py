from datetime import datetime
from pydantic import BaseModel


class ShapFactor(BaseModel):
    feature: str
    impact: float
    direction: str
    value: float | str | None = None


class PredictionResponse(BaseModel):
    id: int | None = None
    disease: str
    model_name: str
    risk_score: float
    risk_percent: float
    risk_tier: str
    base_value: float
    top_factors: list[ShapFactor]
    model_metrics: dict
    disclaimer: str


class HistoryItem(BaseModel):
    id: int
    family_member_id: int | None = None
    disease: str
    model_name: str
    risk_score: float
    risk_tier: str
    input_data: dict
    top_factors: list[dict]
    created_at: datetime

    model_config = {"from_attributes": True}