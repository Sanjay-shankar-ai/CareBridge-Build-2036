import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide08TechStack() {
  const layers = [
    {
      title: 'Frontend & Accessibility',
      accent: '#4A5A2A',
      items: [
        { name: 'React 18 + React Router v7', role: 'Lazy code-split Patient, Doctor, and Caregiver Consent routes', status: 'built' },
        { name: 'Vite 6 + Tailwind CSS v4', role: 'Fast static bundling & high-contrast editorial UI tokens', status: 'built' },
        { name: 'Framer Motion + Noto Indic Fonts', role: 'Calm transitions & crisp Tamil, Devanagari, Telugu rendering', status: 'built' },
      ],
    },
    {
      title: 'Voice & AI Pipeline',
      accent: '#D90000',
      items: [
        { name: 'Wispr Flow Dictation', role: 'Natural multilingual voice input with server-scoped short tokens', status: 'built' },
        { name: 'Google Gemini (google-genai)', role: 'Structured triage intake, doctor pre-visit briefs & plain report text', status: 'built' },
        { name: 'Cloud TTS + Web Speech API', role: 'Spoken read-aloud in 4 languages with automatic zero-cost fallback', status: 'built' },
      ],
    },
    {
      title: 'Backend, Data & Security',
      accent: '#1C1B1A',
      items: [
        { name: 'FastAPI + Pydantic v2 (Python)', role: 'Typed REST APIs, red-flag checks & Yes/No booking confirmation lock', status: 'built' },
        { name: 'SQLAlchemy · SQLite → PostgreSQL', role: 'Relational patient journeys, labs, consent logs & drop-off queue', status: 'built' },
        { name: 'JWT + Fernet AES Encryption', role: 'Role-isolated access plus at-rest field & report encryption', status: 'built' },
      ],
    },
    {
      title: 'Deployment & Pilot Stack',
      accent: '#B8832E',
      items: [
        { name: 'Vercel Edge Hosting', role: 'Live frontend deployment at carebridge-voice.vercel.app', status: 'built' },
        { name: 'Twilio Voice & WhatsApp Adapters', role: '4-step gentle follow-up reminders & caregiver alerts (adapter wired)', status: 'planned' },
        { name: 'Clinic HMS, NABL & ABDM Connectors', role: 'Live partner scheduling, lab PDF ingestion & ABHA interoperability', status: 'planned' },
      ],
    },
  ];

  return (
    <TemplateSlide
      slideNumber={8}
      sectionLabel="Slide 08 · Technology Stack"
      title="Technologies to be used in the solution"
      subtitle="Production-proven open web, Python, and AI technologies verified directly in the CareBridge repository."
      badge="Full-Stack Verified"
    >
      <div className="flex flex-col gap-3.5 h-full justify-between">
        <div className="grid grid-cols-2 gap-4 flex-1">
          {layers.map((layer) => (
            <div
              key={layer.title}
              className="b2036-card-white p-4 flex flex-col justify-between"
              style={{ borderLeft: `6px solid ${layer.accent}` }}
            >
              <div>
                <h2 className="text-[20px] font-bold text-[#1C1B1A] mb-2.5 pb-1.5 border-b border-[#EAE5D9]">
                  {layer.title}
                </h2>
                <div className="space-y-2">
                  {layer.items.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-start justify-between gap-3 px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E7E2D6]"
                    >
                      <div className="min-w-0">
                        <p className="text-[17px] font-bold text-[#1C1B1A] m-0 leading-tight">
                          {item.name}
                        </p>
                        <p className="text-[14.5px] text-[#4E4B45] mt-0.5 mb-0 leading-snug">
                          {item.role}
                        </p>
                      </div>
                      <div className="shrink-0 mt-0.5">
                        <StatusPill status={item.status}>
                          {item.status === 'built' ? 'Active' : 'Pilot'}
                        </StatusPill>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Testing & Quality Verification Strip */}
        <div className="b2036-card px-5 py-3 flex items-center justify-between text-[15.5px]">
          <div>
            <strong className="text-[#4A5A2A]">Verification Tooling:</strong>{' '}
            <span className="text-[#2B2A26]">
              Pytest backend test suite (multilingual dictation &amp; punctuation parsers), Playwright automated UI audit, and Vite code-split production builds.
            </span>
          </div>
          <span className="shrink-0 font-bold text-[#1C1B1A] bg-white px-4 py-1.5 rounded-full border border-[#DFD8C8] text-[14px]">
            Zero Paid Proprietary Lock-In
          </span>
        </div>
      </div>
    </TemplateSlide>
  );
}
