from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.schemas.response import PredictionResponse

DEFAULT_MEDICINE_DISCLAIMER = (
    "Medication information is strictly educational—covering OTC supportive options "
    "and prescription classes clinicians commonly evaluate. Never start, stop, or "
    "change any medicine or dosage without consulting a licensed doctor or pharmacist."
)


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


class BiomarkerReading(BaseModel):
    name: str
    value: str
    reference_range: str = ""
    status: str = "normal"  # normal | borderline | low | high | critical
    interpretation: str = ""


class PossibleCondition(BaseModel):
    name: str
    likelihood: str = "moderate"  # high | moderate | low
    reasoning: str = ""
    supporting_markers: list[str] = Field(default_factory=list)


class MedicationGuidance(BaseModel):
    category: str = "Supportive Care"
    name: str
    purpose: str
    note: str = ""
    rx_required: bool = False


class ClinicalReport(BaseModel):
    headline: str = ""
    urgency_level: str = "routine"  # routine | soon | urgent | emergency
    summary: str = ""
    voice_script: str = ""
    possible_conditions: list[PossibleCondition] = Field(default_factory=list)
    biomarkers: list[BiomarkerReading] = Field(default_factory=list)
    precautions: list[str] = Field(default_factory=list)
    lifestyle_tips: list[str] = Field(default_factory=list)
    medication_guidance: list[MedicationGuidance] = Field(default_factory=list)
    recommended_tests: list[str] = Field(default_factory=list)
    recommended_specialists: list[str] = Field(default_factory=list)
    red_flags: list[str] = Field(default_factory=list)
    medicine_disclaimer: str = DEFAULT_MEDICINE_DISCLAIMER


class ChatAnalyzeResponse(BaseModel):
    analysis_id: int | None = None
    family_member_id: int | None = None
    file_name: str | None = None
    reply: str
    extracted_symptoms: list[str] = Field(default_factory=list)
    report_findings: list[str] = Field(default_factory=list)
    ml_assessments: list[AutoRiskAssessment] = Field(default_factory=list)
    clinical_report: ClinicalReport | None = None
    model_used: str
    disclaimer: str


class TranscribeResponse(BaseModel):
    transcript: str
    detected_language: str = "Unknown"
    detected_bcp47: str = "en-US"
    model_used: str = "none"


class ReportHistoryItem(BaseModel):
    id: int
    family_member_id: int | None = None
    file_name: str | None = None
    user_message: str
    model_used: str
    urgency_level: str
    headline: str
    extracted_symptoms: list[str] = Field(default_factory=list)
    report_findings: list[str] = Field(default_factory=list)
    clinical_report: dict = Field(default_factory=dict)
    ml_assessments: list[dict] = Field(default_factory=list)
    reply: str = ""
    created_at: datetime

    model_config = {"from_attributes": True}
