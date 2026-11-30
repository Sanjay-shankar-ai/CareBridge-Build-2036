import React from 'react';
import { TemplateSlide } from '../components/TemplateSlide.jsx';

export default function Slide07Architecture() {
  return (
    <TemplateSlide
      slideNumber={7}
      sectionLabel="Slide 07 · System Architecture"
      title="Architecture diagram of the proposed solution"
      subtitle="Modular, swappable adapter design separating patient UX, clinical safety orchestration, AI services, and encrypted storage."
      badge="Privacy & Swappability First"
    >
      <div className="flex flex-col gap-4 h-full justify-between">
        {/* Crisp Full-Width Layered System Architecture SVG */}
        <div className="b2036-card-white p-4 flex-1 flex items-center justify-center">
          <svg
            viewBox="0 0 1720 585"
            className="w-full h-full max-h-[575px]"
            role="img"
            aria-label="CareBridge layered technical architecture diagram"
          >
            <defs>
              <marker id="archArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4E4B45" />
              </marker>
              <marker id="archArrowOlive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4A5A2A" />
              </marker>
              <marker id="archArrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D90000" />
              </marker>
            </defs>

            {/* COLUMN 1: CLIENT LAYER */}
            <rect x="10" y="14" width="335" height="555" rx="16" fill="#F8F5EE" stroke="#DDD6C5" strokeWidth="1.5" />
            <rect x="24" y="28" width="307" height="36" rx="8" fill="#4A5A2A" />
            <text x="177" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700">1. CLIENT SURFACES (VERCEL CDN)</text>

            <rect x="28" y="82" width="299" height="128" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="1.8" />
            <text x="44" y="108" fill="#4A5A2A" fontSize="12" fontWeight="700">PATIENT VOICE APP · /patient</text>
            <text x="44" y="130" fill="#1C1B1A" fontSize="16" fontWeight="700">React 18 + Tailwind v4</text>
            <text x="44" y="152" fill="#4E4B45" fontSize="13">• Wispr Flow dictation composer</text>
            <text x="44" y="172" fill="#4E4B45" fontSize="13">• 4-option cards &amp; Yes/No voice gate</text>
            <text x="44" y="192" fill="#4E4B45" fontSize="13">• Report range bars + Web Speech TTS</text>

            <rect x="28" y="228" width="299" height="122" rx="12" fill="#FFFFFF" stroke="#D90000" strokeWidth="1.8" />
            <text x="44" y="254" fill="#D90000" fontSize="12" fontWeight="700">CLINIC DESK · /doctor</text>
            <text x="44" y="276" fill="#1C1B1A" fontSize="16" fontWeight="700">Zero-Chat Clinician Portal</text>
            <text x="44" y="298" fill="#4E4B45" fontSize="13">• One-page pre-visit patient briefs</text>
            <text x="44" y="318" fill="#4E4B45" fontSize="13">• Critical lab alerts &amp; 1-click lab order</text>
            <text x="44" y="338" fill="#4E4B45" fontSize="13">• Follow-up drop-off visibility</text>

            <rect x="28" y="368" width="299" height="102" rx="12" fill="#FFFFFF" stroke="#B8832E" strokeWidth="1.8" />
            <text x="44" y="394" fill="#B8832E" fontSize="12" fontWeight="700">FAMILY PORTAL · /consent</text>
            <text x="44" y="416" fill="#1C1B1A" fontSize="16" fontWeight="700">Caregiver Consent View</text>
            <text x="44" y="438" fill="#4E4B45" fontSize="13">• Patient-controlled grant / revoke</text>
            <text x="44" y="458" fill="#4E4B45" fontSize="13">• Shared slot &amp; reminder status</text>

            <rect x="28" y="486" width="299" height="66" rx="10" fill="#E9F0DE" stroke="#B7C99C" />
            <text x="44" y="512" fill="#3B4B1F" fontSize="13" fontWeight="700">Offline Demo Fallback Layer</text>
            <text x="44" y="534" fill="#3B4B1F" fontSize="12.5">mockApi.js enables instant zero-latency demo</text>

            {/* COLUMN 2: API & ORCHESTRATION CORE */}
            <rect x="405" y="14" width="490" height="555" rx="16" fill="#F0F3EA" stroke="#C8D3B5" strokeWidth="1.5" />
            <rect x="419" y="28" width="462" height="36" rx="8" fill="#1C1B1A" />
            <text x="650" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700">2. FASTAPI ORCHESTRATION &amp; SAFETY CORE</text>

            {/* Auth & Security Strip */}
            <rect x="423" y="80" width="454" height="72" rx="10" fill="#FFFFFF" stroke="#D90000" strokeWidth="1.6" />
            <text x="437" y="103" fill="#D90000" fontSize="11.5" fontWeight="700">AUTH, CONSENT &amp; ENCRYPTION BOUNDARY (security.py)</text>
            <text x="437" y="125" fill="#1C1B1A" fontSize="13.5" fontWeight="600">JWT Role Guards · Fernet AES Field &amp; PDF Encryption</text>
            <text x="437" y="143" fill="#4E4B45" fontSize="12">Audit logs on consent changes · Short-lived voice tokens (wispr.py)</text>

            {/* 4 Core Domain Routers */}
            <rect x="423" y="168" width="218" height="122" rx="10" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="1.5" />
            <text x="437" y="192" fill="#4A5A2A" fontSize="11.5" fontWeight="700">CONVERSATION ENGINE</text>
            <text x="437" y="213" fill="#1C1B1A" fontSize="14" fontWeight="700">/api/chat &amp; State Machine</text>
            <text x="437" y="235" fill="#4E4B45" fontSize="12.5">• Multilingual intent parsing</text>
            <text x="437" y="254" fill="#4E4B45" fontSize="12.5">• Red-flag urgent detection</text>
            <text x="437" y="273" fill="#4E4B45" fontSize="12.5">• Strict Yes/No confirm lock</text>

            <rect x="659" y="168" width="218" height="122" rx="10" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="1.5" />
            <text x="673" y="192" fill="#4A5A2A" fontSize="11.5" fontWeight="700">MATCH &amp; BRIEF SERVICE</text>
            <text x="673" y="213" fill="#1C1B1A" fontSize="13.2" fontWeight="700">/api/appointments &amp; /doctor</text>
            <text x="673" y="235" fill="#4E4B45" fontSize="12.5">• 4-option slot ranker</text>
            <text x="673" y="254" fill="#4E4B45" fontSize="12.5">• 1-page pre-visit brief builder</text>
            <text x="673" y="273" fill="#4E4B45" fontSize="12.5">• Lab order &amp; prep notes</text>

            <rect x="423" y="306" width="218" height="122" rx="10" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="1.5" />
            <text x="437" y="330" fill="#4A5A2A" fontSize="11.5" fontWeight="700">REPORT EXPLAINER</text>
            <text x="437" y="351" fill="#1C1B1A" fontSize="14" fontWeight="700">/api/reports &amp; /tts</text>
            <text x="437" y="373" fill="#4E4B45" fontSize="12.5">• Biomarker range comparator</text>
            <text x="437" y="392" fill="#4E4B45" fontSize="12.5">• Non-diagnostic plain script</text>
            <text x="437" y="411" fill="#4E4B45" fontSize="12.5">• Critical value clinic flag</text>

            <rect x="659" y="306" width="218" height="122" rx="10" fill="#FFFFFF" stroke="#B8832E" strokeWidth="1.5" />
            <text x="673" y="330" fill="#B8832E" fontSize="11.5" fontWeight="700">FOLLOW-UP SCHEDULER</text>
            <text x="673" y="351" fill="#1C1B1A" fontSize="14" fontWeight="700">notifications.py Ladder</text>
            <text x="673" y="373" fill="#4E4B45" fontSize="12.5">• 4-step escalation workflow</text>
            <text x="673" y="392" fill="#4E4B45" fontSize="12.5">• Drop-off queue detection</text>
            <text x="673" y="411" fill="#4E4B45" fontSize="12.5">• Caregiver opt-in alerts</text>

            {/* Encrypted Data Layer inside bottom of Col 2 */}
            <rect x="423" y="446" width="454" height="106" rx="12" fill="#1C1B1A" />
            <text x="439" y="472" fill="#F2C879" fontSize="12" fontWeight="700">3. ENCRYPTED DATA &amp; STORAGE LAYER (SQLAlchemy ORM)</text>
            <text x="439" y="497" fill="#FFFFFF" fontSize="14.5" fontWeight="700">SQLite (Prototype) → Managed PostgreSQL (Pilot)</text>
            <text x="439" y="519" fill="#D5D0C6" fontSize="12">Encrypted notes, lab PDFs, biomarker trends, consents &amp; audit trail</text>
            <text x="439" y="538" fill="#B6C698" fontSize="12">Designed for DPDP Act 2023 consent minimization &amp; India residency</text>

            {/* COLUMN 3: SWAPPABLE EXTERNAL ADAPTERS */}
            <rect x="955" y="14" width="755" height="555" rx="16" fill="#FDF8F5" stroke="#E5D5CA" strokeWidth="1.5" />
            <rect x="969" y="28" width="727" height="36" rx="8" fill="#D90000" />
            <text x="1332" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700">4. SWAPPABLE AI, VOICE &amp; HEALTHCARE ADAPTER LAYER</text>

            {/* Built Integrations (Left sub-col) */}
            <text x="977" y="88" fill="#3B4B1F" fontSize="13" fontWeight="700">ACTIVE IN PROTOTYPE (SOLID BORDER)</text>

            <rect x="975" y="100" width="348" height="128" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="991" y="125" fill="#4A5A2A" fontSize="12" fontWeight="700">SPEECH-TO-TEXT ADAPTER</text>
            <text x="991" y="148" fill="#1C1B1A" fontSize="17" fontWeight="700">Wispr Flow Voice Dictation</text>
            <text x="991" y="170" fill="#4E4B45" fontSize="13.5">Natural multilingual speech recognition</text>
            <text x="991" y="190" fill="#4E4B45" fontSize="13.5">across Tamil, Hindi, Telugu &amp; English</text>
            <text x="991" y="210" fill="#3B4B1F" fontSize="12.5" fontWeight="600">Scoped server token via /api/wispr/token</text>

            <rect x="975" y="244" width="348" height="132" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="991" y="269" fill="#4A5A2A" fontSize="12" fontWeight="700">REASONING &amp; LANGUAGE ADAPTER</text>
            <text x="991" y="292" fill="#1C1B1A" fontSize="17" fontWeight="700">Google Gemini (google-genai)</text>
            <text x="991" y="314" fill="#4E4B45" fontSize="13.5">Structured symptom extraction, brief</text>
            <text x="991" y="334" fill="#4E4B45" fontSize="13.5">generation &amp; plain-speech report scripts</text>
            <text x="991" y="356" fill="#3B4B1F" fontSize="12.5" fontWeight="600">Strict non-diagnostic system guardrails</text>

            <rect x="975" y="392" width="348" height="158" rx="12" fill="#FFFFFF" stroke="#4A5A2A" strokeWidth="2" />
            <text x="991" y="417" fill="#4A5A2A" fontSize="12" fontWeight="700">TEXT-TO-SPEECH ADAPTER</text>
            <text x="991" y="440" fill="#1C1B1A" fontSize="17" fontWeight="700">Cloud TTS + Browser Web Speech</text>
            <text x="991" y="462" fill="#4E4B45" fontSize="13.5">Spoken read-aloud for every reply, doctor</text>
            <text x="991" y="482" fill="#4E4B45" fontSize="13.5">option, and lab report explanation</text>
            <text x="991" y="506" fill="#3B4B1F" fontSize="12.5" fontWeight="600">Graceful zero-cost browser TTS fallback</text>
            <text x="991" y="528" fill="#4E4B45" fontSize="12.5">keeps latency &amp; per-patient cost minimal</text>

            {/* Pilot Integrations (Right sub-col) */}
            <text x="1348" y="88" fill="#8E6218" fontSize="13" fontWeight="700">PILOT &amp; SCALE ADAPTERS (DASHED)</text>

            <rect x="1345" y="100" width="348" height="128" rx="12" fill="#FFFDF8" stroke="#B8832E" strokeWidth="2" strokeDasharray="7 5" />
            <text x="1361" y="125" fill="#B8832E" fontSize="12" fontWeight="700">MESSAGING &amp; VOICE CALLS</text>
            <text x="1361" y="148" fill="#1C1B1A" fontSize="17" fontWeight="700">Twilio WhatsApp &amp; Voice IVR</text>
            <text x="1361" y="170" fill="#4E4B45" fontSize="13.5">Adapter code ready in notifications.py</text>
            <text x="1361" y="190" fill="#4E4B45" fontSize="13.5">for scheduled check-ins &amp; caregiver nudges</text>
            <text x="1361" y="210" fill="#8E6218" fontSize="12.5" fontWeight="600">Activates in 6-week Bengaluru pilot</text>

            <rect x="1345" y="244" width="348" height="132" rx="12" fill="#FFFDF8" stroke="#B8832E" strokeWidth="2" strokeDasharray="7 5" />
            <text x="1361" y="269" fill="#B8832E" fontSize="12" fontWeight="700">CLINIC &amp; DIAGNOSTIC PARTNERS</text>
            <text x="1361" y="292" fill="#1C1B1A" fontSize="17" fontWeight="700">Clinic HMS &amp; NABL Lab APIs</text>
            <text x="1361" y="314" fill="#4E4B45" fontSize="13.5">Live doctor slot sync, home-collection</text>
            <text x="1361" y="334" fill="#4E4B45" fontSize="13.5">lab booking &amp; automated PDF delivery</text>
            <text x="1361" y="356" fill="#8E6218" fontSize="12.5" fontWeight="600">Simulated with seeded catalog in MVP</text>

            <rect x="1345" y="392" width="348" height="158" rx="12" fill="#FFFDF8" stroke="#D90000" strokeWidth="2" strokeDasharray="7 5" />
            <text x="1361" y="417" fill="#D90000" fontSize="12" fontWeight="700">2036 INTEROPERABILITY ROADMAP</text>
            <text x="1361" y="440" fill="#1C1B1A" fontSize="17" fontWeight="700">ABDM / ABHA Health Records</text>
            <text x="1361" y="462" fill="#4E4B45" fontSize="13.5">Consent-driven longitudinal patient records</text>
            <text x="1361" y="482" fill="#4E4B45" fontSize="13.5">via India&apos;s Ayushman Bharat Digital Mission</text>
            <text x="1361" y="506" fill="#B50000" fontSize="12.5" fontWeight="600">Planned post-pilot for clinic portability</text>
            <text x="1361" y="528" fill="#4E4B45" fontSize="12.5">Swappable behind clean service interfaces</text>

            {/* CONNECTING ARROWS BETWEEN COLUMNS */}
            <path d="M 345 160 L 398 160" fill="none" stroke="#4A5A2A" strokeWidth="3" markerEnd="url(#archArrowOlive)" />
            <path d="M 345 290 L 398 290" fill="none" stroke="#D90000" strokeWidth="3" markerEnd="url(#archArrowRed)" />
            <path d="M 345 420 L 398 420" fill="none" stroke="#4E4B45" strokeWidth="2.5" markerEnd="url(#archArrow)" />

            <path d="M 895 164 L 966 164" fill="none" stroke="#4A5A2A" strokeWidth="3" markerEnd="url(#archArrowOlive)" />
            <path d="M 895 310 L 966 310" fill="none" stroke="#4A5A2A" strokeWidth="3" markerEnd="url(#archArrowOlive)" />
            <path d="M 895 460 L 966 460" fill="none" stroke="#4A5A2A" strokeWidth="3" markerEnd="url(#archArrowOlive)" />
          </svg>
        </div>

        {/* Bottom Architectural Principle Bar */}
        <div className="b2036-card px-6 py-3.5 flex items-center justify-between text-[16px] text-[#2B2A26]">
          <span>
            <strong className="text-[#4A5A2A]">Zero Vendor Lock-In:</strong> Every voice, LLM, TTS, messaging, and clinic partner lives behind a swappable backend service module.
          </span>
          <span className="font-semibold text-[#D90000]">
            HTTPS · JWT Auth · Fernet Encryption · Non-Diagnostic Guardrails
          </span>
        </div>
      </div>
    </TemplateSlide>
  );
}
