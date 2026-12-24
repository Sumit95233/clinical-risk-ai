from pydantic import BaseModel, Field


class HeartInput(BaseModel):
    age: int = Field(..., ge=18, le=120, examples=[55])
    sex: int = Field(..., ge=0, le=1, description="0=Female, 1=Male", examples=[1])
    cp: int = Field(..., ge=0, le=3, description="Chest pain type (0-3)", examples=[0])
    trestbps: float = Field(..., ge=70, le=250, description="Resting BP (mm Hg)", examples=[138])
    chol: float = Field(..., ge=100, le=600, description="Serum cholesterol (mg/dl)", examples=[246])
    fbs: int = Field(..., ge=0, le=1, description="Fasting blood sugar > 120 mg/dl", examples=[0])
    restecg: int = Field(..., ge=0, le=2, examples=[1])
    thalach: float = Field(..., ge=60, le=220, description="Max heart rate achieved", examples=[142])
    exang: int = Field(..., ge=0, le=1, description="Exercise-induced angina", examples=[1])
    oldpeak: float = Field(..., ge=0, le=7, description="ST depression", examples=[1.4])
    slope: int = Field(..., ge=0, le=2, examples=[1])
    ca: int = Field(..., ge=0, le=4, description="Major vessels colored by fluoroscopy", examples=[1])
    thal: int = Field(..., ge=0, le=3, examples=[2])