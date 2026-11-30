import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide01Cover() {
  return (
    <TemplateSlide variant="cover" slideNumber={1}>
      {/* Clean white area below cover.png red divider (y=630) and above bottom red bar (y=1054) */}
      <div
        className="absolute left-[110px] right-[110px] flex flex-col justify-between"
        style={{ top: '668px', bottom: '56px' }}
      >
        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Left 7 cols: exact required PPTX cover fields */}
          <div className="col-span-8 flex flex-col gap-5">
            <div className="flex items-baseline gap-4 border-b border-[#E5DFD2] pb-3.5">
              <span className="text-[22px] font-bold uppercase tracking-[0.06em] text-[#D90000] w-[285px] shrink-0">
                Team Name :
              </span>
              <span className="text-[30px] font-bold text-[#1C1B1A]">
                Ai_Mavericks
              </span>
              <span className="text-[20px] font-medium text-[#5A564E] ml-2">
                (Sanjay S · Hariharan S)
              </span>
            </div>

            <div className="flex items-baseline gap-4 border-b border-[#E5DFD2] pb-3.5">
              <span className="text-[22px] font-bold uppercase tracking-[0.06em] text-[#D90000] w-[285px] shrink-0">
                Team Leader Name :
              </span>
              <span className="text-[28px] font-semibold text-[#1C1B1A]">
                Sanjay S
              </span>
            </div>

            <div className="flex items-baseline gap-4">
              <span className="text-[22px] font-bold uppercase tracking-[0.06em] text-[#D90000] w-[285px] shrink-0">
                Problem Statement :
              </span>
              <div className="flex-1">
                <p className="font-serif-title text-[32px] font-semibold text-[#1C1B1A] m-0 leading-tight">
                  CareBridge — A Voice-First Healthcare Journey
                </p>
                <p className="text-[20px] text-[#4E4B45] mt-1.5 mb-0 leading-snug">
                  One calm spoken flow connecting symptoms, clinic booking, lab reports,
                  doctor pre-visit briefs, and follow-up across Tamil, Hindi, Telugu, and English.
                </p>
              </div>
            </div>
          </div>

          {/* Right 4 cols: concise project summary card */}
          <div className="col-span-4 b2036-card p-6 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                  Prototype Submission
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E9F0DE] text-[#3B4B1F] text-[12px] font-bold">
                  LIVE DEMO READY
                </span>
              </div>
              <p className="text-[19px] font-semibold text-[#1C1B1A] leading-snug mb-3">
                India runs on voice. Healthcare still asks for forms, apps, and dense PDFs.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full bg-white border border-[#DFD8C8] text-[16px] font-medium text-[#2B2A26] font-tamil">
                  தமிழ்
                </span>
                <span className="px-3 py-1 rounded-full bg-white border border-[#DFD8C8] text-[16px] font-medium text-[#2B2A26] font-hindi">
                  हिन्दी
                </span>
                <span className="px-3 py-1 rounded-full bg-white border border-[#DFD8C8] text-[16px] font-medium text-[#2B2A26] font-telugu">
                  తెలుగు
                </span>
                <span className="px-3 py-1 rounded-full bg-white border border-[#DFD8C8] text-[16px] font-medium text-[#2B2A26]">
                  English
                </span>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#E2DDD0] flex items-center justify-between text-[15px] text-[#524E47]">
              <span>Voice input powered by <strong>Wispr Flow</strong></span>
              <span className="font-semibold text-[#4A5A2A]">carebridge-voice.vercel.app</span>
            </div>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
