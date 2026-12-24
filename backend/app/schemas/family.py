from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

AllowedSex = Literal["male", "female", "other"]


class FamilyMemberCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    relation: str = Field(default="Family", min_length=1, max_length=40)
    age: int = Field(..., ge=1, le=120)
    sex: AllowedSex
    blood_group: str | None = Field(default=None, max_length=10)
    notes: str = Field(default="", max_length=1000)


class FamilyMemberUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    relation: str | None = Field(default=None, min_length=1, max_length=40)
    age: int | None = Field(default=None, ge=1, le=120)
    sex: AllowedSex | None = None
    blood_group: str | None = Field(default=None, max_length=10)
    notes: str | None = Field(default=None, max_length=1000)


class FamilyMemberOut(BaseModel):
    id: int
    name: str
    relation: str
    age: int
    sex: str
    blood_group: str | None = None
    notes: str = ""
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AssignMemberRequest(BaseModel):
    family_member_id: int | None = None


class FamilyRiskSnapshot(BaseModel):
    id: int
    disease: str
    risk_score: float
    risk_percent: float
    risk_tier: str
    model_name: str
    created_at: datetime


class FamilyMemberSummary(FamilyMemberOut):
    severity_level: str = "none"  # emergency | urgent | soon | routine | none
    severity_rank: int = 0  # 4 | 3 | 2 | 1 | 0
    needs_attention: bool = False
    report_count: int = 0
    prediction_count: int = 0
    high_risk_count: int = 0
    latest_headline: str = ""
    latest_urgency: str = ""
    latest_activity_at: datetime | None = None
    latest_risks: dict[str, FamilyRiskSnapshot] = Field(default_factory=dict)
    red_flags: list[str] = Field(default_factory=list)
    precautions: list[str] = Field(default_factory=list)
    lifestyle_tips: list[str] = Field(default_factory=list)
    medication_guidance: list[dict] = Field(default_factory=list)
    recommended_tests: list[str] = Field(default_factory=list)
    recommended_specialists: list[str] = Field(default_factory=list)
    recent_reports: list[dict] = Field(default_factory=list)
    recent_predictions: list[dict] = Field(default_factory=list)


class FamilyOverviewResponse(BaseModel):
    total_members: int
    attention_count: int
    critical_count: int
    total_reports: int
    total_predictions: int
    unassigned_reports_count: int
    unassigned_predictions_count: int
    members: list[FamilyMemberSummary]
