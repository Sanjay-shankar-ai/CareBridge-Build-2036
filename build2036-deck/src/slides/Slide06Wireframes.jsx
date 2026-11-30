import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide06Wireframes() {
  return (
    <TemplateSlide
      slideNumber={6}
      sectionLabel="Slide 06 · UX Blueprint & Wireframes"
      title="Wireframes / Mock diagrams of the proposed solution"
      subtitle="Information architecture designed for calm visual scanning, large tap targets, and effortless voice control."
      badge="3 Primary Screens"
    >
      <div className="grid grid-cols-3 gap-6 h-full">
        {/* Wireframe 1: Patient Split-Pane Workspace */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#D90000]">
                Screen 01 · Patient Workspace
              </span>
              <span className="text-[12px] font-semibold text-[#5A564E]">Split-Pane Layout</span>
            </div>

            {/* Clean SVG Wireframe Diagram */}
            <div className="rounded-xl bg-[#FAF8F4] border border-[#DFD9CB] p-3 mb-4">
              <svg viewBox="0 0 480 370" className="w-full h-auto" role="img" aria-label="Patient split pane wireframe">
                {/* Browser chrome */}
                <rect x="4" y="4" width="472" height="362" rx="10" fill="#FFFFFF" stroke="#BDB6A8" strokeWidth="1.5" />
                <rect x="4" y="4" width="472" height="32" rx="10" fill="#EFECE3" />
                <circle cx="22" cy="20" r="4" fill="#D90000" />
                <circle cx="36" cy="20" r="4" fill="#B8832E" />
                <circle cx="50" cy="20" r="4" fill="#4A5A2A" />
                <rect x="330" y="12" width="60" height="16" rx="8" fill="#FFFFFF" stroke="#C8C1B2" />
                <text x="360" y="23" textAnchor="middle" fontSize="8.5" fill="#4E4B45" fontWeight="600">Caregiver</text>
                <rect x="396" y="12" width="70" height="16" rx="8" fill="#FDF0F0" stroke="#E5A8A8" />
                <text x="431" y="23" textAnchor="middle" fontSize="8.5" fill="#B50000" fontWeight="700">Human Help</text>

                {/* Left Pane: Journey Card */}
                <rect x="14" y="46" width="258" height="310" rx="8" fill="#F8F5EE" stroke="#E2DDD0" />
                <text x="26" y="66" fontSize="10" fontWeight="700" fill="#4A5A2A">MY CARE JOURNEY</text>
                <rect x="26" y="74" width="140" height="14" rx="4" fill="#1C1B1A" opacity="0.85" />

                {/* 6 step pills */}
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <rect
                    key={i}
                    x={26 + i * 39}
                    y="98"
                    width="34"
                    height="20"
                    rx="5"
                    fill={i === 1 ? '#4A5A2A' : '#FFFFFF'}
                    stroke={i <= 1 ? '#4A5A2A' : '#D5CFC0'}
                  />
                ))}

                {/* Next Step Banner */}
                <rect x="26" y="128" width="234" height="46" rx="8" fill="#E9F0DE" stroke="#B7C99C" />
                <text x="36" y="146" fontSize="9.5" fontWeight="700" fill="#3B4B1F">NEXT STEP · CHOOSE SLOT</text>
                <rect x="36" y="154" width="160" height="8" rx="3" fill="#4A5A2A" opacity="0.45" />

                {/* Two summary cards */}
                <rect x="26" y="184" width="112" height="96" rx="8" fill="#FFFFFF" stroke="#DDD7C8" />
                <text x="36" y="202" fontSize="9" fontWeight="700" fill="#4A5A2A">SYMPTOMS</text>
                <rect x="36" y="212" width="88" height="7" rx="3" fill="#C7C0B1" />
                <rect x="36" y="225" width="76" height="7" rx="3" fill="#C7C0B1" />
                <rect x="36" y="246" width="40" height="22" rx="4" fill="#F3EFE6" />
                <rect x="82" y="246" width="44" height="22" rx="4" fill="#F3EFE6" />

                <rect x="148" y="184" width="112" height="96" rx="8" fill="#FFFFFF" stroke="#DDD7C8" />
                <text x="158" y="202" fontSize="9" fontWeight="700" fill="#B8832E">APPOINTMENT</text>
                <rect x="158" y="212" width="90" height="7" rx="3" fill="#C7C0B1" />
                <rect x="158" y="225" width="72" height="7" rx="3" fill="#C7C0B1" />
                <rect x="158" y="248" width="90" height="18" rx="5" fill="#FBF3E2" stroke="#E5C993" />

                {/* Labs strip */}
                <rect x="26" y="290" width="234" height="54" rx="8" fill="#FFFFFF" stroke="#DDD7C8" />
                <text x="36" y="310" fontSize="9" fontWeight="700" fill="#1C1B1A">TESTS &amp; EXPLAINED REPORTS</text>
                <rect x="36" y="320" width="190" height="10" rx="4" fill="#EFECE3" />

                {/* Right Pane: Voice Conversation */}
                <rect x="282" y="46" width="184" height="310" rx="8" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="1.5" />
                <text x="294" y="66" fontSize="10" fontWeight="700" fill="#1C1B1A">VOICE CONVERSATION</text>
                <text x="294" y="79" fontSize="8.5" fill="#4A5A2A">Wispr dictation ready</text>

                {/* 4 option cards */}
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <rect
                      x="292"
                      y={92 + i * 48}
                      width="164"
                      height="40"
                      rx="7"
                      fill={i === 1 ? '#F0F3EA' : '#FAF8F4'}
                      stroke={i === 1 ? '#4A5A2A' : '#E2DDD0'}
                    />
                    <text x="302" y={108 + i * 48} fontSize="8.5" fontWeight="700" fill="#4A5A2A">
                      {['1 EARLIEST', '2 BEST FIT', '3 LOWEST COST', '4 SAME DOCTOR'][i]}
                    </text>
                    <rect x="302" y={114 + i * 48} width="84" height="6" rx="2" fill="#B5AFA2" />
                    <rect x="412" y={102 + i * 48} width="36" height="18" rx="9" fill="#4A5A2A" />
                    <text x="430" y={114 + i * 48} textAnchor="middle" fontSize="7.5" fill="#FFFFFF" fontWeight="700">Pick</text>
                  </g>
                ))}

                {/* Mic composer bar */}
                <rect x="292" y="308" width="124" height="34" rx="17" fill="#F8F5EE" stroke="#C8C1B2" />
                <text x="306" y="328" fontSize="8.5" fill="#666157">Speak with Wispr...</text>
                <circle cx="438" cy="325" r="17" fill="#D90000" />
                <text x="438" y="328" textAnchor="middle" fontSize="8.5" fill="#FFFFFF" fontWeight="700">MIC</text>
              </svg>
            </div>
          </div>

          <div className="space-y-1.5 text-[15.5px] text-[#3A3732] border-t border-[#EAE5D9] pt-3">
            <p className="m-0"><strong>Left pane</strong> updates live as the patient speaks — never requiring manual form entry.</p>
            <p className="m-0"><strong>Right pane</strong> pairs Wispr Flow voice dictation with 4 large tap/voice option cards.</p>
          </div>
        </div>

        {/* Wireframe 2: Report Explainer Drawer */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                Screen 02 · Report Explainer
              </span>
              <span className="text-[12px] font-semibold text-[#5A564E]">Focus Drawer</span>
            </div>

            <div className="rounded-xl bg-[#FAF8F4] border border-[#DFD9CB] p-3 mb-4">
              <svg viewBox="0 0 480 370" className="w-full h-auto" role="img" aria-label="Lab report drawer wireframe">
                <rect x="4" y="4" width="472" height="362" rx="10" fill="#EFECE3" stroke="#BDB6A8" strokeWidth="1.5" />
                {/* Blurred background hint */}
                <rect x="18" y="28" width="126" height="318" rx="8" fill="#E3DDD0" />
                {/* Slide-over focus drawer */}
                <rect x="158" y="14" width="308" height="342" rx="10" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
                <text x="174" y="38" fontSize="9.5" fontWeight="700" fill="#4E4B45">← Back to chat</text>
                <rect x="382" y="23" width="70" height="22" rx="11" fill="#4A5A2A" />
                <path d="M394 31 h4 l4 -3 v12 l-4 -3 h-4 z" fill="#FFFFFF" />
                <text x="426" y="37" textAnchor="middle" fontSize="8.5" fill="#FFFFFF" fontWeight="700">Listen</text>

                <text x="174" y="64" fontSize="13.5" fontWeight="700" fill="#1C1B1A">CBC &amp; Wellness Panel</text>
                {/* Plain summary box */}
                <rect x="174" y="76" width="276" height="72" rx="8" fill="#F8F5EE" stroke="#E2DDD0" />
                <rect x="184" y="88" width="248" height="7" rx="3" fill="#8C867B" />
                <rect x="184" y="101" width="228" height="7" rx="3" fill="#8C867B" />
                <rect x="184" y="114" width="190" height="7" rx="3" fill="#8C867B" />
                {/* Summary chips */}
                <rect x="184" y="128" width="66" height="14" rx="7" fill="#E9F0DE" />
                <text x="217" y="138" textAnchor="middle" fontSize="7.5" fill="#3B4B1F" fontWeight="700">12 Normal</text>
                <rect x="256" y="128" width="74" height="14" rx="7" fill="#FBF3E2" />
                <text x="293" y="138" textAnchor="middle" fontSize="7.5" fill="#8E6218" fontWeight="700">2 Slightly Off</text>
                <rect x="336" y="128" width="76" height="14" rx="7" fill="#FDF0F0" />
                <text x="374" y="138" textAnchor="middle" fontSize="7.5" fill="#B50000" fontWeight="700">1 Attention</text>

                {/* Expanded Biomarker Card */}
                <rect x="174" y="158" width="276" height="100" rx="8" fill="#FFFFFF" stroke="#B44E34" strokeWidth="1.5" />
                <text x="186" y="177" fontSize="11" fontWeight="700" fill="#1C1B1A">Hemoglobin · 10.4 g/dL</text>
                {/* Range bar */}
                <rect x="186" y="186" width="65" height="9" rx="4" fill="#E5A99B" />
                <rect x="251" y="186" width="120" height="9" fill="#9BB686" />
                <rect x="371" y="186" width="65" height="9" rx="4" fill="#E5A99B" />
                <circle cx="225" cy="190.5" r="6" fill="#B44E34" stroke="#FFFFFF" strokeWidth="2" />
                <rect x="186" y="206" width="250" height="42" rx="6" fill="#FAF8F4" />
                <text x="194" y="220" fontSize="8.5" fontWeight="700" fill="#4A5A2A">WHAT THIS MEANS + 6-MO TREND</text>
                <rect x="194" y="228" width="210" height="6" rx="2" fill="#ACA598" />
                <rect x="194" y="238" width="160" height="6" rx="2" fill="#ACA598" />

                {/* Normal biomarker row */}
                <rect x="174" y="268" width="276" height="36" rx="8" fill="#FAF8F4" stroke="#E2DDD0" />
                <text x="186" y="290" fontSize="10" fontWeight="600" fill="#1C1B1A">WBC &amp; Platelets · Within Normal Range</text>

                {/* Ask report voice bar */}
                <rect x="174" y="314" width="276" height="30" rx="15" fill="#F8F5EE" stroke="#C8C1B2" />
                <text x="188" y="332" fontSize="8.5" fill="#666157">Ask about this report by voice...</text>
              </svg>
            </div>
          </div>

          <div className="space-y-1.5 text-[15.5px] text-[#3A3732] border-t border-[#EAE5D9] pt-3">
            <p className="m-0"><strong>Audio-first layout:</strong> one-tap Listen reads the full plain-speech summary aloud.</p>
            <p className="m-0"><strong>Visual range bars</strong> highlight what is normal first before noting values to discuss.</p>
          </div>
        </div>

        {/* Wireframe 3: Doctor Zero-Chat Clinic Desk */}
        <div className="b2036-card-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#B8832E]">
                Screen 03 · Doctor Clinic Desk
              </span>
              <span className="text-[12px] font-semibold text-[#5A564E]">Zero-Chat Brief</span>
            </div>

            <div className="rounded-xl bg-[#FAF8F4] border border-[#DFD9CB] p-3 mb-4">
              <svg viewBox="0 0 480 370" className="w-full h-auto" role="img" aria-label="Doctor clinic desk wireframe">
                <rect x="4" y="4" width="472" height="362" rx="10" fill="#FFFFFF" stroke="#BDB6A8" strokeWidth="1.5" />
                {/* Left Sidebar */}
                <rect x="4" y="4" width="84" height="362" rx="10" fill="#F3EFE6" />
                <rect x="14" y="24" width="64" height="22" rx="6" fill="#4A5A2A" />
                <text x="46" y="38" textAnchor="middle" fontSize="8.5" fill="#FFFFFF" fontWeight="700">Today (4)</text>
                {['Patients', 'Reports (1)', 'Drop-offs', 'Profile'].map((item, idx) => (
                  <g key={item}>
                    <rect x="14" y={56 + idx * 30} width="64" height="22" rx="6" fill="#FFFFFF" stroke="#E2DDD0" />
                    <text x="46" y={70 + idx * 30} textAnchor="middle" fontSize="8" fill="#4E4B45" fontWeight="600">{item}</text>
                  </g>
                ))}

                {/* Middle Patient Queue */}
                <text x="102" y="28" fontSize="10" fontWeight="700" fill="#1C1B1A">TODAY&apos;S QUEUE</text>
                <rect x="100" y="38" width="118" height="62" rx="8" fill="#4A5A2A" />
                <text x="110" y="56" fontSize="9.5" fontWeight="700" fill="#FFFFFF">Lakshmi Devi</text>
                <text x="110" y="70" fontSize="8" fill="#E3ECD4">11:00 AM · Confirmed</text>
                <rect x="110" y="78" width="88" height="6" rx="2" fill="#DCE6CA" opacity="0.6" />

                <rect x="100" y="108" width="118" height="58" rx="8" fill="#FAF8F4" stroke="#E2DDD0" />
                <text x="110" y="126" fontSize="9" fontWeight="700" fill="#1C1B1A">Ramesh Nair</text>
                <text x="110" y="140" fontSize="8" fill="#666157">11:45 AM · Tamil</text>

                <rect x="100" y="174" width="118" height="58" rx="8" fill="#FAF8F4" stroke="#E2DDD0" />
                <text x="110" y="192" fontSize="9" fontWeight="700" fill="#1C1B1A">Savitri Amma</text>
                <text x="110" y="206" fontSize="8" fill="#666157">4:00 PM · Telugu</text>

                <rect x="100" y="240" width="118" height="64" rx="8" fill="#FDF0F0" stroke="#D90000" strokeWidth="1.5" />
                <text x="110" y="258" fontSize="9" fontWeight="700" fill="#B50000">Deepak Sharma</text>
                <text x="110" y="272" fontSize="7.5" fill="#B50000" fontWeight="700">CRITICAL · K+ 6.4</text>

                {/* Right One-Page Pre-Visit Brief */}
                <rect x="230" y="20" width="234" height="334" rx="10" fill="#FAF8F4" stroke="#DDD7C8" />
                <text x="244" y="42" fontSize="8.5" fontWeight="700" fill="#4A5A2A">ONE-PAGE PRE-VISIT BRIEF</text>
                <text x="244" y="60" fontSize="13" fontWeight="700" fill="#1C1B1A">Lakshmi Devi, 68</text>

                <rect x="244" y="72" width="206" height="56" rx="7" fill="#FFFFFF" stroke="#E2DDD0" />
                <text x="254" y="88" fontSize="8.5" fontWeight="700" fill="#1C1B1A">SYMPTOMS &amp; TIMELINE</text>
                <rect x="254" y="96" width="176" height="6" rx="2" fill="#B5AFA2" />
                <rect x="254" y="108" width="136" height="6" rx="2" fill="#B5AFA2" />

                <rect x="244" y="136" width="99" height="64" rx="7" fill="#FFFFFF" stroke="#E2DDD0" />
                <text x="252" y="152" fontSize="8" fontWeight="700" fill="#4A5A2A">HISTORY &amp; MEDS</text>
                <rect x="252" y="162" width="78" height="6" rx="2" fill="#C4BEB0" />
                <rect x="252" y="174" width="66" height="6" rx="2" fill="#C4BEB0" />

                <rect x="351" y="136" width="99" height="64" rx="7" fill="#FFFFFF" stroke="#E2DDD0" />
                <text x="359" y="152" fontSize="8" fontWeight="700" fill="#D90000">RED FLAGS</text>
                <rect x="359" y="162" width="76" height="6" rx="2" fill="#C4BEB0" />
                <rect x="359" y="174" width="62" height="6" rx="2" fill="#C4BEB0" />

                <rect x="244" y="208" width="206" height="54" rx="7" fill="#E9F0DE" stroke="#B7C99C" />
                <text x="254" y="224" fontSize="8.5" fontWeight="700" fill="#3B4B1F">QUESTIONS ADDED BY PATIENT</text>
                <rect x="254" y="234" width="180" height="6" rx="2" fill="#4A5A2A" opacity="0.5" />
                <rect x="254" y="245" width="140" height="6" rx="2" fill="#4A5A2A" opacity="0.5" />

                <rect x="244" y="272" width="206" height="68" rx="7" fill="#FFFFFF" stroke="#4A5A2A" />
                <text x="254" y="290" fontSize="9" fontWeight="700" fill="#1C1B1A">1-CLICK LAB ORDER &amp; RECAP</text>
                <rect x="254" y="302" width="110" height="24" rx="6" fill="#4A5A2A" />
                <text x="309" y="317" textAnchor="middle" fontSize="8.5" fill="#FFFFFF" fontWeight="700">Order CBC Panel</text>
              </svg>
            </div>
          </div>

          <div className="space-y-1.5 text-[15.5px] text-[#3A3732] border-t border-[#EAE5D9] pt-3">
            <p className="m-0"><strong>Zero chat inbox:</strong> doctors read one clean brief instead of raw transcripts.</p>
            <p className="m-0"><strong>Actionable desk:</strong> surfaces critical lab flags, overdue drop-offs, and 1-click lab orders.</p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
