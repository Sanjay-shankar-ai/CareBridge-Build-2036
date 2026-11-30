import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide10Snapshots() {
  const snaps = [
    {
      num: '01',
      title: 'Voice-First Landing & Role Entry',
      caption: 'Four language choices (Tamil, Hindi, Telugu, English) + seeded Patient & Doctor demo entry.',
      src: '/snapshots/snap-landing.jpg',
    },
    {
      num: '02',
      title: 'Patient Workspace + 4 Ranked Doctor Options',
      caption: 'Live 6-step Care Journey card synced with Wispr Flow voice chat & 4 transparent fee/time slots.',
      src: '/snapshots/snap-patient.jpg',
    },
    {
      num: '03',
      title: 'Plain-Language Lab Report & Visual Range Bars',
      caption: 'CBC plain-speech summary, Hemoglobin 10.4 g/dL visual range bar, 6-month trend & audio button.',
      src: '/snapshots/snap-report.jpg',
    },
    {
      num: '04',
      title: 'Doctor Zero-Chat Clinic Desk & Pre-Visit Brief',
      caption: 'Daily queue with critical lab alert, Lakshmi’s 1-page pre-visit brief, patient questions & lab orders.',
      src: '/snapshots/snap-doctor.jpg',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={10}
      sectionLabel="Slide 10 · Live Application Proof"
      title="Snapshots of the prototype"
      subtitle="Full uncropped screenshots captured directly from our working React + FastAPI CareBridge build (1440×900)."
      badge="Real Captured UI"
    >
      <div className="grid grid-cols-2 grid-rows-2 gap-4 h-full">
        {snaps.map((snap) => (
          <div
            key={snap.num}
            className="b2036-card-white p-3 flex flex-col justify-between overflow-hidden"
          >
            <div className="flex-1 min-h-0 rounded-lg overflow-hidden border border-[#E2DDD0] bg-[#F5F1E5] flex items-center justify-center">
              <img
                src={snap.src}
                alt={snap.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="pt-2 flex items-baseline justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[13px] font-bold text-[#D90000] mr-2">{snap.num}</span>
                <span className="text-[16px] font-bold text-[#1C1B1A]">{snap.title}</span>
                <p className="text-[13.5px] text-[#524E47] m-0 mt-0.5 truncate">{snap.caption}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </TemplateSlide>
  );
}
