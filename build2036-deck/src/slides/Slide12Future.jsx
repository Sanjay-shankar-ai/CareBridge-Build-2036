import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide12Future() {
  const phases = [
    {
      phase: 'PHASE 01 · WEEKS 1–6',
      title: 'Bengaluru Clinic Pilot',
      accent: '#D90000',
      goal: 'Goal: 1–2 Clinics · 150–250 Patients',
      bullets: [
        'Clinician review of Tamil, Hindi, Telugu & English symptom & report phrasing.',
        'Deploy encrypted PostgreSQL backend with live doctor pre-visit brief usage.',
        'Measure spoken booking completion, report audio replay & clinic prep time saved.',
      ],
    },
    {
      phase: 'PHASE 02 · MONTHS 2–4',
      title: 'Live Lab & Reminder Loops',
      accent: '#4A5A2A',
      goal: 'Goal: 5–10 Clinics · Automated Loops',
      bullets: [
        'Activate Twilio WhatsApp & voice-call escalation reminders (adapter already wired).',
        'Connect NABL partner lab home-collection slots & automated lab PDF ingestion.',
        'Validate monthly Clinic SaaS pricing based on recovered follow-ups.',
      ],
    },
    {
      phase: 'PHASE 03 · MONTHS 4–12',
      title: 'ABDM & Regional Scale',
      accent: '#B8832E',
      goal: 'Year-1 Goal: 20 Clinics · 6,000 Patients',
      bullets: [
        'Integrate ABDM / ABHA health IDs for portable consent-based patient records.',
        'Expand to Kannada, Marathi, and Bengali voice support across South & West India.',
        'Add chronic-care coaching modules for hypertension & diabetes monitoring.',
      ],
    },
  ];

  return (
    <TemplateSlide
      slideNumber={12}
      sectionLabel="Slide 12 · Roadmap & Governance"
      title="Additional Details / Future Development"
      subtitle="Phased pilot-to-scale execution plan anchored in clinical safety, patient privacy, and measurable clinic outcomes."
      badge="Execution Roadmap"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* 3-Phase Timeline Cards */}
        <div className="grid grid-cols-3 gap-5 flex-1">
          {phases.map((p) => (
            <div
              key={p.phase}
              className="b2036-card-white p-6 flex flex-col justify-between"
              style={{ borderTop: `5px solid ${p.accent}` }}
            >
              <div>
                <p
                  className="text-[13px] font-bold uppercase tracking-[0.14em] mb-1.5"
                  style={{ color: p.accent }}
                >
                  {p.phase}
                </p>
                <h2 className="text-[24px] font-bold text-[#1C1B1A] mb-2">{p.title}</h2>
                <div className="inline-block px-3 py-1 rounded-full bg-[#F8F5EE] border border-[#E2DDD0] text-[13.5px] font-semibold text-[#3A3732] mb-4">
                  {p.goal}
                </div>
                <ul className="space-y-3 text-[16.5px] text-[#3A3732] m-0 p-0 list-none leading-snug">
                  {p.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span
                        className="w-2 h-2 rounded-full mt-2 shrink-0"
                        style={{ backgroundColor: p.accent }}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom 2 Governance & Ethics Panels */}
        <div className="grid grid-cols-2 gap-5">
          <div className="b2036-card-olive p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[19px] font-bold text-[#1C1B1A] m-0">
                Clinical Safety &amp; Privacy Guardrails
              </h3>
              <StatusPill status="built">Non-Negotiable</StatusPill>
            </div>
            <p className="text-[16px] text-[#2B2A26] leading-snug m-0">
              CareBridge <strong>never diagnoses conditions or prescribes medicine</strong>. Urgent red flags escalate directly to emergency/clinic guidance, every booking requires spoken Yes/No consent, records are Fernet-encrypted, and family access can be revoked in one tap — aligned with India’s <strong>DPDP Act 2023</strong>.
            </p>
          </div>

          <div className="b2036-card p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[19px] font-bold text-[#1C1B1A] m-0">
                Key Risks We Are Proactively Testing
              </h3>
              <StatusPill status="planned">Pilot Validation</StatusPill>
            </div>
            <p className="text-[16px] text-[#2B2A26] leading-snug m-0">
              (1) Mixed-language speech accuracy in noisy waiting rooms → tuned Wispr prompts + quick tap fallback; (2) Doctor adoption → zero-chat 1-page briefs taking under 30 seconds to scan; (3) Clinic workflow fit → co-designed with pilot physicians before scaling.
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
