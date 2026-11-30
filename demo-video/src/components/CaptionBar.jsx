import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { createTikTokStyleCaptions } from '@remotion/captions';
import { COLORS, EASE_ENTER, FONTS } from '../theme';

/**
 * Word-level narration captions synced directly to ElevenLabs timestamps via @remotion/captions.
 * 44px DM Sans, cream text (#F6F1E4) on charcoal pill (>= 92% opacity), current spoken word
 * highlighted cleanly in warm saffron gold. Narration text only — no translated subtitles.
 */
export default function CaptionBar({ words = [], fontSize = 44, paddingBottom = 56 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const pages = useMemo(() => {
    if (!words || words.length === 0) return [];
    const { pages: built } = createTikTokStyleCaptions({
      captions: words,
      combineTokensWithinMilliseconds: 2350,
    });
    return built;
  }, [words]);

  if (!pages.length) return null;

  // Find active page (with a brief 140ms gentle tail so last word stays readable)
  let activeIdx = -1;
  for (let i = 0; i < pages.length; i += 1) {
    const p = pages[i];
    const nextStart = i + 1 < pages.length ? pages[i + 1].startMs : Infinity;
    const endMs = Math.min(nextStart, p.startMs + p.durationMs + 140);
    if (currentMs >= p.startMs - 40 && currentMs <= endMs) {
      activeIdx = i;
      break;
    }
  }

  if (activeIdx === -1) return null;

  const page = pages[activeIdx];
  const nextStart = activeIdx + 1 < pages.length ? pages[activeIdx + 1].startMs : Infinity;
  const pageEndMs = Math.min(nextStart, page.startMs + page.durationMs + 140);

  const fadeIn = interpolate(currentMs, [page.startMs - 40, page.startMs + 120], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const fadeOut = interpolate(currentMs, [pageEndMs - 110, pageEndMs], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const opacity = Math.min(fadeIn, fadeOut);
  const y = interpolate(fadeIn, [0, 1], [10, 0]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom,
        paddingLeft: 108,  // Safely > 5% (96px) from left edge
        paddingRight: 108, // Safely > 5% (96px) from right edge
        pointerEvents: 'none',
        zIndex: 82,
      }}
    >
      <div
        style={{
          maxWidth: 1620,
          padding: fontSize >= 40 ? '16px 38px 18px' : '12px 30px 14px',
          borderRadius: 999,
          backgroundColor: 'rgba(43, 42, 38, 0.93)', // >= 90% opacity charcoal pill
          border: '1px solid rgba(246, 241, 228, 0.16)',
          boxShadow: '0 22px 48px -14px rgba(24, 24, 20, 0.42)',
          fontFamily: FONTS.sans,
          fontSize,
          fontWeight: 500,
          lineHeight: 1.24,
          letterSpacing: '-0.01em',
          color: COLORS.cream,
          textAlign: 'center',
          opacity,
          transform: `translate3d(0, ${y}px, 0)`,
          whiteSpace: 'pre-wrap',
        }}
      >
        {page.tokens.map((token, idx) => {
          const isCurrent = currentMs >= token.fromMs - 20 && currentMs <= token.toMs + 40;
          const isSpoken = currentMs > token.toMs + 40;

          return (
            <span
              key={`${token.text}-${idx}`}
              style={{
                color: isCurrent
                  ? '#F4CA7B' // Warm saffron-cream active word highlight
                  : isSpoken
                  ? COLORS.cream
                  : 'rgba(246, 241, 228, 0.78)',
                fontWeight: isCurrent ? 700 : 500,
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
