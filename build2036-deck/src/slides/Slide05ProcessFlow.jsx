import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide05ProcessFlow() {
  return (
    <TemplateSlide
      slideNumber={5}
      sectionLabel="Slide 05 · Process Flow & Use-Case Diagram"
      title="Process flow diagram: End-to-End Care Journey"
      subtitle="How Patient, CareBridge Voice Orchestrator, and Clinic / Lab roles collaborate across every step."
      badge="9-Step Closed Loop"
    >
      <div className="flex flex-col gap-4 h-full justify-between">
        {/* Main Full-Width Crisp SVG Swimlane Process Flow */}
        <div className="b2036-card-white p-4 flex-1 flex items-center justify-center">
          <svg
            viewBox="0 0 1720 570"
            className="w-full h-full max-h-[560px]"
            role="img"
            aria-label="CareBridge three-actor process flow diagram"
          >
            <defs>
              <marker id="arrowOlive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4A5A2A" />
              </marker>
              <marker id="arrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D90000" />
              </marker>
              <marker id="arrowGold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#B8832E" />
              </marker>
            </defs>

            {/* Swimlane Backgrounds */}
            <rect x="0" y="10" width="1720" height="165" rx="14" fill="#F8F5EE" stroke="#E2DDD0" strokeWidth="1.5" />
            <rect x="0" y="195" width="1720" height="175" rx="14" fill="#F0F3EA" stroke="#CDD7BC" strokeWidth="1.5" />
            <rect x="0" y="390" width="1720" height="165" rx="14" fill="#FDF6F6" stroke="#F0D0D0" strokeWidth="1.5" />

            {/* Swimlane Left Headers */}
            <rect x="14" y="24" width="150" height="137" rx="10" fill="#4A5A2A" />
            <text x="89" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700">PATIENT</text>
            <text x="89" y="106" textAnchor="middle" fill="#E3ECD4" fontSize="13.5">&amp; Family Caregiver</text>
            <text x="89" y="128" textAnchor="middle" fill="#E3ECD4" fontSize="12.5">(Voice / Tap)</text>

            <rect x="14" y="209" width="150" height="147" rx="10" fill="#1C1B1A" />
            <text x="89" y="268" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700">CAREBRIDGE</text>
            <text x="89" y="292" textAnchor="middle" fill="#D9D4CA" fontSize="13.5">Voice + LLM + TTS</text>
            <text x="89" y="314" textAnchor="middle" fill="#D9D4CA" fontSize="12.5">Safety &amp; State Engine</text>

            <rect x="14" y="404" width="150" height="137" rx="10" fill="#D90000" />
            <text x="89" y="462" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700">DOCTOR</text>
            <text x="89" y="486" textAnchor="middle" fill="#FFDADA" fontSize="13.5">&amp; Diagnostic Lab</text>
            <text x="89" y="508" textAnchor="middle" fill="#FFDADA" fontSize="12.5">(Clinic Desk)</text>

            {/* ROW 1: PATIENT NODES */}
            {/* Node 1 */}
            <rect x="195" y="42" width="235" height="102" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="213" y="68" fill="#D90000" fontSize="12" fontWeight="700">STEP 01 · SPEAK</text>
            <text x="213" y="92" fill="#1C1B1A" fontSize="16" fontWeight="700">Describe Symptoms</text>
            <text x="213" y="114" fill="#4E4B45" fontSize="13">Tamil / Hindi / Telugu / Eng</text>
            <text x="213" y="132" fill="#4E4B45" fontSize="12.5">via Wispr Flow dictation</text>

            {/* Node 3 */}
            <rect x="520" y="42" width="250" height="102" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="538" y="68" fill="#D90000" fontSize="12" fontWeight="700">STEP 03 · CHOOSE &amp; CONFIRM</text>
            <text x="538" y="92" fill="#1C1B1A" fontSize="16" fontWeight="700">Pick 1 of 4 + Say Yes</text>
            <text x="538" y="114" fill="#4E4B45" fontSize="13">“Option 2” / “Dusra” / Tap</text>
            <text x="538" y="132" fill="#4E4B45" fontSize="12.5">Explicit spoken Yes/No gate</text>

            {/* Node 7 */}
            <rect x="1115" y="42" width="265" height="102" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="1133" y="68" fill="#D90000" fontSize="12" fontWeight="700">STEP 07 · LISTEN &amp; ASK</text>
            <text x="1133" y="92" fill="#1C1B1A" fontSize="16" fontWeight="700">Hear Report Aloud</text>
            <text x="1133" y="114" fill="#4E4B45" fontSize="13">Visual normal range bars</text>
            <text x="1133" y="132" fill="#4E4B45" fontSize="12.5">Save question for doctor</text>

            {/* Node 9 */}
            <rect x="1445" y="42" width="245" height="102" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="1463" y="68" fill="#D90000" fontSize="12" fontWeight="700">STEP 09 · CONTINUITY</text>
            <text x="1463" y="92" fill="#1C1B1A" fontSize="16" fontWeight="700">Follow-Up &amp; Family</text>
            <text x="1463" y="114" fill="#4E4B45" fontSize="13">Spoken post-visit recap</text>
            <text x="1463" y="132" fill="#4E4B45" fontSize="12.5">Consent-based caregiver view</text>

            {/* ROW 2: CAREBRIDGE NODES */}
            {/* Node 2 */}
            <rect x="275" y="230" width="245" height="106" rx="12" fill="#FFFFFF" stroke="#1C1B1A" strokeWidth="2" />
            <text x="293" y="256" fill="#4A5A2A" fontSize="12" fontWeight="700">STEP 02 · TRIAGE &amp; MATCH</text>
            <text x="293" y="280" fill="#1C1B1A" fontSize="16" fontWeight="700">Red-Flag &amp; 4 Options</text>
            <text x="293" y="302" fill="#4E4B45" fontSize="13">Checks urgent symptoms first;</text>
            <text x="293" y="320" fill="#4E4B45" fontSize="12.5">ranks Earliest / Fit / Cost / Same</text>

            {/* Node 4 */}
            <rect x="650" y="230" width="245" height="106" rx="12" fill="#FFFFFF" stroke="#1C1B1A" strokeWidth="2" />
            <text x="668" y="256" fill="#4A5A2A" fontSize="12" fontWeight="700">STEP 04 · BRIEF GENERATION</text>
            <text x="668" y="280" fill="#1C1B1A" fontSize="16" fontWeight="700">Encrypt &amp; Sync Brief</text>
            <text x="668" y="302" fill="#4E4B45" fontSize="13">Locks slot; builds structured</text>
            <text x="668" y="320" fill="#4E4B45" fontSize="12.5">one-page brief for clinician</text>

            {/* Node 6 */}
            <rect x="985" y="230" width="245" height="106" rx="12" fill="#FFFFFF" stroke="#1C1B1A" strokeWidth="2" />
            <text x="1003" y="256" fill="#4A5A2A" fontSize="12" fontWeight="700">STEP 06 · REPORT ENGINE</text>
            <text x="1003" y="280" fill="#1C1B1A" fontSize="16" fontWeight="700">Parse &amp; Explain PDF</text>
            <text x="1003" y="302" fill="#4E4B45" fontSize="13">Maps values vs normal ranges;</text>
            <text x="1003" y="320" fill="#4E4B45" fontSize="12.5">generates plain-speech audio</text>

            {/* Node 8 */}
            <rect x="1315" y="230" width="265" height="106" rx="12" fill="#FFFFFF" stroke="#B8832E" strokeWidth="2" />
            <text x="1333" y="256" fill="#B8832E" fontSize="12" fontWeight="700">STEP 08 · ESCALATION LADDER</text>
            <text x="1333" y="280" fill="#1C1B1A" fontSize="16" fontWeight="700">4-Step Gentle Follow-Up</text>
            <text x="1333" y="302" fill="#4E4B45" fontSize="13">Tracks lab &amp; review milestones;</text>
            <text x="1333" y="320" fill="#4E4B45" fontSize="12.5">alerts caregiver/clinic if overdue</text>

            {/* ROW 3: DOCTOR & LAB NODES */}
            {/* Node 5 */}
            <rect x="650" y="422" width="295" height="102" rx="12" fill="#FFFFFF" stroke="#D90000" strokeWidth="2" />
            <text x="668" y="448" fill="#D90000" fontSize="12" fontWeight="700">STEP 05 · ZERO-CHAT CONSULT</text>
            <text x="668" y="472" fill="#1C1B1A" fontSize="16" fontWeight="700">Doctor Reviews Brief &amp; Orders Lab</text>
            <text x="668" y="494" fill="#4E4B45" fontSize="13">Reads 1-page summary + meds;</text>
            <text x="668" y="512" fill="#4E4B45" fontSize="12.5">orders CBC/tests with prep notes</text>

            {/* Lab Upload */}
            <rect x="1025" y="422" width="275" height="102" rx="12" fill="#FFFFFF" stroke="#D90000" strokeWidth="2" />
            <text x="1043" y="448" fill="#D90000" fontSize="12" fontWeight="700">DIAGNOSTIC LAB / UPLOAD</text>
            <text x="1043" y="472" fill="#1C1B1A" fontSize="16" fontWeight="700">Sample &amp; Lab Report Ready</text>
            <text x="1043" y="494" fill="#4E4B45" fontSize="13">Home collection or walk-in lab;</text>
            <text x="1043" y="512" fill="#4E4B45" fontSize="12.5">critical values flagged to doctor</text>

            {/* Doctor Drop-off / Sign-off */}
            <rect x="1375" y="422" width="315" height="102" rx="12" fill="#FFFFFF" stroke="#D90000" strokeWidth="2" />
            <text x="1393" y="448" fill="#D90000" fontSize="12" fontWeight="700">CLINICAL SIGN-OFF</text>
            <text x="1393" y="472" fill="#1C1B1A" fontSize="16" fontWeight="700">Visit Recap &amp; Drop-Off Queue</text>
            <text x="1393" y="494" fill="#4E4B45" fontSize="13">Doctor adds plain advice for audio;</text>
            <text x="1393" y="512" fill="#4E4B45" fontSize="12.5">sees overdue follow-ups in 1 view</text>

            {/* ARROWS CONNECTING THE FLOW */}
            {/* 1 -> 2 */}
            <path d="M 312 144 L 312 186 L 385 186 L 385 224" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 2 -> 3 */}
            <path d="M 465 230 L 465 186 L 635 186 L 635 150" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 3 -> 4 */}
            <path d="M 710 144 L 710 186 L 765 186 L 765 224" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 4 -> 5 */}
            <path d="M 772 336 L 772 416" fill="none" stroke="#D90000" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
            {/* 5 -> Lab */}
            <path d="M 945 473 L 1019 473" fill="none" stroke="#D90000" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
            {/* Lab -> 6 */}
            <path d="M 1110 422 L 1110 342" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 6 -> 7 */}
            <path d="M 1165 230 L 1165 186 L 1245 186 L 1245 150" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 7 -> 8 */}
            <path d="M 1315 144 L 1315 186 L 1410 186 L 1410 224" fill="none" stroke="#B8832E" strokeWidth="2.5" markerEnd="url(#arrowGold)" />
            {/* 8 -> 9 */}
            <path d="M 1510 230 L 1510 186 L 1565 186 L 1565 150" fill="none" stroke="#4A5A2A" strokeWidth="2.5" markerEnd="url(#arrowOlive)" />
            {/* 8 -> Clinic Sign-off */}
            <path d="M 1510 336 L 1510 416" fill="none" stroke="#D90000" strokeWidth="2.5" markerEnd="url(#arrowRed)" />
          </svg>
        </div>

        {/* Bottom Repeating Voice Loop & Use-Case Roles Summary */}
        <div className="grid grid-cols-3 gap-5">
          <div className="b2036-card p-4">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#4A5A2A] mb-1">
              Repeating Voice Micro-Loop
            </p>
            <p className="text-[16px] text-[#1C1B1A] m-0 leading-snug">
              <strong>Speak (Wispr Flow)</strong> → <strong>Confirm (Yes / No)</strong> → <strong>Update Journey Card</strong> → <strong>Hear Spoken Summary</strong>.
            </p>
          </div>
          <div className="b2036-card p-4">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#D90000] mb-1">
              Emergency &amp; Human Escape Hatch
            </p>
            <p className="text-[16px] text-[#1C1B1A] m-0 leading-snug">
              Chest pain, breathing distress, or critical lab values (e.g., high potassium) trigger immediate clinician escalation; <strong>Talk to a human</strong> stays visible on every screen.
            </p>
          </div>
          <div className="b2036-card p-4">
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#B8832E] mb-1">
              Primary Use-Case Actors
            </p>
            <p className="text-[16px] text-[#1C1B1A] m-0 leading-snug">
              <strong>Patients</strong> (voice-first care), <strong>Family Caregivers</strong> (consent-gated view), and <strong>Clinic Doctors</strong> (structured pre-visit desk).
            </p>
          </div>
        </div>
      </div>
    </TemplateSlide>
  );
}
