import React from 'react';

export function CareBridgeMark({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" stroke="#4A5A2A" strokeWidth="1.5" fill="#EFE8D6" />
      <path
        d="M9.5 23.5C12.5 16.5 16.2 13 20 13C23.8 13 27.5 16.5 30.5 23.5"
        stroke="#4A5A2A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M14.5 25.5C16.2 21.8 18 20 20 20C22 20 23.8 21.8 25.5 25.5"
        stroke="#8B9B6E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="20" cy="26.5" r="2.2" fill="#B85D3B" />
    </svg>
  );
}

export function BotanicalSprig({ className = 'w-20 h-8' }) {
  return (
    <svg viewBox="0 0 120 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 22C34 19 72 15 112 18"
        stroke="#8B9B6E"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M36 18C32 10 42 5 49 12C45 17 40 18 36 18Z"
        fill="#DCE2CE"
        stroke="#4A5A2A"
        strokeWidth="1.2"
      />
      <path
        d="M66 16C70 8 81 7 84 15C77 18 71 17 66 16Z"
        fill="#DCE2CE"
        stroke="#4A5A2A"
        strokeWidth="1.2"
      />
      <path
        d="M52 19C55 27 65 29 69 21C62 18 57 18 52 19Z"
        fill="#EFE8D6"
        stroke="#4A5A2A"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function JourneyStepIllustration({ step }) {
  const stroke = '#4A5A2A';
  const sage = '#8B9B6E';
  const clay = '#B85D3B';
  const fillSoft = '#E2E7D5';
  const fillCream = '#EFE8D6';

  switch (step) {
    case 1:
      // Speak the problem: organic mic & flowing regional sound waves
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="47" y="18" width="22" height="36" rx="11" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <path d="M38 44C38 56 47 64 58 64C69 64 78 56 78 44" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M58 64V76M47 76H69" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M26 30C21 37 21 47 26 54" stroke={sage} strokeWidth="2" strokeLinecap="round" />
          <path d="M17 24C10 35 10 50 17 60" stroke={sage} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 4" />
          <path d="M90 30C95 37 95 47 90 54" stroke={clay} strokeWidth="2" strokeLinecap="round" />
          <path d="M99 24C106 35 106 50 99 60" stroke={sage} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 2:
      // Find the doctor: stethoscope loop + location pin
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <path d="M32 20V40C32 52 41 60 52 60C63 60 72 52 72 40V20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M26 20H37M67 20H78" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M52 60V69C52 75 58 78 66 78C76 78 84 72 84 62V54" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="84" cy="48" r="8" fill={fillSoft} stroke={stroke} strokeWidth="2" />
          <circle cx="84" cy="48" r="3" fill={clay} />
          <path d="M20 72C32 69 40 73 46 72" stroke={sage} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 3:
      // Pre-visit brief: neat clinic page with structured summary blocks
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="28" y="14" width="62" height="68" rx="6" fill={fillCream} stroke={stroke} strokeWidth="2" />
          <path d="M44 14V10C44 8 46 7 49 7H69C72 7 74 8 74 10V14" stroke={stroke} strokeWidth="2" />
          <rect x="38" y="26" width="18" height="7" rx="3.5" fill={fillSoft} stroke={stroke} strokeWidth="1.4" />
          <path d="M38 43H78M38 52H72M38 61H64" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="77" cy="29.5" r="4" fill={clay} />
          <path d="M38 71H54" stroke={sage} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 4:
      // Doctor orders tests: glass vial & plain-language speech bubble
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <path d="M35 20H53M39 20V60C39 66 49 66 49 60V20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M39 45H49V59C49 63 39 63 39 59V45Z" fill={fillSoft} />
          <rect x="61" y="24" width="40" height="28" rx="8" fill={fillCream} stroke={stroke} strokeWidth="2" />
          <path d="M68 52L63 60L75 52" fill={fillCream} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M70 34H92M70 42H85" stroke={sage} strokeWidth="2" strokeLinecap="round" />
          <circle cx="44" cy="52" r="2.2" fill={clay} />
        </svg>
      );
    case 5:
      // Lab step: clinic doorway arch & morning fasting clock
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <path d="M24 76V38C24 23 36 14 52 14C68 14 80 23 80 38V76" fill={fillCream} stroke={stroke} strokeWidth="2" />
          <path d="M16 76H88" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M44 76V52C44 47 47 44 52 44C57 44 60 47 60 52V76" fill={fillSoft} stroke={stroke} strokeWidth="1.8" />
          <circle cx="88" cy="36" r="15" fill="#F6F1E4" stroke={stroke} strokeWidth="2" />
          <path d="M88 28V36L94 39" stroke={clay} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 6:
      // Report explained: numeric range bar + audio waves
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="20" y="18" width="54" height="60" rx="6" fill={fillCream} stroke={stroke} strokeWidth="2" />
          <path d="M30 33H64" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="30" y="42" width="34" height="8" rx="4" fill={fillSoft} stroke={sage} strokeWidth="1.4" />
          <circle cx="41" cy="46" r="4" fill={clay} />
          <path d="M30 61H58M30 68H50" stroke={sage} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M84 34C91 40 91 52 84 58" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M93 26C104 37 104 55 93 66" stroke={sage} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 7:
      // Four appointment options: four neat cards with #2 circled in terracotta
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="18" y="16" width="36" height="25" rx="5" fill={fillCream} stroke={sage} strokeWidth="1.7" />
          <rect x="64" y="16" width="38" height="25" rx="5" fill={fillSoft} stroke={stroke} strokeWidth="2.2" />
          <rect x="18" y="50" width="36" height="25" rx="5" fill={fillCream} stroke={sage} strokeWidth="1.7" />
          <rect x="64" y="50" width="38" height="25" rx="5" fill={fillCream} stroke={sage} strokeWidth="1.7" />
          <path d="M74 29L80 34L92 23" stroke={clay} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25 28H46M25 62H46M72 62H93" stroke={sage} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 8:
      // Follow-up loop: gentle circular reminder arc & family heart/care dots
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <path d="M36 46C36 31 48 20 63 20C76 20 87 29 89 41" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M84 36L89 43L95 36" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 52C82 65 71 74 58 74C46 74 36 66 33 55" stroke={sage} strokeWidth="2" strokeLinecap="round" />
          <path d="M27 60L33 53L39 59" stroke={sage} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="60" cy="47" r="12" fill={fillSoft} stroke={stroke} strokeWidth="1.8" />
          <circle cx="60" cy="47" r="4" fill={clay} />
        </svg>
      );
    case 9:
    default:
      // Post-visit recap: timeline journal with playback wave
      return (
        <svg viewBox="0 0 120 92" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="22" y="20" width="76" height="52" rx="8" fill={fillCream} stroke={stroke} strokeWidth="2" />
          <path d="M35 46V46M43 38V54M51 32V60M59 40V52M67 35V57M75 42V50M83 45V47" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="35" cy="46" r="2.2" fill={clay} />
          <path d="M40 78H80" stroke={sage} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}
