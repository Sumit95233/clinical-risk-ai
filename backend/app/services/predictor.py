import pandas as pd

from app.services.explainer import explain_prediction
from app.services.model_loader import registry

DISCLAIMER = (
    "Educational AI risk estimate based on public datasets. "
    "This is not a medical diagnosis; consult a qualified clinician."
)


def classify_risk_tier(prob: float) -> str:
    if prob < 0.30:
        return "Low"
    if prob < 0.60:
        return "Moderate"
    return "High"


DIABETES_ZERO_AS_MISSING = {
    "glucose",
    "blood_pressure",
    "skin_thickness",
    "insulin",
    "bmi",
}


def run_prediction(disease: str, payload: dict) -> dict:
    artifact, explainer = registry.get(disease)
    raw_features = artifact["raw_features"]

    row = {}
    for feat in raw_features:
        val = payload.get(feat)
        # Match training preprocessing where 0 is clinically impossible -> impute median
        if disease == "diabetes" and feat in DIABETES_ZERO_AS_MISSING and val == 0:
            val = None
        row[feat] = val
    X_df = pd.DataFrame([row], columns=raw_features)
    X_t = artifact["preprocessor"].transform(X_df)

    prob = float(artifact["calibrated_model"].predict_proba(X_t)[0, 1])
    base_value, top_factors = explain_prediction(
        explainer=explainer,
        X_transformed=X_t,
        feature_names_out=artifact["feature_names_out"],
        raw_payload=row,
    )

    return {
        "disease": disease,
        "model_name": artifact["model_name"],
        "risk_score": round(prob, 4),
        "risk_percent": round(prob * 100, 1),
        "risk_tier": classify_risk_tier(prob),
        "base_value": base_value,
        "top_factors": top_factors,
        "model_metrics": artifact["metrics"]["calibrated"],
        "disclaimer": DISCLAIMER,
    }