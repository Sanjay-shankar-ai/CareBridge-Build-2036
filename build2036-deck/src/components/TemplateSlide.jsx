import React from 'react';

export function TemplateSlide({
  variant = 'content',
  slideNumber,
  totalSlides = 15,
  sectionLabel,
  title,
  subtitle,
  badge,
  children,
}) {
  const bgMap = {
    cover: '/template/cover.png',
    content: '/template/content.png',
    thankyou: '/template/thankyou.png',
  };

  if (variant === 'cover' || variant === 'thankyou') {
    return (
      <section
        className="print-slide-page relative w-[1920px] h-[1080px] overflow-hidden bg-white select-text"
        data-slide-number={slideNumber}
        aria-label={`Slide ${slideNumber}`}
      >
        <img
          src={bgMap[variant]}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-[1920px] h-[1080px] object-cover pointer-events-none select-none z-0"
        />
        <div className="relative z-10 w-full h-full">{children}</div>
      </section>
    );
  }

  return (
    <section
      className="print-slide-page relative w-[1920px] h-[1080px] overflow-hidden bg-white select-text"
      data-slide-number={slideNumber}
      aria-label={`Slide ${slideNumber}: ${title}`}
    >
      {/* Exact untouched BUILD 2036 template background */}
      <img
        src={bgMap.content}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-[1920px] h-[1080px] object-cover pointer-events-none select-none z-0"
      />

      {/* Safe content canvas: below top header shadow (140px) and above bottom red bar (1054px) */}
      <div
        className="relative z-10 flex flex-col w-full h-full"
        style={{ padding: '142px 84px 62px 84px' }}
      >
        {/* Slide Heading Row */}
        <header className="flex items-start justify-between gap-6 pb-4 mb-5 border-b border-[#E5DFD2] shrink-0">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-[6px] h-[68px] rounded-full bg-[#D90000] shrink-0 mt-1" />
            <div className="min-w-0">
              {sectionLabel && (
                <p className="text-[14px] font-bold uppercase tracking-[0.18em] text-[#D90000] mb-1">
                  {sectionLabel}
                </p>
              )}
              <h1 className="font-serif-title text-[40px] font-semibold text-[#1C1B1A] m-0">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[19px] text-[#524E47] mt-1 mb-0 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {badge && (
            <div className="shrink-0 mt-1 px-4 py-2 rounded-full bg-[#F0F3EA] border border-[#C8D3B5] text-[#3F4E22] text-[15px] font-semibold tracking-wide">
              {badge}
            </div>
          )}
        </header>

        {/* Main Content Slot */}
        <div
          className="flex-1 min-h-0 flex flex-col justify-between"
          data-slide-body="true"
        >
          {children}
        </div>
      </div>

      {/* Subtle footer metadata sitting cleanly above the template's bottom red ribbon */}
      <footer
        className="absolute left-[84px] right-[84px] bottom-[30px] z-20 flex items-center justify-between text-[13px] font-medium text-[#757066]"
        aria-label="Slide footer"
      >
        <span>CareBridge · Voice-First Healthcare Journey · Team Ai_Mavericks</span>
        <span className="tabular-nums font-semibold text-[#4E4B45]">
          {String(slideNumber).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
        </span>
      </footer>
    </section>
  );
}

export function StatusPill({ status = 'built', children }) {
  const styles = {
    built: 'bg-[#E9F0DE] text-[#3B4B1F] border-[#C5D4AE]',
    planned: 'bg-[#FBF3E2] text-[#8E6218] border-[#E7CFA0]',
    measured: 'bg-[#FDF0F0] text-[#B50000] border-[#F0C0C0]',
    neutral: 'bg-[#F3EFE6] text-[#4E4B45] border-[#DFD8C8]',
  };
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-[13px] font-bold uppercase tracking-[0.08em] border ${styles[status] || styles.neutral}`}
    >
      {children}
    </span>
  );
}
