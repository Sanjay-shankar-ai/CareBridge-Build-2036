import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { COLORS, EASE_ENTER, FONTS } from '../theme';

/**
 * Kinetic per-word masked reveal with generous extra bottom padding so NO descender
 * (g, j, p, q, y, or Indic curves) is ever clipped. Staggers 60-80ms (4-5 frames @ 60fps).
 */
export function MaskedWords({
  text,
  highlightWords = [],
  italicWords = [],
  highlightColor = COLORS.olive,
  startFrame = 0,
  staggerFrames = 4, // 67ms @ 60fps
  wordDuration = 28,
  fontSize = 84,
  serif = true,
  fontWeight = 500,
  color = COLORS.charcoal,
  align = 'left',
  maxWidth = 1560,
  lineHeight = 1.12,
  style = {},
}) {
  const frame = useCurrentFrame();
  const words = text.split(' ').filter(Boolean);
  const highlightSet = new Set(highlightWords.map((w) => w.toLowerCase()));
  const italicSet = new Set(italicWords.map((w) => w.toLowerCase()));

  // Extra vertical breathing space inside each word mask prevents any descender clipping
  const descenderPad = Math.ceil(fontSize * 0.26);
  const topPad = Math.ceil(fontSize * 0.08);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: Math.round(fontSize * 0.26),
        rowGap: Math.round(fontSize * 0.04),
        maxWidth,
        fontFamily: serif ? FONTS.serif : FONTS.sans,
        fontSize,
        fontWeight,
        lineHeight,
        letterSpacing: serif ? '-0.024em' : '-0.012em',
        ...style,
      }}
    >
      {words.map((word, idx) => {
        const clean = word.replace(/[.,!?;:'"’”·—]+/g, '').toLowerCase();
        const isHighlighted = highlightSet.has(clean);
        const isItalic = italicSet.has(clean);
        const start = startFrame + idx * staggerFrames;
        const p = interpolate(frame, [start, start + wordDuration], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: EASE_ENTER,
        });
        const y = interpolate(p, [0, 1], [fontSize * 1.05, 0]);
        const opacity = interpolate(p, [0, 0.35, 1], [0, 0.9, 1]);

        return (
          <span
            key={`${word}-${idx}`}
            style={{
              display: 'inline-block',
              overflow: 'hidden',
              paddingTop: topPad,
              paddingBottom: descenderPad,
              marginTop: -topPad,
              marginBottom: -Math.round(descenderPad * 0.62),
              paddingRight: isItalic ? Math.ceil(fontSize * 0.08) : 0,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                color: isHighlighted ? highlightColor : color,
                fontStyle: isItalic ? 'italic' : 'normal',
                opacity,
                transform: `translate3d(0, ${y}px, 0)`,
                willChange: 'transform, opacity',
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Single-line masked editorial reveal with generous bottom descender safety margin.
 */
export function MaskedLine({
  children,
  startFrame = 0,
  duration = 32,
  style = {},
  serif = true,
  fontSize = 84,
  color = COLORS.charcoal,
  align = 'left',
}) {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const translateY = interpolate(p, [0, 1], [fontSize * 0.98, 0]);
  const descenderPad = Math.ceil(fontSize * 0.24);

  return (
    <div
      style={{
        overflow: 'hidden',
        textAlign: align,
        paddingBottom: descenderPad,
        marginBottom: -Math.round(descenderPad * 0.55),
      }}
    >
      <div
        style={{
          fontFamily: serif ? FONTS.serif : FONTS.sans,
          fontSize,
          fontWeight: 500,
          lineHeight: serif ? 1.08 : 1.24,
          letterSpacing: serif ? '-0.025em' : '-0.012em',
          color,
          opacity: interpolate(p, [0, 0.35, 1], [0, 0.9, 1]),
          transform: `translate3d(0, ${translateY}px, 0)`,
          willChange: 'transform, opacity',
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Architectural uppercase eyebrow label — strictly >= 28px at 1920x1080.
 */
export function Eyebrow({
  children,
  startFrame = 0,
  color = COLORS.olive,
  fontSize = 28,
  style = {},
}) {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [startFrame, startFrame + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <div
      style={{
        fontFamily: FONTS.sans,
        fontSize: Math.max(28, fontSize),
        fontWeight: 600,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        lineHeight: 1.25,
        color,
        opacity: p,
        transform: `translate3d(0, ${interpolate(p, [0, 1], [14, 0])}px, 0)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
