import numpy as np


def _extract_positive_shap(raw_values) -> np.ndarray:
    if isinstance(raw_values, list):
        return np.asarray(raw_values[-1]).reshape(-1)
    arr = np.asarray(raw_values)
    if arr.ndim == 3:
        return arr[0, :, -1].reshape(-1)
    return arr.reshape(-1)


def _extract_base_value(expected_value) -> float:
    arr = np.asarray(expected_value).reshape(-1)
    return float(arr[-1])


def explain_prediction(
    explainer,
    X_transformed: np.ndarray,
    feature_names_out: list[str],
    raw_payload: dict,
    top_k: int = 8,
) -> tuple[float, list[dict]]:
    raw_shap = explainer.shap_values(X_transformed)
    shap_vec = _extract_positive_shap(raw_shap)
    base_val = _extract_base_value(explainer.expected_value)

    indices = np.argsort(np.abs(shap_vec))[::-1][:top_k]
    factors = []
    for i in indices:
        fname = feature_names_out[i]
        impact = round(float(shap_vec[i]), 4)
        raw_val = raw_payload.get(fname)
        if raw_val is None:
            raw_val = round(float(X_transformed[0, i]), 3)
        factors.append(
            {
                "feature": fname,
                "impact": impact,
                "direction": "increases_risk" if impact >= 0 else "decreases_risk",
                "value": raw_val,
            }
        )
    return round(base_val, 4), factors