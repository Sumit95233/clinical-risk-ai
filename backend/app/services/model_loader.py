import json
import joblib
import shap

from app.core.config import ARTIFACTS_DIR


class ModelRegistry:
    def __init__(self):
        self.artifacts: dict[str, dict] = {}
        self.explainers: dict[str, shap.TreeExplainer] = {}
        self.metadata: dict = {}

    def load_all(self):
        meta_path = ARTIFACTS_DIR / "feature_metadata.json"
        if not meta_path.exists():
            raise FileNotFoundError(
                f"feature_metadata.json not found in {ARTIFACTS_DIR}"
            )
        self.metadata = json.loads(meta_path.read_text(encoding="utf-8"))

        for disease, info in self.metadata.items():
            path = ARTIFACTS_DIR / info["artifact_file"]
            artifact = joblib.load(path)
            self.artifacts[disease] = artifact
            self.explainers[disease] = shap.TreeExplainer(artifact["shap_model"])

    def get(self, disease: str) -> tuple[dict, shap.TreeExplainer]:
        if disease not in self.artifacts:
            raise KeyError(f"Unknown disease model: {disease}")
        return self.artifacts[disease], self.explainers[disease]


registry = ModelRegistry()