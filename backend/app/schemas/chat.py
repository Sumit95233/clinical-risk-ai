from typing import Any

from pydantic import BaseModel, Field

from app.schemas.response import PredictionResponse


class ExtractedClinicalData(BaseModel):
    symptoms: list[str] = Field(default_factory=list)
    report_findings: list[str] = Field(default_factory=list)
    heart: dict[str, Any] = Field(default_factory=dict)
    diabetes: dict[str, Any] = Field(default_factory=dict)
    kidney: dict[str, Any] = Field(default_factory=dict)


class AutoRiskAssessment(BaseModel):
    disease: str
    provided_fields: list[str]
    imputed_fields: list[str]
    prediction: PredictionResponse


class ChatAnalyzeResponse(BaseModel):
    reply: str
    extracted_symptoms: list[str] = Field(default_factory=list)
    report_findings: list[str] = Field(default_factory=list)
    ml_assessments: list[AutoRiskAssessment] = Field(default_factory=list)
    model_used: str
    disclaimer: str
