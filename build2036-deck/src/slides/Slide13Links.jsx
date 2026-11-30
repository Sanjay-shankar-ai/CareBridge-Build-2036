import React from 'react';
import { TemplateSlide, StatusPill } from '../components/TemplateSlide.jsx';

export default function Slide13Links() {
  const links = [
    {
      num: '01',
      label: 'LIVE DEPLOYED PROTOTYPE (VERCEL)',
      title: 'Interactive CareBridge Web App',
      url: 'https://carebridge-voice.vercel.app',
      desc: 'Test both journeys directly in the browser using one-click demo buttons: Patient (Lakshmi) for voice intake, 4-option booking & CBC report range bars, and Doctor (Dr. Ananya) for the zero-chat pre-visit clinic desk.',
      badge: 'Live & Public',
      status: 'built',
    },
    {
      num: '02',
      label: 'GITHUB REPOSITORY (FULL SOURCE CODE)',
      title: 'CareBridge Frontend, FastAPI Backend & Tests',
      url: 'https://github.com/Sanjay-shankar-ai/CareBridge-Scaler-wispr-flow',
      desc: 'Includes React 18 + Vite frontend (/frontend), FastAPI + SQLAlchemy + Gemini/Wispr backend (/backend), multilingual dictation test suite (/backend/tests), and our Remotion launch film project (/demo-video).',
      badge: 'Open Repo',
      status: 'built',
    },
    {
      num: '03',
      label: 'DEMO VIDEO (PRODUCT LAUNCH FILM)',
      title: '2-Minute End-to-End Voice Journey Walkthrough',
      url: 'https://github.com/Sanjay-shankar-ai/CareBridge-Scaler-wispr-flow/blob/main/demo-video/out/carebridge-demo-redub-raw.mp4',
      desc: 'Full narrated product film demonstrating Lakshmi’s spoken multilingual symptom intake, 4-option doctor selection, spoken Yes/No confirmation, Hemoglobin 10.4 report explanation, and Dr. Ananya’s one-page clinic desk.',
      badge: 'MP4 in Repo',
      status: 'measured',
    },
  ];

  return (
    <TemplateSlide
      slideNumber={13}
      sectionLabel="Slide 13 · Submission Links & Demo Access"
      title="GitHub & Demo video URL"
      subtitle="Direct links to our deployed CareBridge prototype, complete source repository, and walkthrough video."
      badge="Ready for Review"
    >
      <div className="flex flex-col gap-5 h-full justify-between">
        {/* 3 Large Scannable Link Cards */}
        <div className="flex flex-col gap-4 flex-1 justify-center">
          {links.map((item) => (
            <div
              key={item.num}
              className="b2036-card-white p-5 flex items-start gap-6 border-l-[6px] border-l-[#D90000]"
            >
              <div className="font-serif-title text-[40px] font-bold text-[#D90000] leading-none pt-1 shrink-0 w-[56px]">
                {item.num}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    {item.label}
                  </span>
                  <StatusPill status={item.status}>{item.badge}</StatusPill>
                </div>
                <h2 className="text-[22px] font-bold text-[#1C1B1A] mb-1.5">{item.title}</h2>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-[18px] font-bold text-[#D90000] underline underline-offset-4 break-all mb-2"
                >
                  {item.url}
                </a>
                <p className="text-[15.5px] text-[#4E4B45] m-0 leading-snug">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Team & Judge Quick-Test Bar */}
        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-5 b2036-card-olive p-4 flex items-center justify-between">
            <div>
              <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#3B4B1F] m-0">
                Submitted By · Team Ai_Mavericks
              </p>
              <p className="text-[18px] font-bold text-[#1C1B1A] mt-1 mb-0">
                Sanjay S <span className="font-normal text-[#4E4B45]">(Team Leader)</span> · Hariharan S
              </p>
            </div>
          </div>

          <div className="col-span-7 b2036-card p-4 flex items-center justify-between">
            <div>
              <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#D90000] m-0">
                Judge 30-Second Live Demo Guide
              </p>
              <p className="text-[16px] text-[#2B2A26] mt-1 mb-0">
                Open <strong>carebridge-voice.vercel.app</strong> → Click <strong>Patient (Lakshmi)</strong> to test voice chat &amp; report range bars → Sign out → Click <strong>Doctor (Dr. Ananya)</strong> to inspect the pre-visit brief.
              </p>
            </div>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
