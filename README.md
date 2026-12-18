# CareerAI — Hybrid AI/ML Career Intelligence Platform

A production-ready, 3-tier **Full-Stack GenAI & Machine Learning Career SaaS** built with **React 19, TypeScript, Node.js/Express 5, MongoDB Atlas, Google Gemini, and a Python FastAPI ML/NLP Microservice**.

CareerAI goes beyond prompt wrappers by pairing multimodal LLM workflows with deterministic **NLP entity extraction**, **Hybrid RAG retrieval (`BM25 + LSA Vector Similarity`)**, **supervised `GradientBoosting` ATS calibration with SHAP-style explainability**, **`LogisticRegression` bullet impact scoring**, **anti-hallucination numerical grounding guardrails**, and **closed-loop DPO preference telemetry**.

---

## Live Deployed Links

| Service | Live URL | Health Check |
| :--- | :--- | :--- |
| **Frontend Web App** *(Static CDN)* | https://careerai-frontend-ejg5.onrender.com | — |
| **Backend API** *(Node.js / Express)* | https://career-ai-backend-8b15.onrender.com | [`/health`](https://career-ai-backend-8b15.onrender.com/health) |
| **ML & NLP Microservice** *(Python / FastAPI)* | https://careerai-ml.onrender.com | [`/health`](https://careerai-ml.onrender.com/health) |

> **Note:** Hosted on Render's free tier — sleeping backend/ML containers take ~30–50s to wake on the very first request after 15 minutes of inactivity.

---

## Key Features

### AI & Machine Learning Workspace
- **ATS Analyser & Job Description Matcher:** Upload a PDF (or load your saved Master Resume / 1-click Sample PDF) to view an interactive **Pie/Donut ATS score breakdown**, JD keyword gap analysis, and clickable missing-skill **7-Day Learning Roadmaps**.
- **Enterprise ATS X-Ray Simulator:** Inspect how strict enterprise parsers (**Workday / Taleo**, **Greenhouse / Lever**) read your linear text stream, contact fields, and weak bullets.
- **Hybrid ML Explainability & Offline Benchmarks:** Displays calibrated `GradientBoostingRegressor` ATS scores, **LSA Cosine Similarity**, **BM25 Lexical Relevance**, deterministic taxonomy NER skills, **SHAP-style `+/-` feature attributions**, and live offline benchmark metrics.
- **Split-Screen Resume Studio 2.0:** Real-time side-by-side editor and A4 preview across **3 templates (`Classic ATS`, `Modern Tech`, `Executive`)** with a **Density slider (`Compact` / `Balanced` / `Airy`)**, **6-Second Recruiter Fold** inspector, **Page-1 overflow break indicator**, `jsPDF` export, and **public shareable links (`/r/:shareId`)**.
- **Zero-Hallucination XYZ Bullet Coach:** Prompts the candidate for real factual outcomes `[Y]` and engineering actions `[Z]`, rewrites bullets into Google XYZ format without inventing numbers, and verifies numeric claims via `verify_numerical_grounding`.
- **Granular JD Tailoring Diff Studio:** Side-by-side red/green bullet diffs with individual **Accept / Reject** toggles that log **DPO preference pairs** into MongoDB.
- **Smart Job Matcher & Live Remote Roles:** Hybrid role recommendations plus live remote job search via the Remotive API with 1-click **Save to Tracker**.
- **Voice Mock Interview Prep:** Role-specific HR & Technical rounds with a 2-minute countdown timer, text-to-speech Read Aloud, Web Speech API voice dictation, AI answer grading, and Session Progress Pie Chart.
- **Cover Letter, LinkedIn & Outreach Generator:** Tailored cover letters (PDF export), SEO-optimized LinkedIn headlines/About copy, referral DMs, and recruiter cold emails.
- **Job Application Tracker (List + Kanban) & Offer Negotiation Pack:** Track applications from `Saved` to `Offer` with **Resume Variant A/B callback rate analytics** and stage-triggered **India CTC (INR) / Global (USD) counter-offer scripts**.

### Security, Auth & SaaS Billing
- **Dual Authentication:** Google OAuth 2.0 (with cached JWKS certificate verification and `Cross-Origin-Opener-Policy: same-origin-allow-popups`) + email/password signup & login using salted **`scrypt`** hashing and **SHA-256** hashed forgot/reset-password tokens.
- **Quota & Razorpay Payments:** 3 free AI runs + Pro Monthly (`₹299`) and Pro 6-Month (`₹1,499`) plans with HMAC-SHA256 payment & webhook signature verification and billing history.
- **Protection & Reliability:** JWT middleware, IP-based rate limiting, CORS origin allowlisting, React lazy-loaded code splitting, and `ErrorBoundary` fallback handling.

---

## System Architecture

```text
┌──────────────────────────────┐        HTTPS / REST        ┌────────────────────────────────┐
│   ai-career-frontend         │ ─────────────────────────► │   ai-career-backend            │
│   React 19 + TypeScript      │ ◄───────────────────────── │   Node.js + Express 5          │
│   Vite 8 + Tailwind CSS v4   │      JSON + JWT Auth       │   Mongoose + Razorpay + OAuth  │
└──────────────────────────────┘                            └──────────────┬─────────────────┘
                                                                           │
                          ┌────────────────────────┬───────────────────────┴──────────────────────┐
                          ▼                        ▼                                              ▼
               ┌────────────────────┐   ┌──────────────────────────┐                   ┌─────────────────────────┐
               │   MongoDB Atlas    │   │   Google Gemini API      │                   │   ai-career-ml          │
               │   Users, History,  │   │   gemini-3.5-flash-lite  │                   │   Python 3.12 + FastAPI │
               │   Apps, Payments,  │   │   Multimodal PDF + JSON  │                   │   Scikit-Learn + BM25   │
               │   DPO Preferences  │   └──────────────────────────┘                   │   NER + Grounding Eval  │
               └────────────────────┘                                                  └─────────────────────────┘
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Axios, `jspdf`, `lucide-react`, `react-hot-toast`, `@react-oauth/google`, Web Speech API, custom SVG Pie & Bar Charts |
| **Backend** | Node.js 24, Express 5, TypeScript, Mongoose 9, `@google/genai`, `googleapis`, `jsonwebtoken`, Node `crypto` (`scrypt`, `SHA-256`), `razorpay`, `cors`, custom IP rate limiter |
| **ML & NLP Engine** | Python 3.12, FastAPI, Uvicorn, Pydantic, `scikit-learn` (`GradientBoostingRegressor`, `LogisticRegression`, `Ridge`, `TfidfVectorizer`, `TruncatedSVD`), `rank-bm25`, `pypdf`, `numpy`, `scipy` |
| **Database** | MongoDB Atlas (`User`, `History`, `Application`, `Payment`, `SharedResume`, `PreferencePair`) |
| **Testing & CI/CD** | Node Test Runner (`node --test`), `pytest` + `httpx`, ESLint, GitHub Actions (`.github/workflows/ci.yml`), Docker & Docker Compose, Render Blueprint (`render.yaml`) |

---

## Offline ML Evaluation Benchmarks

Evaluated via [`ai-career-ml/eval/run_eval.py`](ai-career-ml/eval/run_eval.py) (results stored in [`benchmark_report.json`](ai-career-ml/eval/benchmark_report.json)):

| Benchmark Metric | Score |
| :--- | :--- |
| **Taxonomy NER Skill Extraction (`F1-Score`)** | `0.9825` (`96.55%` Precision / `100%` Recall) |
| **Bullet Quality Classifier Accuracy** | `100%` (`1.0`) |
| **Hybrid RAG Role Ranking (`NDCG@5` / `MRR`)** | `1.0` / `1.0` |
| **Numerical Anti-Hallucination Guardrail Accuracy** | `100%` (`1.0`) |
| **ML Inference Latency (`p50` / `p95`)** | `1.13 ms` / `4.76 ms` |

---

## Project Structure

```text
ai-career-saas/
├── .github/workflows/ci.yml       # Automated Backend + Frontend CI checks
├── docker-compose.yml             # Multi-service container orchestration
├── render.yaml                    # Render Blueprint (ML + Backend + Frontend)
├── ai-career-frontend/            # React 19 + TypeScript + Vite SPA
│   ├── src/components/            # Charts (Donut/Bar), Navbar, Pricing, Helpers
│   ├── src/context/AppContext.tsx # Auth state + silent Render pre-warm
│   └── src/pages/                 # Dashboard, Analyse, BuildResume, Tracker, Interview, etc.
├── ai-career-backend/             # Express 5 + MongoDB + Gemini Gateway
│   ├── src/config/                # DB connection, Gemini prompts, OAuth & Razorpay clients
│   ├── src/controllers/           # Auth, AI orchestration, Tracker, Payments, History, Share
│   ├── src/models/                # Mongoose schemas (incl. PreferencePair DPO log)
│   ├── src/utils/                 # mlClient bridge, scrypt password & HMAC helpers
│   └── src/tests/backend.test.ts  # 14 automated unit tests across 6 suites
└── ai-career-ml/                  # Python FastAPI ML & NLP Microservice
    ├── app/                       # FastAPI endpoints, ML engine, NLP extractors, taxonomy
    ├── eval/                      # Offline evaluation harness & benchmark_report.json
    └── tests/test_ml.py           # 5 pytest integration & threshold tests
```

---

## Getting Started Locally

### Prerequisites
- **Node.js `22+` / `24+`** and **npm**
- **Python `3.12+`**
- **MongoDB Atlas URI**, **Google Gemini API Key**, **Google OAuth Client ID & Secret**, and **Razorpay Test Keys**

### 1. Clone the Repository
```bash
git clone https://github.com/akhssm/ai-career-saas.git
cd ai-career-saas
```

### 2. Start the Python ML Microservice (`port 8001`)
```bash
cd ai-career-ml
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### 3. Configure & Start the Backend (`port 5000`)
Create `ai-career-backend/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
JWT_SEC=your_random_jwt_secret
API_KEY_GEMINI=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
Razorpay_Key=your_razorpay_key_id
Razorpay_Secret=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
ML_SERVICE_URL=http://127.0.0.1:8001
FRONTEND_URL=http://localhost:5174
```
Run the backend:
```bash
cd ai-career-backend
npm install
npm run dev
```

### 4. Configure & Start the Frontend (`port 5174`)
Create `ai-career-frontend/.env.local`:
```env
VITE_SERVER_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
VITE_RAZORPAY_KEY=your_razorpay_key_id
```
Run the frontend:
```bash
cd ai-career-frontend
npm install
npm run dev
```

### Alternative: Run Backend + ML with Docker Compose
```bash
docker compose up --build
```

---

## Testing & Verification

```bash
# Backend unit tests (14/14 passing)
npm --prefix ai-career-backend test

# Python ML & benchmark threshold tests (5/5 passing)
pytest -v ai-career-ml/tests

# Re-run offline ML evaluation suite
python -m eval.run_eval

# Frontend lint & production build
npm --prefix ai-career-frontend run lint
npm --prefix ai-career-frontend run build
```

---

## Key API Endpoints

| Service | Method & Path | Purpose |
| :--- | :--- | :--- |
| **Backend** | `POST /api/user/register`, `/login-email`, `/login` | Email/password & Google OAuth authentication |
| **Backend** | `POST /api/ai/analyse`, `/resume-build`, `/job-matcher` | Multimodal ATS analysis, Resume Studio & Job matching |
| **Backend** | `POST /api/ai/xyz-bullet`, `/tailor-diff`, `/offer-negotiation` | XYZ Bullet Coach, JD Diffs & Salary Counter-Offer scripts |
| **Backend** | `POST /api/ai/preference-feedback`, `GET /api/ai/ml-benchmarks` | DPO preference telemetry & live ML eval benchmarks |
| **Backend** | `CRUD /api/applications`, `/api/history`, `/api/share`, `/api/payment` | Job Tracker, saved runs, public `/r/:shareId` links & Razorpay |
| **ML Engine** | `POST /ml/score-resume`, `/ml/score-bullet`, `/ml/verify-grounding`, `GET /ml/benchmarks` | Supervised ML scoring, classification, grounding & benchmarks |
