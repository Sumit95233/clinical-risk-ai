# Clinical Risk AI

Explainable multi-disease clinical risk prediction platform powered by Platt-calibrated gradient boosted models, per-patient SHAP explanations, FastAPI, React + Vite, and Gemini AI symptom & lab report triage.

> **Educational Prototype:** Risk scores are generated from public research datasets and are not a medical diagnosis. Always consult a qualified healthcare professional.

## Features

- **Multi-Disease Calibrated ML Models**
  - **Heart Disease** (`XGBoost`, calibrated) — UCI Heart dataset (302 unique rows)
  - **Diabetes** (`LightGBM`, calibrated) — Pima Indians Diabetes dataset (768 rows, zero-as-missing clinical imputation)
  - **Chronic Kidney Disease** (`XGBoost`, calibrated) — UCI CKD dataset (400 rows; note near-separable test AUC of `1.0`)
- **Per-Patient SHAP Explainability** — Diverging horizontal bar chart highlighting which patient values push risk higher or lower.
- **AI Symptom & Lab Report Chat** — Describe symptoms (English, Hindi, or Hinglish) or upload PDF/JPG/PNG/WebP lab reports (up to 5 MB). When enough vitals are extracted, the matching ML + SHAP models trigger automatically.
- **Prediction History** — Persistent history (SQLite locally, PostgreSQL via `DATABASE_URL` in production) with disease filtering, expandable SHAP factors, and deletion.

## Repository Structure

```text
clinical-risk-ai/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # health, predict, history, chat endpoints
│   │   ├── artifacts/       # Joblib model artifacts & feature_metadata.json
│   │   ├── core/            # Config and SQLAlchemy database setup
│   │   ├── models/          # PredictionRecord ORM model
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # Model loader, predictor, SHAP explainer, Gemini chat
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client
│   │   ├── components/      # Navbar, RiskGauge, ShapChart
│   │   └── pages/           # Home, Predict, ChatAssistant, History
│   └── package.json
├── ml/
│   ├── artifacts/           # Trained artifacts mirrored to backend/app/artifacts/
│   └── src/                 # Preprocessing, training, and evaluation scripts
└── render.yaml              # Render deployment blueprint for backend API
```

## Model Metrics (Held-Out Test Split, Calibrated)

| Disease | Model | Rows (Train / Test) | ROC AUC | Brier Score | Log Loss | Accuracy | F1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Heart | XGBoost (Calibrated) | 302 (241 / 61) | 0.8582 | 0.1527 | 0.4617 | 0.7541 | 0.7761 |
| Diabetes | LightGBM (Calibrated) | 768 (614 / 154) | 0.8274 | 0.1611 | 0.4850 | 0.7532 | 0.6122 |
| Kidney (CKD) | XGBoost (Calibrated) | 400 (320 / 80) | 1.0000 | 0.0064 | 0.0501 | 1.0000 | 1.0000 |

## Local Development

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Optional environment variables in `backend/.env`:

```env
DATABASE_URL=                       # Empty falls back to local SQLite (local_dev.db)
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_EXTRACT_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODELS=gemini-4-hydrogen,gemini-3.5-flash-lite,gemini-helium
MAX_UPLOAD_MB=5
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Create `frontend/.env` (or copy from `frontend/.env.example`):

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

### 3. ML Evaluation

```powershell
cd ml
.\.venv\Scripts\python.exe src\evaluate.py
```

## API Endpoints

- `GET /api/v1/health` — API health, DB connectivity, loaded models
- `GET /api/v1/predict/metadata` — Model metadata, feature bounds, metrics
- `GET /api/v1/predict/features/{disease}` — Feature specs for `heart`, `diabetes`, or `kidney`
- `POST /api/v1/predict/{disease}` — Run calibrated prediction + SHAP explanation
- `GET /api/v1/history?disease=&limit=20` — List saved assessments
- `DELETE /api/v1/history/{record_id}` — Delete a saved assessment
- `POST /api/v1/chat/analyze` — Multipart (`message`, optional `report` file) symptom & report analysis
