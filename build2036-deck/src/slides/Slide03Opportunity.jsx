import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide03Opportunity() {
  const columns = [
    {
      tag: '01 · DIFFERENTIATION',
      prompt: 'How different is it from any of the other existing ideas?',
      accent: '#D90000',
      points: [
        {
          lead: 'End-to-end journey, not isolated booking:',
          text: 'Connects symptom intake, doctor booking, lab scheduling, spoken report explanation, and follow-up in one continuous thread.',
        },
        {
          lead: 'Zero-chat clinic desk for doctors:',
          text: 'Instead of adding another messaging inbox for busy clinicians, doctors open one structured pre-visit brief with timeline, history, meds, and patient questions.',
        },
        {
          lead: 'Swappable orchestration layer:',
          text: 'Clean adapter boundaries separate voice (Wispr Flow), reasoning (Gemini), speech (TTS), and future clinic/lab APIs.',
        },
      ],
    },
    {
      tag: '02 · PROBLEM RESOLUTION',
      prompt: 'How will it be able to solve the problem?',
      accent: '#4A5A2A',
      points: [
        {
          lead: 'Removes multi-app coordination overhead:',
          text: 'Healthcare asks people to juggle separate portals and small-print forms; CareBridge handles each step through natural conversation.',
        },
        {
          lead: 'Clarity before action:',
          text: 'Every booking presents four transparent choices (Earliest, Best Fit, Lowest Cost, Same Doctor) and locks in only after explicit Yes/No confirmation.',
        },
        {
          lead: 'Closes post-visit & report gaps:',
          text: 'Lab results are explained aloud alongside normal reference ranges, with optional consent-based caregiver visibility and 4-step gentle reminders.',
        },
      ],
    },
    {
      tag: '03 · UNIQUE SELLING PROPOSITION',
      prompt: 'USP of the proposed solution',
      accent: '#B8832E',
      points: [
        {
          lead: 'Choice of four Indian languages:',
          text: 'Speak and listen comfortably in Tamil, Hindi, Telugu, or English — including mixed conversational phrasing like "dusra" or "randavathu".',
        },
        {
          lead: 'Dignity-first safety guardrails:',
          text: 'Never diagnoses or prescribes; flags urgent symptoms immediately, encrypts health records at rest, and always offers a "Talk to a human" path.',
        },
        {
          lead: 'Dual-sided daily value:',
          text: 'Patients arrive calm and prepared; neighborhood clinics improve visit readiness, follow-up completion, and report turnaround.',
        },
      ],
    },
  ];

  return (
    <TemplateSlide
      slideNumber={3}
      sectionLabel="Slide 03 · Opportunity & Value Proposition"
      title="Opportunity: Differentiation, Problem Fit & USP"
      subtitle="Addressing India's growing chronic-care and outpatient coordination demand through voice-first design."
      badge="Cited National Context"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* 3 Exact Template Prompt Columns */}
        <div className="grid grid-cols-3 gap-5 flex-1">
          {columns.map((col) => (
            <div
              key={col.tag}
              className="b2036-card-white p-6 flex flex-col justify-between"
              style={{ borderTop: `5px solid ${col.accent}` }}
            >
              <div>
                <p
                  className="text-[13px] font-bold uppercase tracking-[0.14em] mb-1.5"
                  style={{ color: col.accent }}
                >
                  {col.tag}
                </p>
                <h2 className="text-[22px] font-bold text-[#1C1B1A] leading-snug pb-3 mb-4 border-b border-[#EAE5D9]">
                  {col.prompt}
                </h2>
                <ul className="space-y-3.5 m-0 p-0 list-none">
                  {col.points.map((pt, idx) => (
                    <li key={idx} className="text-[17px] text-[#3A3732] leading-snug">
                      <strong className="text-[#1C1B1A]">{pt.lead}</strong> {pt.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Verified Market Evidence Strip (Zero Invented Stats) */}
        <div className="b2036-card p-4 grid grid-cols-4 gap-4 items-center">
          <div className="pr-3 border-r border-[#DCD5C6]">
            <p className="font-serif-title text-[34px] font-bold text-[#D90000] m-0 leading-none">
              315M
            </p>
            <p className="text-[14px] text-[#3A3732] mt-1 mb-0 leading-tight">
              Adults with hypertension &amp; <strong>101M</strong> with diabetes in India
              <span className="block text-[12px] text-[#757066] mt-0.5">ICMR-INDIAB, The Lancet (2023)</span>
            </p>
          </div>
          <div className="pr-3 border-r border-[#DCD5C6]">
            <p className="font-serif-title text-[34px] font-bold text-[#4A5A2A] m-0 leading-none">
              886M+
            </p>
            <p className="text-[14px] text-[#3A3732] mt-1 mb-0 leading-tight">
              Active internet users in India (958M in 2025); <strong>842M+</strong> Indic-language users
              <span className="block text-[12px] text-[#757066] mt-0.5">IAMAI–Kantar ICUBE (2024/2025)</span>
            </p>
          </div>
          <div className="pr-3 border-r border-[#DCD5C6]">
            <p className="font-serif-title text-[34px] font-bold text-[#B8832E] m-0 leading-none">
              56.0%
            </p>
            <p className="text-[14px] text-[#3A3732] mt-1 mb-0 leading-tight">
              Population speaking Hindi (43.6%), Telugu (6.7%), or Tamil (5.7%)
              <span className="block text-[12px] text-[#757066] mt-0.5">Census of India (2011)</span>
            </p>
          </div>
          <div>
            <p className="font-serif-title text-[34px] font-bold text-[#1C1B1A] m-0 leading-none">
              6,900+
            </p>
            <p className="text-[14px] text-[#3A3732] mt-1 mb-0 leading-tight">
              Registered private medical establishments in Bengaluru Urban
              <span className="block text-[12px] text-[#757066] mt-0.5">Karnataka KPME Records</span>
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
