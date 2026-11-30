# CareBridge Voice

A calm, voice-first healthcare journey web application guiding patients and families from describing symptoms in their own language all the way through doctor matching, pre-visit briefs, lab tests, encrypted report explanations, follow-up reminders, and post-visit voice recaps.

> **Safety notice:** CareBridge explains and organizes care — it is not a doctor and never diagnoses or prescribes. In any medical emergency, call **112 / 108** immediately.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS v4, Framer Motion, Lenis smooth scroll, GSAP ScrollTrigger
- **Backend:** Python FastAPI, SQLAlchemy 2.0 (SQLite locally, Postgres-ready schema via `DATABASE_URL`)
- **Speech-to-Text:** Wispr Flow Voice API WebSocket (`/api/v1/dash/client_ws`) with short-lived client JWTs issued by the backend (`/api/v1/dash/generate_access_token`) + browser `AudioWorklet` 16 kHz mono Int16 PCM WAV streaming (graceful browser Web Speech API fallback when `WISPR_API_KEY` is unset)
- **LLM & Vision:** Google Gemini API (`google-genai` SDK) for streaming replies, per-turn language detection (`en`, `hi`, `ta`, `te` + code-mixed speech), Pydantic structured JSON output, and multimodal lab report PDF/photo extraction
- **Text-to-Speech:** Gemini TTS (`gemini-2.5-flash-tts`) by default with optional Google Cloud TTS (`TTS_PROVIDER=google_cloud`) matched to the patient's language and speech speed
- **Privacy & Security:** JWT authentication, first-use recorded consent, Fernet (AES-128-CBC + HMAC) encryption at rest for uploaded reports & clinical notes, PHI-safe request logging (zero plain-text health payloads in server logs)

---

## Project Structure

```text
careBridge-Voice/
├── README.md
├── .gitignore
├── backend/
│   ├── .env.example              # Template for all secrets (backend only)
│   ├── requirements.txt
│   ├── seed_assets/              # Generated sample lab report PDFs & PNG
│   ├── tests/
│   │   └── test_journey_e2e.py   # Full 17-step patient & doctor E2E test suite
│   └── app/
│       ├── main.py               # FastAPI app, PHI-safe middleware, scheduler lifespan
│       ├── config.py             # Pydantic env settings
│       ├── database.py           # SQLAlchemy 2.0 engine (SQLite WAL -> Postgres)
│       ├── security.py           # bcrypt, JWT, Fernet encryption helpers
│       ├── models.py             # Postgres-ready ORM models
│       ├── seed.py               # Idempotent seed data & sample reports generator
│       ├── routers/
│       │   ├── auth.py           # Patient/Doctor register, login, consent, caregiver settings
│       │   ├── voice.py          # Wispr token issuer, TTS, streaming SSE voice turn
│       │   ├── patient.py        # Symptoms, red-flag escalation, 4 options, Trust Layer confirmations, handoff
│       │   ├── reports.py        # Encrypted photo/PDF upload, sample reports, grounded report-only Q&A
│       │   ├── followups.py      # Follow-up check-ins & 4-step escalation ladder
│       │   └── doctor.py         # Dashboard, pre-visit briefs, test orders, critical flags, post-visit notes, funnel
│       └── services/
│           ├── wispr.py          # Wispr Flow /generate_access_token client
│           ├── gemini_llm.py     # Gemini structured output, multimodal extraction & safety rules
│           ├── tts.py            # Gemini TTS & Google Cloud TTS adapters
│           ├── matching.py       # 4-option doctor ranking & multilingual spoken parsers
│           └── notifications.py  # Follow-up escalation ladder + Twilio Voice & WhatsApp stubs
└── frontend/
    ├── index.html                # Fraunces + DM Sans + Noto Indic fonts
    ├── public/
    │   ├── pcm-processor.js      # AudioWorklet 16 kHz Int16 PCM capture for Wispr Flow WS
    │   └── images/               # Warm editorial clinic & family photography
    └── src/
        ├── index.css             # Warm cream/olive/charcoal palette & paper grain
        ├── lib/
        │   ├── api.js
        │   └── voiceEngine.js    # Wispr WS client, SpeechPlayer sentence queue, barge-in, SSE reader
        ├── context/AuthContext.jsx
        ├── components/
        │   ├── illustrations/    # Hand-drawn olive & cream SVGs for all 9 steps
        │   ├── landing/          # CustomCursor, AuthCard, NineStepStory, SplitParallax, LiveVoiceDemo, TrustSection
        │   ├── voice/            # VoiceDock, SafetyOverlays (Emergency, SpokenConfirm, CaregiverBanner, Handoff)
        │   └── patient/          # JourneyPanels (Symptoms/4 Options, Tests/Labs, Reports/Q&A, Follow-ups/Recaps)
        └── pages/
            ├── LandingPage.jsx
            ├── ConsentPage.jsx
            ├── PatientApp.jsx
            └── DoctorDashboard.jsx
```

---

## Local Setup & Running

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Copy .env.example to .env and configure your keys (see Manual Configuration below)
Copy-Item .env.example .env

# Seed the local SQLite database and generate sample lab reports
.\.venv\Scripts\python.exe -m app.seed

# Start FastAPI server on http://127.0.0.1:8001
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8001 --reload
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite automatically proxies `/api/*` to `http://127.0.0.1:8001`.

### 3. Run Automated End-to-End Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v tests/test_journey_e2e.py
```

---

## Seeded Demo Accounts & Data

The seed script populates **3 doctors** (General Medicine, Cardiology, Endocrinology across English, Hindi, Tamil, and Telugu), **18 open appointment slots**, **3 nearby labs with test prices**, **1 primary patient with a consented caregiver**, **3 clinic patients across drop-off funnel stages**, and **sample lab report PDFs/PNGs** in `backend/seed_assets/`.

| Role | Name | Phone | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Patient** | Lakshmi Devi (68F) | `9845011111` | `patient123` | Hindi/English, caregiver Arjun Verma (`9845099999`), shows first-use Consent screen on first login |
| **Doctor** | Dr. Ananya Iyer (General Medicine) | `9845022222` | `doctor123` | Indiranagar, speaks `en/ta/hi`, ₹500 — sees briefs, critical alerts & drop-off funnel |
| **Doctor** | Dr. Rajeshwar Rao (Cardiology) | `9845022223` | `doctor123` | Koramangala, speaks `en/te/hi`, ₹800 |
| **Doctor** | Dr. Kavita Deshmukh (Endocrinology) | `9845022224` | `doctor123` | HSR Layout, speaks `en/hi`, ₹650 |

*(You can also click **Patient (Lakshmi)** or **Doctor (Dr. Ananya)** right inside the landing page auth card to pre-fill credentials, or register brand-new accounts.)*

---

## Using Wispr Flow Dictation (No API Key Required)

CareBridge’s patient chat is optimized for **Wispr Flow Desktop** system-wide dictation out of the box — **no Wispr API key is needed**:

1. Install the **Wispr Flow** desktop app (`https://wisprflow.ai`) on Windows or macOS and enable English, Hindi, Tamil, and/or Telugu in Wispr’s language preferences.
2. Confirm your Wispr dictation shortcut (commonly `Ctrl + Win` on Windows or `Fn` on macOS).
3. Open **http://127.0.0.1:5173** and sign in as a patient — the large auto-growing chat bar at the bottom is **already focused** and automatically re-focuses after every spoken reply, card, send action, and window focus return.
4. Press your Wispr shortcut and speak naturally:
   - Your dictated text appears live in the bar across English, Hindi, Tamil, Telugu, and mixed speech.
   - Starting to dictate while CareBridge is speaking immediately interrupts playback (**barge-in**).
   - Press **Enter** / **Send**, or end your dictation with **`send` / `bhejo` / `anuppu`** (trailing punctuation stripped automatically).
   - Short option choices (`"the second one."`, `"option 2."`, `"dusra."`, `"rendavathu."`, `"randavadi."`) and Yes/No confirmations (`"yes."`, `"aama."`, `"haan."`, `"ji."`, `"avunu."`, `"illai."`, `"nahi."`) **auto-submit** without pressing Send.
   - Optional: turn on **“Auto-send after I stop speaking”** in the header Settings popover (`Sliders` icon) to submit 2 seconds after dictation pauses (shows a thin countdown bar; press **Esc** to cancel).
   - A secondary **Use built-in mic** button remains available as a Gemini STT fallback.

### Switching to the Wispr Flow WebSocket API Later

The backend already includes the short-lived token issuer (`POST /api/voice/wispr-token`) and browser 16 kHz PCM WAV WebSocket client. Whenever you obtain a Wispr Flow organization key (`fl-...`), switch `backend/.env`:

```env
STT_PROVIDER=wispr
WISPR_API_KEY=fl-your-org-key
```

Restart FastAPI (`uvicorn`) and the built-in mic button will stream directly to `wss://platform-api.wisprflow.ai/api/v1/dash/client_ws`.

---

## Manual Configuration Checklist (`backend/.env` only)

Never put API keys in `frontend/`. Configure these strictly inside `backend/.env`:

1. **`GEMINI_API_KEY`**: Your Google Gemini API key (`AQ....` or `AIza...`). Powers structured symptom JSON extraction, streaming multilingual dialogue, multimodal lab report reading, default Gemini TTS, and the built-in mic Gemini STT fallback.
2. **`STT_PROVIDER` & `WISPR_API_KEY`** *(optional)*: Defaults to `STT_PROVIDER=gemini` (while Wispr Flow desktop dictation works directly in the chat bar with zero API key). Set `STT_PROVIDER=wispr` + `WISPR_API_KEY=fl-...` later to switch the built-in mic to Wispr Flow WebSocket API.
3. **`TTS_PROVIDER` & `GOOGLE_TTS_API_KEY`** *(optional)*: Defaults to `TTS_PROVIDER=gemini` (reuses `GEMINI_API_KEY`). To switch to Google Cloud Text-to-Speech Neural2/WaveNet voices, set `TTS_PROVIDER=google_cloud` and add `GOOGLE_TTS_API_KEY`.
4. **`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_WHATSAPP_NUMBER`** *(optional stubs)*: Follow-up escalation Steps 2 (Voice Call) and 3 (WhatsApp/SMS) run clean structured stub adapters in `backend/app/services/notifications.py` until you plug in live Twilio credentials.
5. **`DATABASE_URL`** *(optional Postgres upgrade)*: Defaults to local SQLite (`sqlite:///./carebridge.db`). To move to PostgreSQL, install `psycopg[binary]` and update `DATABASE_URL=postgresql+psycopg://user:password@host:5432/carebridge`.
6. **`JWT_SECRET` & `ENCRYPTION_KEY`**: Generate strong unique production values before deploying.
