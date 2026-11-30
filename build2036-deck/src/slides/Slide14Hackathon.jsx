import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide14Hackathon() {
  const tiers = [
    {
      stage: 'TODAY · STARTING MARKET',
      metric: '~750K',
      unit: 'patients / year (Bengaluru)',
      accent: '#D90000',
      detail: '6,900+ KPME registered private establishments in Bengaluru Urban; targeting 500 neighborhood clinics × 1,500 active patients/yr (assumption). Year-1 goal: 20 clinics (6,000 patients).',
      source: 'Source: Karnataka KPME Records + Planning Assumption',
    },
    {
      stage: '2027–2029 · 4-LANGUAGE EXPANSION',
      metric: '~118M',
      unit: 'Indian adults in 4 languages',
      accent: '#4A5A2A',
      detail: '842M+ Indic-language internet users × 56.0% speaking Hindi, Telugu, or Tamil (≈470M) × conservative 25% recurring outpatient care share (assumption).',
      source: 'Sources: IAMAI–Kantar ICUBE (2024) · Census of India (2011)',
    },
    {
      stage: 'VISION 2036 · NATIONAL SCALE',
      metric: '315M+',
      unit: 'adults needing ongoing care',
      accent: '#B8832E',
      detail: '315M adults with hypertension & 101M with diabetes today — projected to grow through 2036. CareBridge aims to become the multilingual voice layer on top of ABDM / ABHA.',
      source: 'Source: ICMR-INDIAB Study, The Lancet (2023)',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={14}
      sectionLabel="Slide 14 · BUILD 2036 Hackathon Alignment"
      title="Vision 2036: Market Scale, Impact & Why Now"
      subtitle="Aligned with TiE BUILD 2036 (“Build Today. Shape the World of 2036.”) — building dignified voice infrastructure for India’s next decade of healthcare."
      badge="Build Today · Shape 2036"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* 3-Tier Market Scale Ladder */}
        <div className="grid grid-cols-3 gap-5 flex-1">
          {tiers.map((t) => (
            <div
              key={t.stage}
              className="b2036-card-white p-6 flex flex-col justify-between"
              style={{ borderTop: `5px solid ${t.accent}` }}
            >
              <div>
                <p
                  className="text-[12.5px] font-bold uppercase tracking-[0.14em] mb-2"
                  style={{ color: t.accent }}
                >
                  {t.stage}
                </p>
                <p
                  className="font-serif-title text-[56px] font-bold m-0 leading-none"
                  style={{ color: t.accent }}
                >
                  {t.metric}
                </p>
                <p className="text-[17px] font-bold text-[#1C1B1A] mt-1.5 mb-3">
                  {t.unit}
                </p>
                <p className="text-[16px] text-[#3A3732] leading-snug m-0">
                  {t.detail}
                </p>
              </div>
              <p className="text-[12.5px] text-[#757066] mt-4 pt-3 border-t border-[#EAE5D9] mb-0">
                {t.source}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom 2 BUILD 2036 Impact Cards */}
        <div className="grid grid-cols-2 gap-5">
          <div className="b2036-card-olive p-5">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#3B4B1F] mb-1.5">
              Human Impact · Dignity &amp; Inclusion by 2036
            </p>
            <p className="text-[17px] text-[#1C1B1A] leading-snug m-0">
              CareBridge treats Indian languages as a strength, not an afterthought. Older adults manage appointments and understand lab reports independently in their own voice, families stay informed with consent, and neighborhood doctors start every visit with clarity.
            </p>
          </div>

          <div className="b2036-card-red p-5">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#B50000] mb-1.5">
              Why BUILD 2036 · Ready to Pilot Today
            </p>
            <p className="text-[17px] text-[#1C1B1A] leading-snug m-0">
              We are not pitching a concept slide deck — <strong>CareBridge is live today</strong>, architecturally modular, DPDP-conscious, and ready for <strong>1–2 Bengaluru partner clinics</strong>, a clinical language advisor, and a lean 6-week pilot to prove real-world follow-up impact.
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
