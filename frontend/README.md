# CareBridge Frontend (Voice-First Patient & Doctor UI)

Frontend-only React + Tailwind CSS v4 + Framer Motion workspace matching the CareBridge landing page design system (`#F6F1E4` cream, `#4A5A2A` deep olive, `#EFE8D6` warm sand, `#E8EFE0` sage, `#B85D3B` / `#9E3B28` muted terracotta, Fraunces editorial serif + DM Sans body).

> The landing page (`src/pages/LandingPage.jsx`), its animations, custom cursor, and login/register card (`src/components/landing/*`) are untouched.

## Folder Structure

```text
src/
├── components/
│   ├── ui/         # Reusable design-system primitives (Button, Card, Chip, Stepper, RangeBar, Sparkline, Drawer, Modal, EditorialArtwork)
│   ├── patient/    # PatientHeader, CareJourneyDashboard, ConversationPanel, ReportDashboardDrawer, ReportsListDrawer, TimelineProfileDrawer, PatientModals
│   ├── doctor/     # DoctorSidebar, DoctorTodayView, DoctorReportsView, DoctorDropoffsView, DoctorPatientsAndProfile
│   └── landing/    # Locked landing page components (untouched)
├── hooks/
│   └── useWisprComposer.js   # Autofocus, Indic burst/paste input, barge-in, trailing send word, <=3-word auto-submit, optional 2s silence countdown
├── mock/
│   ├── seedData.js           # Lakshmi Devi + caregiver, 16 doctors (4/specialty), 3 labs, multi-panel & historical reports, follow-ups, doctor funnel
│   └── i18nReplies.js        # Script-based language detection (EN/HI/TA/TE), flexible voice intent parser, multilingual plain-language copy
├── pages/
│   ├── PatientApp.jsx        # Desktop 62/38 split (Care Journey left + single sticky Conversation right); mobile bottom sheet
│   └── DoctorDashboard.jsx   # Separate clinical layout with Sidebar (Today, Patients, Reports, Drop-offs, Profile) — no chat
└── services/
    ├── careStore.js          # Shared localStorage-backed mock store keeping Patient & Doctor views synced
    ├── patientService.js     # Async Patient journey, booking, reports, Q&A, follow-ups, caregiver & handoff API
    ├── doctorService.js      # Async Doctor appointments, test ordering, reports/advice, drop-off funnel & profile API
    ├── tts.js                # Speech output adapter (browser speechSynthesis now; swap for server TTS later)
    └── voice.js              # Built-in mic STT fallback adapter (Web Speech API + mock fallback; swap for Wispr WS / server STT later)
```

## Plugging in Real STT, TTS & Backend API Later

Because every UI component calls only the async functions in `src/services/*.js`, you can wire a production backend without editing React components:

1. **Real REST API**
   - Replace the function bodies in `src/services/patientService.js` and `src/services/doctorService.js` with `fetch()` calls (e.g. using `src/lib/api.js`) that return the same object shapes.
   - Remove the offline mock fallback in `src/context/AuthContext.jsx` once your auth server is always online.

2. **Real TTS (Gemini TTS / Google Cloud TTS / ElevenLabs)**
   - In `src/services/tts.js`, replace `speakChunk(chunk, langCode, sessionId)` with an async call that fetches audio bytes from your TTS endpoint and plays them via `HTMLAudioElement` / `AudioContext`.
   - `speak()`, `speakSequence()` (used to highlight the 4 appointment cards one by one), `stop()` (barge-in), `setSpeed()`, and `setMuted()` will work unchanged.

3. **Real STT / Wispr WebSocket**
   - Primary dictation already works with the Wispr Flow desktop app typing directly into the focused `<textarea>` managed by `src/hooks/useWisprComposer.js`.
   - For the secondary built-in mic button, replace the internals of `createVoiceSession()` in `src/services/voice.js` with a WebSocket stream (Wispr API, Deepgram, or Gemini STT) calling `onPartial`, `onFinal`, `onError`, and `onEnd`.

## Demo Credentials

- **Patient (Lakshmi Devi):** phone `9845011111`, password `patient123`
- **Doctor (Dr. Ananya Iyer):** phone `9845022222`, password `doctor123`
