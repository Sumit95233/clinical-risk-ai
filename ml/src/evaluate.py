import json
import joblib
import numpy as np
import pandas as pd
import shap

from preprocess import ARTIFACTS_DIR


def main():
    meta_path = ARTIFACTS_DIR / "feature_metadata.json"
    if not meta_path.exists():
        print("feature_metadata.json not found. Run train scripts first.")
        return

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    for disease, info in meta.items():
        artifact = joblib.load(ARTIFACTS_DIR / info["artifact_file"])
        m_cal = info["metrics"]["calibrated"]
        m_raw = info["metrics"]["uncalibrated"]
        print(f"\n--- {disease.upper()} | {info['model_name']} | n={info['metrics']['n_rows_used']} ---")
        print(f"  Calibrated   -> AUC={m_cal['roc_auc']}  Brier={m_cal['brier_score']}  LogLoss={m_cal['log_loss']}  Acc={m_cal['accuracy']}  F1={m_cal['f1']}")
        print(f"  Uncalibrated -> AUC={m_raw['roc_auc']}  Brier={m_raw['brier_score']}  LogLoss={m_raw['log_loss']}  Acc={m_raw['accuracy']}  F1={m_raw['f1']}")

        sample = {feat: cfg["default"] for feat, cfg in info["features"].items()}
        X_sample = pd.DataFrame([sample])[artifact["raw_features"]]
        X_t = artifact["preprocessor"].transform(X_sample)
        risk = float(artifact["calibrated_model"].predict_proba(X_t)[0, 1])

        explainer = shap.TreeExplainer(artifact["shap_model"])
        shap_values = explainer.shap_values(X_t)
        if isinstance(shap_values, list):
            shap_values = shap_values[1]
        sv = np.asarray(shap_values)
        if sv.ndim == 3:
            sv = sv[0, :, 1]
        sv = sv.reshape(-1)

        top_idx = np.argsort(np.abs(sv))[::-1][:3]
        top_feats = [f"{artifact['feature_names_out'][i]} ({sv[i]:+.3f})" for i in top_idx]
        print(f"  Sample patient risk: {risk*100:.1f}% | Top SHAP: {', '.join(top_feats)}")


if __name__ == "__main__":
    main()