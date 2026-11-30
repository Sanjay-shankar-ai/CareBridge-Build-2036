import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide09Cost() {
  const lineItems = [
    {
      item: 'Cloud Hosting & Managed PostgreSQL (India region)',
      scope: 'Frontend on Vercel + FastAPI container + encrypted Postgres + backups',
      estimate: '₹12,000 – ₹18,000',
      note: '6-week pilot run',
    },
    {
      item: 'AI Reasoning, Voice Dictation & Speech (Gemini + Wispr + TTS)',
      scope: '150–250 patients × ~4–6 voice sessions + cached audio summaries',
      estimate: '₹10,000 – ₹18,000',
      note: 'Usage-metered',
    },
    {
      item: 'WhatsApp & Voice Reminder Messaging (Twilio / DLT)',
      scope: '4-step gentle follow-up reminders & optional caregiver alerts',
      estimate: '₹8,000 – ₹14,000',
      note: 'Verified templates',
    },
    {
      item: 'Clinical Phrasing Review & Language QA (4 Languages)',
      scope: 'Doctor review of Tamil, Hindi, Telugu & English red-flag & report phrasing',
      estimate: '₹25,000 – ₹40,000',
      note: 'One-time pilot prep',
    },
    {
      item: 'Security Hardening, Domain, SSL & Clinic Onboarding',
      scope: 'DPDP consent audit, staff walkthroughs & printable clinic QR guides',
      estimate: '₹15,000 – ₹25,000',
      note: '1–2 Bengaluru clinics',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={9}
      sectionLabel="Slide 09 · Pilot Budget & Cost Controls"
      title="Estimated implementation cost (6-Week Clinic Pilot)"
      subtitle="Transparent, lean budget estimate for running our first 1–2 Bengaluru neighborhood clinics (150–250 patients)."
      badge="Estimates · Not Claims"
    >
      <div className="grid grid-cols-12 gap-6 h-full">
        {/* Left 8 cols: Structured Cost Table */}
        <div className="col-span-8 b2036-card-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[22px] font-bold text-[#1C1B1A] m-0">
                Pilot Implementation Breakdown (INR)
              </h2>
              <StatusPill status="planned">Planning Estimate</StatusPill>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E2DDD0]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#F3EFE6] text-[#4E4B45] text-[13px] uppercase tracking-wider">
                    <th className="py-3 px-4 font-bold">Cost Component</th>
                    <th className="py-3 px-4 font-bold">Pilot Scope</th>
                    <th className="py-3 px-4 font-bold text-right w-[195px]">Estimated Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5D9] text-[16px]">
                  {lineItems.map((row) => (
                    <tr key={row.item} className="bg-white">
                      <td className="py-3.5 px-4 font-semibold text-[#1C1B1A] align-top">
                        {row.item}
                        <span className="block text-[12.5px] font-normal text-[#757066] mt-0.5">
                          {row.note}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#4E4B45] align-top leading-snug">
                        {row.scope}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#1C1B1A] text-right align-top tabular-nums whitespace-nowrap">
                        {row.estimate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 p-4 rounded-xl bg-[#F0F3EA] border border-[#C8D3B5] flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#3B4B1F] m-0">
                Total 6-Week Pilot Estimate (Assumed 1–2 Clinics · 150–250 Patients)
              </p>
              <p className="text-[15px] text-[#4E4B45] mt-0.5 mb-0">
                Built lean by the 2-member founding team with zero upfront hardware needed at clinics.
              </p>
            </div>
            <div className="text-right shrink-0 ml-4">
              <p className="font-serif-title text-[34px] font-bold text-[#4A5A2A] m-0 leading-none">
                ₹70K – ₹1.15L
              </p>
              <p className="text-[12.5px] text-[#5A564E] mt-1 mb-0">≈ USD 840 – 1,380 (estimate)</p>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Cost Controls & Sustainability */}
        <div className="col-span-4 flex flex-col gap-5 justify-between">
          <div className="b2036-card p-6 flex-1">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#D90000] mb-2">
              How We Keep Unit Cost Low
            </p>
            <h3 className="text-[22px] font-bold text-[#1C1B1A] mb-3.5">
              Four Built-In Cost Controls
            </h3>
            <ul className="space-y-3 text-[16.5px] text-[#3A3732] m-0 p-0 list-none leading-snug">
              <li>
                <strong className="text-[#1C1B1A]">1. Tiered LLM routing:</strong> Fast, low-cost Gemini Flash handles structured intake &amp; range explanations.
              </li>
              <li>
                <strong className="text-[#1C1B1A]">2. Audio &amp; prompt caching:</strong> Frequently spoken instructions &amp; report summaries are cached rather than re-synthesized.
              </li>
              <li>
                <strong className="text-[#1C1B1A]">3. Free browser TTS fallback:</strong> Web Speech API handles instant read-aloud when cloud TTS is unneeded.
              </li>
              <li>
                <strong className="text-[#1C1B1A]">4. Zero clinic hardware:</strong> Doctors use existing clinic desktops or tablets through any modern browser.
              </li>
            </ul>
          </div>

          <div className="b2036-card-white p-5 border-l-[5px] border-l-[#4A5A2A]">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#4A5A2A] mb-1">
              Planned Post-Pilot Revenue Model
            </p>
            <p className="text-[16px] text-[#2B2A26] leading-snug m-0">
              <strong>Free for patients.</strong> Clinics pay a modest monthly SaaS subscription after the pilot — priced to stay well below the value of recovered follow-ups and faster intake (pricing to be validated during pilot).
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
