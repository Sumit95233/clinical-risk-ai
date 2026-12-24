# Always-On Deployment Guide — Clinical Risk AI

Your backend uses `xgboost`, `lightgbm`, `shap`, `scikit-learn`, and `google-genai`, so it is containerized with [`backend/Dockerfile`](backend/Dockerfile) (including `libgomp1` and health checks).

## 1. Frontend — Vercel (Free, Global CDN, Never Sleeps)

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `Sumit95233/clinical-risk-ai`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-backend-url>` (no trailing slash)
4. Click **Deploy** (`frontend/vercel.json` is already configured).

---

## 2. Backend — Choose an Always-On Host

### Option A: Railway (Easiest True Always-On PaaS — Recommended)
- **Sleep:** Never sleeps on Hobby plan (~$5/mo after trial). Includes managed PostgreSQL.
- **Steps:**
  1. Go to [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub repo** → `Sumit95233/clinical-risk-ai`.
  2. Set **Root Directory** to `backend` (Railway automatically detects `backend/Dockerfile` and `railway.json`).
  3. Add a **PostgreSQL** plugin in the same project and copy its `DATABASE_URL` (Railway auto-links it as `${{Postgres.DATABASE_URL}}`).
  4. Add Variables:
     - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
     - `ALLOWED_ORIGINS` = `https://<your-vercel-domain>.vercel.app,http://localhost:5173`
     - `JWT_SECRET` = long random string (e.g. `openssl rand -base64 48`)
     - `TOKEN_EXPIRE_HOURS` = `72`
     - `GEMINI_API_KEY` = your Google AI Studio key
     - `GEMINI_MODEL` = `gemini-3.5-flash`
     - `GEMINI_EXTRACT_MODEL` = `gemini-3.5-flash-lite`
     - `GEMINI_FALLBACK_MODELS` = `gemini-3.5-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash,gemini-4-hydrogen,gemini-helium`
     - `MAX_UPLOAD_MB` = `5`
  5. Under **Settings → Networking**, click **Generate Domain**. Copy that URL into Vercel's `VITE_API_BASE_URL` and redeploy Vercel.

### Option B: Oracle Cloud Always Free ARM VM (Free 24/7, Never Sleeps)
- **Sleep:** Never (it's a full Linux VPS, free up to 4 Ampere cores / 24 GB RAM; requires card verification on signup).
- **Steps:**
  ```bash
  git clone https://github.com/Sumit95233/clinical-risk-ai.git
  cd clinical-risk-ai/backend
  cp .env.example .env   # fill in real values
  docker build -t clinical-risk-ai-api .
  docker run -d --restart unless-stopped --env-file .env -p 8000:7860 clinical-risk-ai-api
  ```
  Put Caddy or Nginx in front of port `8000` for free automatic HTTPS (`api.yourdomain.com`).

### Option C: Hugging Face Spaces (Free 2 vCPU / 16 GB RAM for ML)
- **Sleep:** Sleeps only after **48 hours** of zero traffic (great free option for XGBoost/LightGBM/SHAP RAM needs).
- **Steps:** Create a new Docker Space (port `7860`), push `backend/` files (Dockerfile + `requirements.txt` + `app/`), and add the same env vars under **Settings → Variables and Secrets**.

### Option D: Render (Blueprint ready via `render.yaml`)
- Free tier sleeps after 15 min idle; **Starter ($7/mo)** never sleeps.
