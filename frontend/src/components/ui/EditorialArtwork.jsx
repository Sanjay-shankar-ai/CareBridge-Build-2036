import React from 'react';

// Hand-drawn organic SVG line illustrations matching the CareBridge landing page aesthetic.
// Warm olive (#4A5A2A), sage (#8B9B6E), and stone (#C9BFA9) strokes — zero emoji icons.

export function OliveBrandMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="12" fill="#4A5A2A" />
      <path
        d="M11 21.5c2.2-6 6-9 9-9s6.8 3 9 9"
        stroke="#F6F1E4"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M14.5 26c1.8-2.6 3.6-4 5.5-4s3.7 1.4 5.5 4"
        stroke="#C7D4B1"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="17.5" r="2.2" fill="#F6F1E4" />
    </svg>
  );
}

export function HandDrawnSprig({ className = 'h-12 w-24' }) {
  return (
    <svg viewBox="0 0 120 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 34c26-14 58-18 102-12"
        stroke="#4A5A2A"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M36 25c-4-9 2-15 11-16-2 9-5 14-11 16Z"
        stroke="#4A5A2A"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        fill="#E2E7D5"
      />
      <path
        d="M66 20c3-9 11-12 18-10-4 8-10 12-18 10Z"
        stroke="#4A5A2A"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        fill="#E2E7D5"
      />
      <path
        d="M52 24c4 7 11 10 18 8-5-7-11-9-18-8Z"
        stroke="#8B9B6E"
        strokeWidth="1.4"
        fill="#EFE8D6"
      />
    </svg>
  );
}

export function VoiceWaveSketch({ className = 'h-10 w-16' }) {
  return (
    <svg viewBox="0 0 72 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 22c4-12 8 12 12 0s8-16 12 0 8 16 12 0 8-10 12 0 6 6 8 0"
        stroke="#4A5A2A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="36" cy="22" r="18" stroke="#C9BFA9" strokeWidth="1.2" strokeDasharray="3 4" />
    </svg>
  );
}

export function StethoscopeSketch({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 12v11c0 7 5 12 12 12s12-5 12-12V12"
        stroke="#4A5A2A"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M13 12h6M37 12h6" stroke="#4A5A2A" strokeWidth="1.7" strokeLinecap="round" />
      <path
        d="M28 35v5c0 4 3 7 7 7s7-3 7-7v-4"
        stroke="#4A5A2A"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="42" cy="32" r="4" stroke="#B85D3B" strokeWidth="1.7" fill="#F6E4DC" />
    </svg>
  );
}

export function LabVialSketch({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path
        d="M22 10h12M25 10v12l-9 18a4 4 0 0 0 3.6 5.8h16.8A4 4 0 0 0 40 40l-9-18V10"
        stroke="#4A5A2A"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 36h18" stroke="#8B9B6E" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="26" cy="40" r="1.8" fill="#4A5A2A" />
      <circle cx="32" cy="39" r="1.4" fill="#B85D3B" />
    </svg>
  );
}

export function ReportFolderSketch({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <rect
        x="12"
        y="10"
        width="32"
        height="38"
        rx="5"
        stroke="#4A5A2A"
        strokeWidth="1.7"
        fill="#FBF8F0"
      />
      <path
        d="M19 21h18M19 28h12M19 35h15"
        stroke="#8B9B6E"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="35" cy="28" r="2.5" fill="#B85D3B" />
    </svg>
  );
}
