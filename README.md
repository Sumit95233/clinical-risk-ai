# Clinical Risk AI

Explainable multi-disease clinical risk prediction and multimodal lab report triage platform powered by Platt-calibrated gradient boosted models, per-patient SHAP explanations, FastAPI, React + Vite, JWT authentication, and Gemini AI.

> **Educational Prototype:** Risk scores, possible conditions, and medication guidance are educational only—not a confirmed medical diagnosis or prescription. Always consult a qualified doctor or pharmacist.

## Features

- **User Authentication & Private History**
  - Register, sign in, and manage optional patient profile (`age`, `sex`, which auto-fill screening forms).
  - Passwords hashed with `scrypt` (random salt); stateless HMAC-SHA256 Bearer tokens.
  - All predictions and lab report analyses are strictly isolated per authenticated user.
- **Accessible Global Voice Care (Built for Everyone, Including Low-Literacy Users)**
  - **45+ World Languages** searchable website & response language selector in the Navbar (`Auto`, English, Hindi, Hinglish, Bengali, Tamil, Telugu, Marathi, Gujarati, Punjabi, Kannada, Malayalam, Odia, Assamese, Urdu, Nepali, Sinhala, Spanish, French, German, Portuguese, Italian, Dutch, Polish, Russian, Ukrainian, Turkish, Arabic, Persian, Hebrew, Chinese, Japanese, Korean, Vietnamese, Thai, Indonesian, Malay, Filipino, Swahili, Greek, Swedish, Romanian, Czech, Hungarian).
  - **High-Accuracy Gemini Multimodal Audio STT (`POST /api/v1/chat/transcribe`)**: Real `MediaRecorder` audio capture + live `AudioContext` waveform visualizer — auto-detects **100+ spoken languages & accents** with zero manual voice-language selection and preserves medical terms & numbers accurately (e.g. `102°F`, `HbA1c 8.1%`).
  - **Jargon-Free Spoken Replies (`voice_script`)**: Text-to-Speech playback with Auto-Speak & Slow/Normal speed toggle.
  - **Visual Symptom Icon Picker**: Tap large emoji/icon cards (no reading or typing required) + one-tap mobile camera report capture (`capture="environment"`).
  - **Family & Emergency Support**: One-tap WhatsApp share, Copy summary, Print/PDF export, and prominent `108 / 112` emergency call banner for urgent cases.
- **Full Dark Obsidian-Teal Glass UI** — Full-bleed edge-to-edge login screen with interactive 60fps 3D DNA double helix `<canvas>` animation, plus cohesive dark frosted glass across Overview, Voice Care, Report Analyzer, Risk Predict, and History.
- **Industry-Level Lab Report Analyzer (PDF / Image + Symptoms)**
  - Drag-and-drop upload for CBC, Lipid, KFT, HbA1c, LFT, or Urine reports (PDF, JPG, PNG, WebP up to 5 MB).
  - Structured clinical report dashboard:
    - **Urgency triage banner** (`routine`, `soon`, `urgent`, `emergency`)
    - **Possible conditions** with likelihood tier, clinical reasoning, and supporting markers
    - **Lab biomarkers table** sorted abnormal-first with reference ranges & plain-language meaning
    - **Auto-triggered calibrated ML + SHAP assessments** when enough vitals are extracted
    - **Precautions & lifestyle guidance**
    - **Educational medication guidance** (OTC supportive care vs Rx classes commonly evaluated, with safety disclaimer)
    - **Recommended follow-up tests, specialists, & red flags**
    - **Print / Export PDF** report view
  - Bilingual / multilingual support (English, Hindi, Hinglish).
- **Multi-Disease Calibrated ML Models**
  - **Heart Disease** (`XGBoost`, calibrated) — UCI Heart dataset (302 unique rows)
  - **Diabetes** (`LightGBM`, calibrated) — Pima Indians Diabetes dataset (768 rows, zero-as-missing imputation)
  - **Chronic Kidney Disease** (`XGBoost`, calibrated) — UCI CKD dataset (400 rows; note near-separable test AUC of `1.0`)
- **Unified History** — Filterable ML prediction records (with expandable SHAP charts) and saved Lab Report analyses (with expandable full structured reports).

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

Environment variables in `backend/.env`:

```env
DATABASE_URL=                       # Empty falls back to local SQLite (local_dev.db)
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
JWT_SECRET=generate_a_long_random_secret
TOKEN_EXPIRE_HOURS=72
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

## API Endpoints

### Public
- `GET /api/v1/health` — API health, DB connectivity, loaded models
- `GET /api/v1/predict/metadata` — Model metadata, feature bounds, metrics
- `GET /api/v1/predict/features/{disease}` — Feature specs for `heart`, `diabetes`, or `kidney`

### Authentication
- `POST /api/v1/auth/register` — Create user account & return Bearer token
- `POST /api/v1/auth/login` — Authenticate user & return Bearer token
- `GET /api/v1/auth/me` — Fetch current user profile
- `PATCH /api/v1/auth/me` — Update `name`, `age`, or `sex`

### Protected (Bearer Token Required)
- `POST /api/v1/predict/{disease}` — Run calibrated prediction + SHAP explanation (saved to user)
- `GET /api/v1/history?disease=&limit=50` — List user's saved ML assessments
- `DELETE /api/v1/history/{record_id}` — Delete user's saved ML assessment
- `POST /api/v1/chat/analyze` — Multipart (`message`, optional `report`) structured clinical analysis + auto-ML
- `GET /api/v1/chat/history?limit=30` — List user's saved lab report analyses
- `DELETE /api/v1/chat/history/{analysis_id}` — Delete user's saved lab report analysis
