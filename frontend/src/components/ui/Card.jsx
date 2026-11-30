import React from 'react';

const TONES = {
  sand: 'bg-[#EFE8D6] border-[#D8CEB8]',
  cream: 'bg-[#FBF8F0] border-[#E0D6C0]',
  sage: 'bg-[#E8EFE0] border-[#C5D3AE]',
  terracotta: 'bg-[#F6E4DC] border-[#D89B87]',
  locked: 'bg-[#EFE8D6]/55 border-dashed border-[#D2C8B2]',
};

export default function Card({
  tone = 'sand',
  highlighted = false,
  className = '',
  children,
  ...props
}) {
  return (
    <div
      className={`rounded-[24px] border transition-all duration-300 ${TONES[tone] || TONES.sand} ${
        highlighted
          ? 'ring-2 ring-[#4A5A2A] ring-offset-2 ring-offset-[#F6F1E4] shadow-[0_14px_34px_-16px_rgba(74,90,42,0.38)]'
          : 'shadow-[0_1px_0_rgba(36,36,30,0.03)]'
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
