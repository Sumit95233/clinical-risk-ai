from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ML_ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ML_ROOT / "data" / "raw"
ARTIFACTS_DIR = ML_ROOT / "artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)


def load_heart_data():
    df = pd.read_csv(RAW_DIR / "heart.csv")
    # Deduplicate to prevent train/test leakage (1025 -> 302 unique rows)
    df = df.drop_duplicates().reset_index(drop=True)
    numeric_cols = [
        "age", "sex", "cp", "trestbps", "chol", "fbs",
        "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal"
    ]
    cat_cols = []
    X = df[numeric_cols].copy()
    y = df["target"].astype(int).copy()
    return X, y, numeric_cols, cat_cols


def load_diabetes_data():
    df = pd.read_csv(RAW_DIR / "diabetes.csv")
    rename_map = {
        "preg": "pregnancies", "Pregnancies": "pregnancies",
        "plas": "glucose", "Glucose": "glucose",
        "pres": "blood_pressure", "BloodPressure": "blood_pressure",
        "skin": "skin_thickness", "SkinThickness": "skin_thickness",
        "insu": "insulin", "Insulin": "insulin",
        "mass": "bmi", "BMI": "bmi",
        "pedi": "diabetes_pedigree", "DiabetesPedigreeFunction": "diabetes_pedigree",
        "age": "age", "Age": "age",
        "class": "target", "Outcome": "target",
    }
    df = df.rename(columns=rename_map)

    if not pd.api.types.is_numeric_dtype(df["target"]):
        df["target"] = (
            df["target"].astype(str).str.strip().str.lower()
            .map({"tested_positive": 1, "tested_negative": 0, "1": 1, "0": 0})
        )
    df = df.dropna(subset=["target"]).reset_index(drop=True)

    # Zero is clinically impossible for these 5 vitals -> treat as missing
    for col in ["glucose", "blood_pressure", "skin_thickness", "insulin", "bmi"]:
        df[col] = pd.to_numeric(df[col], errors="coerce").replace(0, np.nan)

    numeric_cols = [
        "pregnancies", "glucose", "blood_pressure", "skin_thickness",
        "insulin", "bmi", "diabetes_pedigree", "age"
    ]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    cat_cols = []
    X = df[numeric_cols].copy()
    y = df["target"].astype(int).copy()
    return X, y, numeric_cols, cat_cols


def load_kidney_data():
    df = pd.read_csv(RAW_DIR / "kidney_disease.csv")
    if "id" in df.columns:
        df = df.drop(columns=["id"])

    # Clean tabs and whitespace (e.g., "ckd\t", "\tno", "\t?")
    for col in df.select_dtypes(include=["object", "string"]).columns:
        df[col] = df[col].astype(str).str.replace("\t", "", regex=False).str.strip()
        df[col] = df[col].replace({"?": np.nan, "": np.nan, "nan": np.nan})

    df["target"] = df["classification"].str.lower().map({"ckd": 1, "notckd": 0})
    df = df.drop(columns=["classification"]).dropna(subset=["target"]).reset_index(drop=True)

    numeric_cols = [
        "age", "bp", "sg", "al", "su", "bgr", "bu",
        "sc", "sod", "pot", "hemo", "pcv", "wc", "rc"
    ]
    cat_cols = ["rbc", "pc", "pcc", "ba", "htn", "dm", "cad", "appet", "pe", "ane"]

    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    X = df[numeric_cols + cat_cols].copy()
    y = df["target"].astype(int).copy()
    return X, y, numeric_cols, cat_cols


def build_preprocessor(numeric_cols, cat_cols):
    transformers = [
        ("num", Pipeline([("imputer", SimpleImputer(strategy="median"))]), numeric_cols)
    ]
    if cat_cols:
        transformers.append(
            (
                "cat",
                Pipeline([
                    ("imputer", SimpleImputer(strategy="most_frequent")),
                    ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                ]),
                cat_cols,
            )
        )
    return ColumnTransformer(transformers=transformers, verbose_feature_names_out=False)


def build_feature_info(X, numeric_cols, cat_cols):
    info = {}
    for col in numeric_cols:
        s = X[col].dropna()
        info[col] = {
            "type": "numeric",
            "min": round(float(s.min()), 3),
            "max": round(float(s.max()), 3),
            "default": round(float(s.median()), 3),
        }
    for col in cat_cols:
        s = X[col].dropna()
        info[col] = {
            "type": "categorical",
            "options": sorted(s.unique().tolist()),
            "default": s.mode().iloc[0],
        }
    return info