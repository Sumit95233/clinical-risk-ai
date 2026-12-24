from pydantic import BaseModel, Field


class DiabetesInput(BaseModel):
    pregnancies: int = Field(..., ge=0, le=20, examples=[2])
    glucose: float = Field(..., ge=40, le=300, description="Plasma glucose (mg/dL)", examples=[148])
    blood_pressure: float = Field(..., ge=30, le=200, description="Diastolic BP (mm Hg)", examples=[76])
    skin_thickness: float | None = Field(default=None, ge=0, le=100, examples=[30])
    insulin: float | None = Field(default=None, ge=0, le=900, examples=[125])
    bmi: float = Field(..., ge=10, le=70, examples=[31.5])
    diabetes_pedigree: float = Field(..., ge=0, le=3, examples=[0.48])
    age: int = Field(..., ge=18, le=120, examples=[44])