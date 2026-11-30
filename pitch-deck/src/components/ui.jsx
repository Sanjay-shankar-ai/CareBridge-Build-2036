import React from 'react';
import { COLORS, SHADOWS } from '../theme';

/** Slide headline: serif, tight tracking, balanced wrapping, descender-safe padding. */
export function Headline({ children, size = 80, color = COLORS.charcoal, style }) {
  return (
    <h1
      className="font-serif-display"
      style={{
        margin: 0,
        fontSize: `${size}px`,
        fontWeight: 500,
        color,
        ...style,
      }}
    >
      {children}
    </h1>
  );
}

/** Bold key phrase inside a paragraph. */
export function Key({ children }) {
  return <strong style={{ fontWeight: 700, color: COLORS.charcoal }}>{children}</strong>;
}

/** Body paragraph (DM Sans, 28-32px, line-height 1.45, ~70ch measure). */
export function Body({ children, size = 28, color = COLORS.charcoalMuted, style }) {
  return (
    <p
      style={{
        margin: 0,
        fontSize: `${size}px`,
        lineHeight: 1.45,
        color,
        maxWidth: '70ch',
        ...style,
      }}
    >
      {children}
    </p>
  );
}

/** Large saffron serif numeral (01, 02...). */
export function Numeral({ children, size = 44, style }) {
  return (
    <span
      className="font-serif-display"
      style={{
        display: 'inline-block',
        fontSize: `${size}px`,
        fontWeight: 500,
        color: COLORS.saffron,
        lineHeight: 1.0,
        paddingBottom: 0,
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/** Small-caps olive label used for sub-headings inside slides (>= 24px). */
export function Label({ children, color = COLORS.olive, style, as = 'h2' }) {
  const Tag = as;
  return (
    <Tag
      style={{
        margin: 0,
        fontSize: '24px',
        fontWeight: 700,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        color,
        lineHeight: 1.25,
        ...style,
      }}
    >
      {children}
    </Tag>
  );
}

/** Keeps hyphenated compound words on one line so PDF text never splits at a hyphen. */
export function Keep({ children }) {
  return <span style={{ whiteSpace: 'nowrap' }}>{children}</span>;
}

/** Status chip: olive = in the prototype, saffron = planned. */
export function Chip({ tone = 'olive', children }) {
  const olive = tone === 'olive';
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: '24px',
        fontWeight: 600,
        lineHeight: 1.2,
        color: olive ? COLORS.olive : COLORS.saffronInk,
        backgroundColor: olive ? COLORS.oliveTint : COLORS.saffronTint,
        border: `1px solid ${olive ? COLORS.oliveBorder : COLORS.saffronBorder}`,
        borderRadius: '9999px',
        padding: '4px 14px',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

/** Sand panel with 20px corners and a subtle shadow. */
export function Panel({ children, style }) {
  return (
    <div
      style={{
        backgroundColor: COLORS.sand,
        border: `1px solid ${COLORS.borderSand}`,
        borderRadius: '20px',
        boxShadow: SHADOWS.panel,
        padding: '28px 32px',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** 1px olive hairline at 30% opacity. */
export function Hairline({ style }) {
  return (
    <div
      aria-hidden="true"
      style={{ height: '1px', backgroundColor: COLORS.hairline, ...style }}
    />
  );
}
