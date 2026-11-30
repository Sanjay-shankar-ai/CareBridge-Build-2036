import React from 'react';

const VARIANTS = {
  primary:
    'bg-[#4A5A2A] text-[#F6F1E4] border border-transparent hover:bg-[#37451D] active:scale-[0.99]',
  secondary:
    'bg-[#EFE8D6] text-[#24241E] border border-[#D8CEB8] hover:border-[#4A5A2A] hover:bg-[#E7DEC8]',
  outline:
    'bg-transparent text-[#24241E] border border-[#C9BFA9] hover:border-[#4A5A2A] hover:bg-[#EFE8D6]/60',
  danger:
    'bg-[#9E3B28] text-[#F6F1E4] border border-transparent hover:bg-[#822E1E]',
  dangerOutline:
    'bg-[#FBF8F0] text-[#9E3B28] border border-[#C98572] hover:bg-[#F5E5DC]',
  ghost:
    'bg-transparent text-[#56554A] border border-transparent hover:text-[#24241E] hover:bg-[#EFE8D6]/70',
};

const SIZES = {
  sm: 'min-h-[38px] px-3.5 text-xs gap-1.5',
  md: 'min-h-[44px] px-5 text-sm gap-2',
  lg: 'min-h-[50px] px-6 text-base gap-2.5',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-full font-semibold transition duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A5A2A] ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
