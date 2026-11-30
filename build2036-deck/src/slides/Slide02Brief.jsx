import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide02Brief() {
  const pillars = [
    {
      num: '01',
      title: 'Speak Naturally in Your Language',
      desc: 'Patients speak symptoms in Tamil, Hindi, Telugu, or English using Wispr Flow dictation — choosing the language that feels most natural.',
    },
    {
      num: '02',
      title: 'Confirm Every Step by Voice',
      desc: 'CareBridge returns four clear doctor or lab options (Earliest, Best Fit, Lowest Cost, Same Doctor) and always asks a plain Yes/No before booking.',
    },
    {
      num: '03',
      title: 'Reports Read Aloud, Doctors Briefed',
      desc: 'Dense lab PDFs turn into spoken plain-language range bars for patients, while doctors receive a clean one-page pre-visit brief before the consultation.',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={2}
      sectionLabel="Slide 02 · Prototype Summary"
      title="Brief about the Prototype: CareBridge"
      subtitle="A voice-first care companion that guides patients from first symptom to follow-up, and prepares clinics before every visit."
      badge="Working End-to-End Prototype"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* Top Hero Narrative Strip */}
        <div className="b2036-card-olive p-6 flex items-center justify-between gap-8">
          <div className="flex-1">
            <p className="text-[14px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A] mb-1.5">
              Core Concept · Healthcare Asks a Lot of People
            </p>
            <p className="text-[22px] text-[#1C1B1A] leading-relaxed m-0">
              A single routine checkup asks patients to switch between <strong>clinic phones, booking apps,
              diagnostic portals, dense lab PDFs, and reminder notes</strong> — while clinicians review fragmented history
              in short consultation slots. <strong>CareBridge</strong> brings the full outpatient journey into one calm,
              spoken experience where patients like Lakshmi stay informed and in control.
            </p>
          </div>
          <div className="shrink-0 w-[340px] bg-white rounded-xl border border-[#CED7BE] p-4">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#4A5A2A] mb-2">
              Supported Language Choices
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] text-[17px] font-semibold text-[#1C1B1A] font-tamil">
                தமிழ் <span className="text-[13px] font-normal text-[#5A564E] font-sans">Tamil</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] text-[17px] font-semibold text-[#1C1B1A] font-hindi">
                हिन्दी <span className="text-[13px] font-normal text-[#5A564E] font-sans">Hindi</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] text-[17px] font-semibold text-[#1C1B1A] font-telugu">
                తెలుగు <span className="text-[13px] font-normal text-[#5A564E] font-sans">Telugu</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-[#F8F5EE] text-[17px] font-semibold text-[#1C1B1A]">
                English <span className="text-[13px] font-normal text-[#5A564E]">Default</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Core Pillars */}
        <div className="grid grid-cols-3 gap-5">
          {pillars.map((p) => (
            <div key={p.num} className="b2036-card-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-serif-title text-[34px] font-bold text-[#D90000] leading-none">
                    {p.num}
                  </span>
                  <span className="w-8 h-[2px] bg-[#D90000]/30" />
                </div>
                <h2 className="text-[23px] font-bold text-[#1C1B1A] mb-2 leading-snug">
                  {p.title}
                </h2>
                <p className="text-[18px] text-[#4E4B45] leading-relaxed m-0">
                  {p.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Built Now vs Planned Honesty Bar */}
        <div className="grid grid-cols-2 gap-5">
          <div className="b2036-card p-5 flex items-start gap-4">
            <div className="shrink-0 mt-0.5">
              <StatusPill status="built">Built in Prototype</StatusPill>
            </div>
            <p className="text-[17px] text-[#2B2A26] leading-snug m-0">
              Live React + FastAPI web app deployed on Vercel: <strong>Wispr Flow voice intake</strong>,
              4-language replies &amp; spoken TTS, 4-option doctor/lab booking with Yes/No confirmation,
              plain-language CBC report explainer with visual range bars, <strong>zero-chat doctor clinic desk</strong>,
              and consent-based caregiver view.
            </p>
          </div>
          <div className="b2036-card p-5 flex items-start gap-4">
            <div className="shrink-0 mt-0.5">
              <StatusPill status="planned">Planned for Pilot</StatusPill>
            </div>
            <p className="text-[17px] text-[#2B2A26] leading-snug m-0">
              Live clinic scheduling APIs, NABL diagnostic lab webhooks, verified WhatsApp &amp; voice-call reminders
              via Twilio adapters, PostgreSQL migration, and clinician-reviewed regional medical phrasing during our
              <strong> 6-week Bengaluru clinic pilot</strong>.
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
