from typing import Literal
from pydantic import BaseModel, Field


class KidneyInput(BaseModel):
    age: float = Field(..., ge=1, le=120, examples=[52])
    bp: float = Field(..., ge=40, le=200, description="Blood pressure (mm Hg)", examples=[80])
    sg: float | None = Field(default=None, ge=1.000, le=1.040, description="Specific gravity", examples=[1.02])
    al: float | None = Field(default=None, ge=0, le=5, description="Albumin", examples=[1])
    su: float | None = Field(default=None, ge=0, le=5, description="Sugar", examples=[0])
    bgr: float | None = Field(default=None, ge=20, le=600, description="Blood glucose random", examples=[140])
    bu: float | None = Field(default=None, ge=1, le=450, description="Blood urea", examples=[48])
    sc: float | None = Field(default=None, ge=0.1, le=80, description="Serum creatinine", examples=[1.3])
    sod: float | None = Field(default=None, ge=1, le=200, description="Sodium", examples=[138])
    pot: float | None = Field(default=None, ge=1, le=50, description="Potassium", examples=[4.4])
    hemo: float | None = Field(default=None, ge=2, le=20, description="Hemoglobin", examples=[12.5])
    pcv: float | None = Field(default=None, ge=5, le=60, description="Packed cell volume", examples=[39])
    wc: float | None = Field(default=None, ge=1000, le=30000, description="WBC count", examples=[8200])
    rc: float | None = Field(default=None, ge=1.5, le=9, description="RBC count", examples=[4.6])
    rbc: Literal["normal", "abnormal"] | None = "normal"
    pc: Literal["normal", "abnormal"] | None = "normal"
    pcc: Literal["notpresent", "present"] | None = "notpresent"
    ba: Literal["notpresent", "present"] | None = "notpresent"
    htn: Literal["yes", "no"] | None = "no"
    dm: Literal["yes", "no"] | None = "no"
    cad: Literal["yes", "no"] | None = "no"
    appet: Literal["good", "poor"] | None = "good"
    pe: Literal["yes", "no"] | None = "no"
    ane: Literal["yes", "no"] | None = "no"