import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide04Features() {
  return (
    <TemplateSlide
      slideNumber={4}
      sectionLabel="Slide 04 · Product Capabilities"
      title="List of features offered by the solution"
      subtitle="Six core voice-first capabilities with visual representations of how each interaction works in CareBridge."
      badge="6 Core Features"
    >
      <div className="grid grid-cols-3 grid-rows-2 gap-5 h-full">
        {/* Feature 1: Multilingual Voice Intake */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">01 · Voice Intake</span>
              <StatusPill status="built">Built</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">Multilingual Spoken Triage</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Patients dictate symptoms naturally via Wispr Flow in Tamil, Hindi, Telugu, or English; CareBridge extracts onset, severity, and red flags.
            </p>
          </div>
          {/* Visual mini-representation: waveform + language pills */}
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-full bg-[#4A5A2A] flex items-center justify-center shrink-0">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4">
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0" />
                  <line x1="12" y1="17" x2="12" y2="22" />
                </svg>
              </div>
              <svg width="160" height="22" viewBox="0 0 160 22" className="shrink-0">
                {[6, 12, 18, 9, 20, 14, 7, 17, 21, 11, 16, 8, 19, 13, 6].map((h, i) => (
                  <rect key={i} x={i * 10 + 4} y={(22 - h) / 2} width="5" height={h} rx="2.5" fill={i % 3 === 0 ? '#D90000' : '#4A5A2A'} opacity={0.85} />
                ))}
              </svg>
              <span className="text-[12px] font-semibold text-[#4A5A2A] ml-auto">Wispr Flow</span>
            </div>
            <div className="flex gap-1.5 text-[12px] font-semibold">
              <span className="px-2 py-0.5 rounded bg-white border border-[#DED8C8] font-tamil">தமிழ்</span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#DED8C8] font-hindi">हिन्दी</span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#DED8C8] font-telugu">తెలుగు</span>
              <span className="px-2 py-0.5 rounded bg-[#4A5A2A] text-white">English</span>
            </div>
          </div>
        </div>

        {/* Feature 2: 4-Option Doctor & Lab Comparison */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">02 · Smart Matching</span>
              <StatusPill status="built">Built</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">Four Transparent Care Options</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Presents four ranked slots so patients compare time, fit, continuity, and fee at a glance — selectable by tap or saying “option 2”.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-2.5 grid grid-cols-2 gap-1.5 text-[12px]">
            {[
              ['1 · EARLIEST', '₹550 · 9:30 AM', false],
              ['2 · BEST FIT', '₹650 · 10:30 AM', true],
              ['3 · LOWEST COST', '₹350 · 4:30 PM', false],
              ['4 · SAME DOCTOR', '₹500 · 11:00 AM', false],
            ].map(([label, meta, active]) => (
              <div
                key={label}
                className={`px-2.5 py-1.5 rounded-lg border ${
                  active ? 'bg-[#4A5A2A] text-white border-[#4A5A2A]' : 'bg-white text-[#1C1B1A] border-[#E2DDD0]'
                }`}
              >
                <div className="font-bold tracking-wide text-[11px]">{label}</div>
                <div className={active ? 'text-[#E5EED7]' : 'text-[#5A564E]'}>{meta}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Feature 3: Spoken Yes/No Confirmation Gate */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">03 · Safe Booking</span>
              <StatusPill status="built">Built</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">Explicit Yes / No Voice Gate</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Never books silently. Repeats clinic name, day, time, and fee aloud and waits for clear multilingual confirmation (“Yes”, “Haan”, “Aama”).
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-3">
            <p className="text-[13px] font-medium text-[#2B2A26] mb-2 leading-tight">
              “Book Dr. Ananya Iyer · Tue 11:00 AM · ₹500?”
            </p>
            <div className="flex gap-2">
              <div className="flex-1 py-1.5 rounded-lg bg-[#4A5A2A] text-white text-center text-[13px] font-bold">
                ✓ Yes, Confirm
              </div>
              <div className="flex-1 py-1.5 rounded-lg bg-white border border-[#D4CEBF] text-[#4E4B45] text-center text-[13px] font-semibold">
                ✕ No, Change
              </div>
            </div>
          </div>
        </div>

        {/* Feature 4: Plain-Language Lab Report Explainer */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">04 · Lab Clarity</span>
              <StatusPill status="built">Built</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">Visual Range Bars &amp; Spoken Audio</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Turns lab PDFs into plain-speech summaries, 6-month trends, and visual normal ranges with a clear “discuss with your doctor” guardrail.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-3">
            <div className="flex items-center justify-between text-[13px] mb-1.5">
              <span className="font-bold text-[#1C1B1A]">Hemoglobin</span>
              <span className="font-bold text-[#B44E34]">10.4 g/dL · Attention</span>
            </div>
            <div className="relative h-3 rounded-full overflow-hidden flex bg-[#E6E0D2]">
              <div className="w-[28%] bg-[#E0A394]" />
              <div className="w-[44%] bg-[#9BB686]" />
              <div className="w-[28%] bg-[#E0A394]" />
            </div>
            <div className="relative h-3">
              <div className="absolute left-[18%] -top-3.5 w-3.5 h-3.5 rounded-full bg-[#B44E34] border-2 border-white shadow" />
              <div className="flex justify-between text-[11px] text-[#666157] pt-0.5">
                <span>Low</span>
                <span>Normal: 12.0 – 15.0</span>
                <span>High</span>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 5: Doctor One-Page Pre-Visit Brief */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">05 · Clinic Desk</span>
              <StatusPill status="built">Built</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">One-Page Doctor Pre-Visit Brief</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Clinicians view symptoms, duration, medications, critical lab alerts, and patient questions on one calm screen — zero chat overload.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-3 space-y-1.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1C1B1A]">Lakshmi Devi, 68 · 11:00 AM</span>
              <span className="px-2 py-0.5 rounded-full bg-[#E9F0DE] text-[#3B4B1F] text-[11px] font-bold">Confirmed</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="bg-white rounded px-2 py-1 border border-[#E4DEC8] text-[#4E4B45]">Meds: Amlodipine 5mg</div>
              <div className="bg-white rounded px-2 py-1 border border-[#E4DEC8] text-[#4E4B45]">Red flags: None</div>
            </div>
          </div>
        </div>

        {/* Feature 6: Caregiver Consent & Follow-Up Ladder */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-[#D90000] tracking-wider uppercase">06 · Continuity</span>
              <StatusPill status="planned">App Built · Live SMS Pilot</StatusPill>
            </div>
            <h2 className="text-[21px] font-bold text-[#1C1B1A] mb-1.5">Caregiver Consent &amp; Follow-Up</h2>
            <p className="text-[15.5px] text-[#4E4B45] leading-snug mb-3">
              Patients can grant or revoke family caregiver access anytime, while a 4-step reminder ladder keeps lab tests and follow-ups on track.
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F5EE] border border-[#E2DDD0] p-3">
            <div className="flex items-center justify-between text-[11.5px] font-bold text-[#3B4B1F] mb-1.5">
              <span>Step 1 · Voice</span>
              <span>→</span>
              <span>Step 2 · Reminder</span>
              <span>→</span>
              <span>Step 3 · Caregiver</span>
              <span>→</span>
              <span className="text-[#D90000]">Step 4 · Clinic</span>
            </div>
            <div className="h-2 rounded-full bg-[#E2DDD0] overflow-hidden flex">
              <div className="w-1/4 bg-[#4A5A2A]" />
              <div className="w-1/4 bg-[#6E8242]" />
              <div className="w-1/4 bg-[#B8832E]" />
              <div className="w-1/4 bg-[#D90000]" />
            </div>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
