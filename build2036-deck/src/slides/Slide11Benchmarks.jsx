import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';
import benchmarks from '../data/benchmarks.json';

export default function Slide11Benchmarks() {
  const chunks = [
    { name: 'Core App Shell (index.js)', kb: 542.5, pct: 100, note: 'React + Router + UI Core', color: '#4A5A2A' },
    { name: 'Patient Voice Workspace (lazy)', kb: 96.5, pct: 18, note: 'Loaded only on /patient', color: '#D90000' },
    { name: 'Landing Artwork (lazy)', kb: 68.8, pct: 13, note: 'Loaded only on landing', color: '#B8832E' },
    { name: 'Compiled Stylesheet (index.css)', kb: 56.7, pct: 11, note: 'Tailwind v4 purged CSS', color: '#5A564E' },
    { name: 'Doctor Clinic Desk (lazy)', kb: 42.9, pct: 8, note: 'Loaded only on /doctor', color: '#3B4B1F' },
    { name: 'Caregiver Consent Route (lazy)', kb: 6.5, pct: 2, note: 'Loaded only on /consent', color: '#8C867B' },
  ];

  const checks = [
    {
      area: 'Multilingual Voice & Punctuation Parsing',
      result: 'PASS (2.01s)',
      detail: 'pytest test_wispr_dictation_punctuation_parsers verifies spoken Tamil, Hindi, Telugu & English option selection and confirmation phrasing.',
      status: 'measured',
    },
    {
      area: 'End-to-End Prototype Flow Capture',
      result: '4 / 4 Screens',
      detail: 'Automated Playwright verification across Landing → Patient 4-Option Chat → Report Range Drawer → Doctor Clinic Desk with zero runtime errors.',
      status: 'built',
    },
    {
      area: 'Security & Non-Diagnostic Guardrails',
      result: 'Verified in Code',
      detail: 'JWT role separation, Fernet encryption for stored records/PDFs, explicit Yes/No booking gate & non-diagnostic report disclaimers enforced.',
      status: 'built',
    },
    {
      area: 'Pilot Field Benchmarks (Next Phase)',
      result: 'Planned in Clinic',
      detail: 'Live noisy-clinic Wispr ASR word-error rate, report listen completion, follow-up return rate & doctor brief prep time across 150–250 pilot patients.',
      status: 'planned',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={11}
      sectionLabel="Slide 11 · Performance & Verification"
      title="Prototype Performance report / Benchmarking"
      subtitle="Measured production-build metrics from Chromium (1440×900, 2× DPR), Vite bundle analysis, and automated backend tests."
      badge="Real Measured Metrics"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* Top 4 Measured KPI Cards */}
        <div className="grid grid-cols-4 gap-5">
          <div className="b2036-card-white p-5 border-t-4 border-t-[#4A5A2A]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#5A564E]">DOM Content Loaded</span>
              <StatusPill status="measured">Measured</StatusPill>
            </div>
            <p className="font-serif-title text-[42px] font-bold text-[#1C1B1A] m-0 leading-none">
              {benchmarks.landingTiming.domContentLoadedMs} ms
            </p>
            <p className="text-[14px] text-[#524E47] mt-1.5 mb-0">
              Full load event in <strong>{benchmarks.landingTiming.loadEventMs} ms</strong> on static build
            </p>
          </div>

          <div className="b2036-card-white p-5 border-t-4 border-t-[#D90000]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#5A564E]">First Contentful Paint</span>
              <StatusPill status="measured">Measured</StatusPill>
            </div>
            <p className="font-serif-title text-[42px] font-bold text-[#D90000] m-0 leading-none">
              {benchmarks.landingTiming.fcpMs} ms
            </p>
            <p className="text-[14px] text-[#524E47] mt-1.5 mb-0">
              Sub-second paint (well under 1.8s Web Vitals Good threshold)
            </p>
          </div>

          <div className="b2036-card-white p-5 border-t-4 border-t-[#B8832E]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#5A564E]">Route Code-Splitting</span>
              <StatusPill status="measured">Measured</StatusPill>
            </div>
            <p className="font-serif-title text-[42px] font-bold text-[#1C1B1A] m-0 leading-none">
              6 Chunks
            </p>
            <p className="text-[14px] text-[#524E47] mt-1.5 mb-0">
              Total raw JS {benchmarks.totalJsKb} KB · CSS {benchmarks.totalCssKb} KB (role-isolated)
            </p>
          </div>

          <div className="b2036-card-white p-5 border-t-4 border-t-[#1C1B1A]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#5A564E]">Parser Unit Suite</span>
              <StatusPill status="built">Verified</StatusPill>
            </div>
            <p className="font-serif-title text-[42px] font-bold text-[#4A5A2A] m-0 leading-none">
              100% Pass
            </p>
            <p className="text-[14px] text-[#524E47] mt-1.5 mb-0">
              Multilingual dictation parser passed in <strong>2.01 s</strong> (pytest)
            </p>
          </div>
        </div>

        {/* Bottom 2-Col Split: Bundle Breakdown Bars + Verification Matrix */}
        <div className="grid grid-cols-12 gap-5 flex-1">
          {/* Left 5 cols: Real Asset Size Chart */}
          <div className="col-span-5 b2036-card-white p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-[20px] font-bold text-[#1C1B1A] mb-1">
                Production Bundle Breakdown (Vite Build)
              </h2>
              <p className="text-[14.5px] text-[#5A564E] mb-4">
                Lazy route loading ensures Patient, Doctor, and Caregiver views download only their own code.
              </p>

              <div className="space-y-3.5">
                {chunks.map((c) => (
                  <div key={c.name}>
                    <div className="flex justify-between text-[14.5px] mb-1">
                      <span className="font-semibold text-[#1C1B1A]">{c.name}</span>
                      <span className="font-bold text-[#4E4B45] tabular-nums">{c.kb} KB</span>
                    </div>
                    <div className="h-3 rounded-full bg-[#EFECE3] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.max(c.pct, 4)}%`, backgroundColor: c.color }}
                      />
                    </div>
                    <p className="text-[12px] text-[#757066] m-0 mt-0.5">{c.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 7 cols: Verification & Field Benchmarking Matrix */}
          <div className="col-span-7 b2036-card-white p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-[20px] font-bold text-[#1C1B1A] mb-3.5">
                Quality, Safety &amp; Field Benchmarking Matrix
              </h2>
              <div className="space-y-3">
                {checks.map((row) => (
                  <div
                    key={row.area}
                    className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6E0D3] flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-[16.5px] font-bold text-[#1C1B1A]">{row.area}</span>
                        <StatusPill status={row.status}>{row.result}</StatusPill>
                      </div>
                      <p className="text-[14.5px] text-[#4E4B45] m-0 leading-snug">{row.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
