<div align="center">

# CareBridge

### *Voice-first healthcare navigation — from first symptom to explained lab reports & calm clinic briefs.*

[![Live Prototype](https://img.shields.io/badge/Live_Prototype-carebridge--voice.vercel.app-4A5A2A?style=for-the-badge&logo=vercel&logoColor=white)](https://carebridge-voice.vercel.app)
[![BUILD 2036 Deck](https://img.shields.io/badge/BUILD_2036_Deck-15_Slides_PDF-B44E34?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](./pitch-deck/out/carebridge-build2036-deck.pdf)
[![Demo Video](https://img.shields.io/badge/Demo_Video-Watch_Walkthrough-2B2A26?style=for-the-badge&logo=youtube&logoColor=white)](./demo-video/carebridge-demo.mp4)

![React 18](https://img.shields.io/badge/React_18_+_Vite_6-4A5A2A?style=flat-square&logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI_+_SQLAlchemy_2.0-2B2A26?style=flat-square&logo=fastapi&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-4A5A2A?style=flat-square&logo=googlegemini&logoColor=white)
![Wispr Flow](https://img.shields.io/badge/Wispr_Flow_Voice-6E8242?style=flat-square)
![Languages](https://img.shields.io/badge/Languages-தமிழ்_%7C_हिन्दी_%7C_తెలుగు_%7C_English-B8832E?style=flat-square)
![DPDP Aligned](https://img.shields.io/badge/Privacy-Fernet_AES_+_DPDP_Aligned-3B4B1F?style=flat-square)

<p>
  <strong>Built by Team Ai_Mavericks</strong> (Sanjay S &amp; Hariharan S) · <strong>TiE Global Summit 2026 Indore · BUILD 2036</strong>
</p>

<p>
  <a href="#product-tour">Product Tour</a> ·
  <a href="#judge-30-second-walkthrough">30-Sec Judge Guide</a> ·
  <a href="#core-capabilities">Capabilities</a> ·
  <a href="#architecture--care-flow">Architecture</a> ·
  <a href="#measured-performance">Benchmarks</a> ·
  <a href="#local-setup">Local Setup</a>
</p>

</div>

---

> [!IMPORTANT]
> **Clinical Safety Guardrail:** CareBridge organizes and explains care — it **never diagnoses conditions or prescribes medicine**. Urgent red-flag symptoms bypass routine booking and escalate directly to emergency guidance (**112 / 108**) and clinician contact.

---

## Why CareBridge?

A single routine checkup asks patients and families to move across clinic reception calls, booking apps, diagnostic lab portals, dense multi-page lab PDFs, and handwritten reminder notes — while neighborhood doctors review fragmented history in short consultation slots.

**CareBridge** unifies the full outpatient loop into **one calm, voice-first experience** across **Tamil (`தமிழ்`), Hindi (`हिन्दी`), Telugu (`తెలుగు`), and English** (including everyday mixed speech), while giving doctors a **zero-chat, one-page pre-visit brief** before every appointment.

---

## Product Tour

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./build2036-deck/public/snapshots/snap-landing.jpg" alt="CareBridge Landing & One-Click Demo Access" />
      <br />
      <strong>1. Calm Voice-First Entry</strong><br />
      <sub>Multilingual onboarding with one-click Patient &amp; Doctor demo sign-in.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./build2036-deck/public/snapshots/snap-patient.jpg" alt="Patient Voice Companion & 4 Doctor Options" />
      <br />
      <strong>2. Spoken Triage &amp; 4 Transparent Options</strong><br />
      <sub>Compare Earliest, Best Fit, Lowest Cost &amp; Same Doctor — select by tap or voice.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./build2036-deck/public/snapshots/snap-report.jpg" alt="Plain-Language Lab Report Explainer & Visual Range Bars" />
      <br />
      <strong>3. Plain-Language Lab Report Explainer</strong><br />
      <sub>Visual normal-range bars, 6-month trends, spoken read-aloud &amp; grounded report Q&amp;A.</sub>
    </td>
    <td width="50%" align="center">
      <img src="./build2036-deck/public/snapshots/snap-doctor.jpg" alt="Zero-Chat Doctor Clinic Desk & Pre-Visit Brief" />
      <br />
      <strong>4. Zero-Chat Doctor Clinic Desk</strong><br />
      <sub>One-page pre-visit briefs scannable in under 30 seconds, plus critical lab flags.</sub>
    </td>
  </tr>
</table>

---

## Judge 30-Second Walkthrough

Try the deployed app directly at **[carebridge-voice.vercel.app](https://carebridge-voice.vercel.app)** with zero setup:

| Step | Action | What You'll Experience |
| :--- | :--- | :--- |
| **1** | Click **Patient (Lakshmi)** on the landing card | Voice intake composer, symptom summary, and **4 ranked doctor options** selectable by tap or voice (`"option 2"`, `"dusra"`, `"rendavathu"`) |
| **2** | Confirm a booking or open **Complete Blood Count Report** | Explicit **spoken Yes/No booking gate** and **Hemoglobin 10.4 g/dL** explained aloud with visual normal-range bars (`12.0 – 15.0`) |
| **3** | Sign out → Click **Doctor (Dr. Ananya)** | **Zero-chat clinic desk** with Lakshmi's one-page pre-visit brief, Deepak's critical potassium alert, and drop-off follow-up queue |

> **Submission Assets:** [BUILD 2036 Pitch Deck (PDF)](./pitch-deck/out/carebridge-build2036-deck.pdf) · [End-to-End Demo Video (MP4)](./demo-video/carebridge-demo.mp4)

---

## Core Capabilities

| # | Capability | How It Works | Status |
| :---: | :--- | :--- | :---: |
| **01** | **Multilingual Spoken Triage** | Dictate symptoms naturally via **Wispr Flow** (or built-in Gemini mic fallback) in Tamil, Hindi, Telugu, or English; extracts onset, severity, and red flags with instant barge-in playback | `Built` |
| **02** | **Four Transparent Care Options** | Ranks doctor and lab slots across **Earliest**, **Best Fit**, **Lowest Cost**, and **Same Doctor** with upfront fees and timings | `Built` |
| **03** | **Explicit Yes / No Voice Gate** | Never books silently — repeats clinic, doctor, date, time, and fee aloud and waits for clear multilingual confirmation (`Yes` / `Haan` / `Aama` / `Avunu`) | `Built` |
| **04** | **Lab Report Range Bars & Audio** | Converts encrypted lab PDFs/photos into plain-speech summaries, visual normal ranges, 6-month sparklines, and report-grounded Q&A | `Built` |
| **05** | **One-Page Doctor Pre-Visit Brief** | Displays chief complaints, medications, red flags, critical lab alerts, and patient questions on one calm screen — zero chat overload | `Built` |
| **06** | **Caregiver Consent & Follow-Up** | One-tap grant/revoke family visibility + **4-step follow-up ladder** (`Voice → Reminder → Caregiver → Clinic`) with Twilio adapters wired for pilot | `App Built · SMS Pilot` |

---

## Architecture & Care Flow

```mermaid
flowchart LR
    P["Patient Voice (TA · HI · TE · EN)"] --> W["Wispr Flow / Gemini STT"]
    W --> G["Google Gemini Triage & Safety"]
    G --> R{"Urgent Red Flags?"}
    R -- "Yes" --> E["Emergency Escalation (112 / 108)"]
    R -- "No" --> O["4 Options & Spoken Yes/No Gate"]
    O --> L["Encrypted Lab PDFs & Spoken Audio"]
    L --> D["Doctor 1-Page Pre-Visit Brief"]
    D --> F["4-Step Follow-Up & Caregiver View"]
```

### Technology Stack

| Layer | Technologies | Role |
| :--- | :--- | :--- |
| **Frontend** | React 18, React Router v7, Vite 6, Tailwind CSS v4, Framer Motion, Noto Indic Fonts | Lazy code-split Patient, Doctor, and Caregiver Consent routes deployed on **Vercel** |
| **Voice & AI** | Wispr Flow Dictation / WebSocket API, Google Gemini (`google-genai`), Gemini / Cloud TTS, Web Speech API | Multilingual dictation, structured symptom JSON, multimodal PDF extraction, and zero-cost browser TTS fallback |
| **Backend & Data** | Python FastAPI, Pydantic v2, SQLAlchemy 2.0 (SQLite WAL → PostgreSQL via `DATABASE_URL`) | Typed REST/SSE APIs, red-flag routing, confirmation locks, and drop-off queues |
| **Privacy & Security** | JWT Role Isolation, Fernet (`AES-128-CBC + HMAC`), PHI-Safe Logging, First-Use Consent | Encrypted lab uploads & clinical notes, zero plain-text health logs, aligned with **India's DPDP Act 2023** |

---

## Measured Performance

Directly measured on the Vite production build (`Chromium 1440×900, 2× DPR`) and backend test suite:

| Metric | Measured Result | Notes |
| :--- | :--- | :--- |
| **DOM Content Loaded** | **248 ms** | Full load event in **249 ms** on static build |
| **First Contentful Paint (FCP)** | **596 ms** | Sub-second paint (well under 1.8 s Core Web Vitals threshold) |
| **Route Code-Splitting** | **6 Lazy Chunks** | `740 KB` total raw JS, `55 KB` CSS — Patient (`96.5 KB`), Doctor (`42.9 KB`), Consent (`6.5 KB`) isolated by role |
| **Multilingual Parser Tests** | **100% Pass (`2.01 s`)** | `pytest` suite verifying Tamil, Hindi, Telugu & English dictation + punctuation parsing |
| **End-to-End UI Flows** | **4 / 4 Screens Verified** | Automated Playwright checks across Landing → Patient Chat → Report Drawer → Doctor Desk with zero errors |

---

## Repository Structure

```text
CareBridge-Build-2036/
├── README.md
├── frontend/                     # React 18 + Vite 6 + Tailwind v4 web app (deployed on Vercel)
│   ├── public/                   # AudioWorklet 16 kHz PCM processor & warm editorial artwork
│   └── src/
│       ├── pages/                # LandingPage, ConsentPage, PatientApp, DoctorDashboard
│       ├── components/           # Patient journey panels, Report range bars, Voice safety overlays
│       ├── hooks/                # useWisprComposer (barge-in, voice shortcuts, auto-focus)
│       └── lib/                  # api.js, voiceEngine.js (Wispr WS + SpeechPlayer queue)
├── backend/                      # Python FastAPI + SQLAlchemy 2.0 API
│   ├── app/
│   │   ├── routers/              # auth, voice, patient, reports, followups, doctor
│   │   └── services/             # gemini_llm, wispr, tts, matching, report_insights, notifications
│   ├── seed_assets/              # Sample lab report PDFs & PNG
│   └── tests/                    # Full 17-step E2E suite & report dashboard verification
├── build2036-deck/               # TiE Global Summit BUILD 2036 15-slide deck source & previews
├── pitch-deck/                   # Pitch deck source & exported carebridge-build2036-deck.pdf
└── demo-video/                   # Remotion + ElevenLabs launch film & carebridge-demo.mp4
```

---

## Local Setup

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Configure backend keys from template
Copy-Item .env.example .env

# Seed local SQLite database & sample lab reports
.\.venv\Scripts\python.exe -m app.seed

# Run FastAPI server on http://127.0.0.1:8001
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8001 --reload
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** — Vite automatically proxies `/api/*` to `http://127.0.0.1:8001`.

### 3. Run End-to-End Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v tests/test_journey_e2e.py
```

---

<details>
<summary><strong>Seeded Demo Accounts &amp; Credentials</strong></summary>

<br />

The seed script populates **3 doctors**, **18 open slots**, **3 nearby diagnostic labs**, **1 primary patient with a consented caregiver**, **3 clinic patients across funnel stages**, and **sample lab reports** in `backend/seed_assets/`.

| Role | Name | Phone | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Patient** | Lakshmi Devi (68F) | `9845011111` | `patient123` | Caregiver Arjun Verma (`9845099999`), first-use consent flow |
| **Doctor** | Dr. Ananya Iyer (General Medicine) | `9845022222` | `doctor123` | Indiranagar · `en/ta/hi` · ₹500 · Pre-visit briefs, critical alerts & funnel |
| **Doctor** | Dr. Rajeshwar Rao (Cardiology) | `9845022223` | `doctor123` | Koramangala · `en/te/hi` · ₹800 |
| **Doctor** | Dr. Kavita Deshmukh (Endocrinology) | `9845022224` | `doctor123` | HSR Layout · `en/hi` · ₹650 |

</details>

<details>
<summary><strong>Wispr Flow Dictation &amp; WebSocket API Guide</strong></summary>

<br />

CareBridge's voice bar works with **Wispr Flow Desktop** out of the box — **no Wispr API key is required**:

1. Install [Wispr Flow](https://wisprflow.ai) on Windows or macOS and enable English, Hindi, Tamil, and/or Telugu.
2. Sign in as a patient — the voice bar stays focused automatically across replies, cards, and window refocus.
3. Dictate naturally: starting speech while CareBridge is talking triggers immediate **barge-in**.
4. Short choices (`"option 2"`, `"the second one"`, `"dusra"`, `"rendavathu"`, `"randavadi"`) and confirmations (`"yes"`, `"aama"`, `"haan"`, `"ji"`, `"avunu"`, `"illai"`, `"nahi"`) **auto-submit** cleanly.
5. End any message with `send` / `bhejo` / `anuppu`, or enable **Auto-send after I stop speaking** in the header Settings menu.

To upgrade the built-in mic button to the **Wispr Flow WebSocket API** (`wss://platform-api.wisprflow.ai/api/v1/dash/client_ws`), set the following in `backend/.env` and restart `uvicorn`:

```env
STT_PROVIDER=wispr
WISPR_API_KEY=fl-your-org-key
```

</details>

<details>
<summary><strong>Environment Configuration Checklist (<code>backend/.env</code> only)</strong></summary>

<br />

Never place API keys in `frontend/`. Configure secrets strictly inside `backend/.env`:

1. **`GEMINI_API_KEY`** — Powers structured symptom extraction, streaming multilingual dialogue, multimodal lab report reading, default Gemini TTS, and built-in mic Gemini STT fallback.
2. **`STT_PROVIDER` & `WISPR_API_KEY`** *(optional)* — Defaults to `STT_PROVIDER=gemini` (while Wispr Flow desktop dictation works directly with zero key).
3. **`TTS_PROVIDER` & `GOOGLE_TTS_API_KEY`** *(optional)* — Defaults to `TTS_PROVIDER=gemini`. Set `TTS_PROVIDER=google_cloud` to use Google Cloud Neural2/WaveNet voices.
4. **`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_WHATSAPP_NUMBER`** *(optional)* — Escalation Steps 2 (Voice Call) & 3 (WhatsApp/SMS) run clean structured stub adapters in `backend/app/services/notifications.py` until live credentials are added.
5. **`DATABASE_URL`** *(optional)* — Defaults to local SQLite (`sqlite:///./carebridge.db`). Switch to `postgresql+psycopg://user:password@host:5432/carebridge` for managed Postgres.
6. **`JWT_SECRET` & `ENCRYPTION_KEY`** — Generate strong unique production secrets before deploying.

</details>

---

## Built Now vs. 6-Week Pilot Roadmap

| Phase | Scope | Target |
| :--- | :--- | :--- |
| **Built Today** | Live Vercel web app, Wispr Flow + Gemini multilingual voice flow, 4-option booking & Yes/No gate, encrypted lab range explainer, zero-chat Doctor Clinic Desk, DPDP consent controls | Ready for live review |
| **Phase 1 · Weeks 1–6** | Lean Bengaluru clinic pilot (`₹70K – ₹1.15L` est.): clinician review of 4-language phrasing, encrypted managed PostgreSQL, live pre-visit brief metrics | 1–2 clinics · 150–250 patients |
| **Phase 2 · Months 2–4** | Activate wired Twilio WhatsApp/voice reminder loops, connect NABL partner lab home-collection & PDF webhooks, validate modest Clinic SaaS pricing (always free for patients) | 5–10 clinics |
| **Phase 3 · Months 4–12** | **ABDM / ABHA** health ID interoperability, Kannada / Marathi / Bengali voice support, and chronic-care coaching for hypertension & diabetes | 20 clinics · 6,000 patients |

---

<div align="center">

**Team Ai_Mavericks** · Sanjay S *(Team Leader)* &amp; Hariharan S

*Calm, dignified, voice-first healthcare for every family.*

</div>
