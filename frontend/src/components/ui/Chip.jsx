import React from 'react';

// Editorial status tones: olive = normal, ochre/sand = slightly off, muted terracotta = needs attention / critical.
// Zero harsh red/green traffic-light colors.
const CHIP_TONES = {
  normal: {
    cls: 'bg-[#E4EBD7] text-[#3B4B20] border-[#C2D1A9]',
    dot: '#4A5A2A',
  },
  all_normal: {
    cls: 'bg-[#E4EBD7] text-[#3B4B20] border-[#C2D1A9]',
    dot: '#4A5A2A',
  },
  confirmed: {
    cls: 'bg-[#E4EBD7] text-[#3B4B20] border-[#C2D1A9]',
    dot: '#4A5A2A',
  },
  done: {
    cls: 'bg-[#E4EBD7] text-[#3B4B20] border-[#C2D1A9]',
    dot: '#4A5A2A',
  },
  slightly_off: {
    cls: 'bg-[#F3E7CC] text-[#7A5718] border-[#DFC793]',
    dot: '#9E7324',
  },
  choosing: {
    cls: 'bg-[#F3E7CC] text-[#7A5718] border-[#DFC793]',
    dot: '#9E7324',
  },
  booked: {
    cls: 'bg-[#F3E7CC] text-[#7A5718] border-[#DFC793]',
    dot: '#9E7324',
  },
  attention: {
    cls: 'bg-[#F6E4DC] text-[#9A4426] border-[#E0B3A0]',
    dot: '#B85D3B',
  },
  needs_attention: {
    cls: 'bg-[#F6E4DC] text-[#9A4426] border-[#E0B3A0]',
    dot: '#B85D3B',
  },
  critical: {
    cls: 'bg-[#F5D9CF] text-[#842B1A] border-[#D5937F]',
    dot: '#9E3B28',
  },
  neutral: {
    cls: 'bg-[#EFE8D6] text-[#56554A] border-[#D8CEB8]',
    dot: '#7A776A',
  },
};

export default function Chip({
  tone = 'neutral',
  label,
  showDot = true,
  size = 'sm',
  className = '',
  children,
}) {
  const style = CHIP_TONES[tone] || CHIP_TONES.neutral;
  const pad = size === 'md' ? 'px-3.5 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${pad} ${style.cls} ${className}`}
    >
      {showDot && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: style.dot }}
          aria-hidden="true"
        />
      )}
      {label || children}
    </span>
  );
}
