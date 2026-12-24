import json
import joblib
import numpy as np
from lightgbm import LGBMClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, brier_score_loss, f1_score, log_loss, roc_auc_score
from sklearn.model_selection import train_test_split

from preprocess import ARTIFACTS_DIR, build_feature_info, build_preprocessor, load_diabetes_data

DISEASE_KEY = "diabetes"
MODEL_NAME = "LightGBM (Calibrated)"
ARTIFACT_FILE = ARTIFACTS_DIR / f"{DISEASE_KEY}_model.joblib"
METADATA_FILE = ARTIFACTS_DIR / "feature_metadata.json"


def make_estimator():
    return LGBMClassifier(
        n_estimators=200,
        max_depth=3,
        num_leaves=7,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        class_weight="balanced",
        random_state=42,
        verbose=-1,
    )


def compute_metrics(y_true, y_prob):
    y_pred = (y_prob >= 0.5).astype(int)
    return {
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_prob)), 4),
        "log_loss": round(float(log_loss(y_true, np.clip(y_prob, 1e-6, 1 - 1e-6))), 4),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "f1": round(float(f1_score(y_true, y_pred)), 4),
    }


def main():
    X, y, numeric_cols, cat_cols = load_diabetes_data()
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    preprocessor = build_preprocessor(numeric_cols, cat_cols)
    X_train_t = preprocessor.fit_transform(X_train)
    X_test_t = preprocessor.transform(X_test)
    feature_names_out = list(preprocessor.get_feature_names_out())

    shap_model = make_estimator()
    shap_model.fit(X_train_t, y_train)
    raw_probs = shap_model.predict_proba(X_test_t)[:, 1]

    calibrated_model = CalibratedClassifierCV(
        estimator=make_estimator(), method="sigmoid", cv=5
    )
    calibrated_model.fit(X_train_t, y_train)
    cal_probs = calibrated_model.predict_proba(X_test_t)[:, 1]

    metrics = {
        "uncalibrated": compute_metrics(y_test, raw_probs),
        "calibrated": compute_metrics(y_test, cal_probs),
        "n_rows_used": int(len(X)),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
    }

    print(f"=== {DISEASE_KEY.upper()} ({MODEL_NAME}) ===")
    print(f"Rows used: {len(X)} (train={len(X_train)}, test={len(X_test)})")
    print("Uncalibrated:", metrics["uncalibrated"])
    print("Calibrated:  ", metrics["calibrated"])

    joblib.dump(
        {
            "disease": DISEASE_KEY,
            "model_name": MODEL_NAME,
            "preprocessor": preprocessor,
            "calibrated_model": calibrated_model,
            "shap_model": shap_model,
            "raw_features": numeric_cols + cat_cols,
            "numeric_features": numeric_cols,
            "categorical_features": cat_cols,
            "feature_names_out": feature_names_out,
            "metrics": metrics,
        },
        ARTIFACT_FILE,
    )

    metadata = json.loads(METADATA_FILE.read_text(encoding="utf-8")) if METADATA_FILE.exists() else {}
    metadata[DISEASE_KEY] = {
        "model_name": MODEL_NAME,
        "artifact_file": ARTIFACT_FILE.name,
        "features": build_feature_info(X, numeric_cols, cat_cols),
        "metrics": metrics,
    }
    METADATA_FILE.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Saved -> {ARTIFACT_FILE}")


if __name__ == "__main__":
    main()