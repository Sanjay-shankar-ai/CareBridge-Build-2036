import React from 'react';
import { COLORS, SLIDE } from '../theme';

/**
 * Pixel-exact 1920x1080 text-only editorial slide frame.
 * Semantic DOM order: eyebrow -> main slide heading & content -> slim footer.
 */
export default function SlideFrame({
  slideNumber,
  totalSlides = 11,
  eyebrow,
  children,
}) {
  const pageLabel = String(slideNumber).padStart(2, '0');

  return (
    <section
      data-slide={slideNumber}
      aria-label={`Slide ${slideNumber}: ${eyebrow}`}
      style={{
        width: `${SLIDE.width}px`,
        height: `${SLIDE.height}px`,
        backgroundColor: COLORS.cream,
        color: COLORS.charcoal,
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {/* Safe content region: >= 120px margins on all four sides */}
      <div
        data-safe-area="true"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: '100%',
          paddingLeft: `${SLIDE.marginX}px`,
          paddingRight: `${SLIDE.marginX}px`,
          paddingTop: `${SLIDE.marginTop}px`,
          paddingBottom: `${SLIDE.marginBottom}px`,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Identical Eyebrow Slot (20px small-caps wide-tracked olive) */}
        <header
          data-chrome="eyebrow"
          style={{
            height: '26px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            flexShrink: 0,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: '28px',
              height: '1px',
              backgroundColor: COLORS.olive,
            }}
          />
          <span
            style={{
              fontSize: '20px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: COLORS.olive,
              lineHeight: 1.1,
            }}
          >
            {eyebrow}
          </span>
        </header>

        {/* Slide Content Area */}
        <main
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {children}
        </main>
      </div>

      {/* Identical Slim Footer on every slide */}
      <footer
        data-chrome="footer"
        style={{
          position: 'absolute',
          left: `${SLIDE.marginX}px`,
          right: `${SLIDE.marginX}px`,
          bottom: '46px',
          zIndex: 20,
          paddingTop: '14px',
          borderTop: `1px solid ${COLORS.hairline}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: COLORS.olive,
          fontSize: '20px',
          fontWeight: 500,
          lineHeight: 1.1,
        }}
      >
        <span style={{ letterSpacing: '0.02em' }}>CareBridge</span>
        <span style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '0.03em' }}>
          {pageLabel} / {String(totalSlides).padStart(2, '0')}
        </span>
      </footer>

      {/* Fine editorial film grain overlay (pure CSS background, zero <img> tags) */}
      <div className="deck-grain" aria-hidden="true" />
    </section>
  );
}
