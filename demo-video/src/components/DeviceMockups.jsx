import React from 'react';
import { COLORS, FONTS } from '../theme';
import { dynamicContactShadow } from './FilmSurface';

/**
 * Precision geometric CareBridge brand mark (calm editorial bridge & sound arch).
 */
export function CareBridgeLogoMark({ size = 48, progress = 1 }) {
  const dashLen = 80;
  const offset = dashLen * (1 - Math.max(0, Math.min(1, progress)));
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <rect x="2" y="2" width="40" height="40" rx="13" fill={COLORS.olive} />
      <path
        d="M12 24c2.4-6.8 6.4-10.2 10-10.2s7.6 3.4 10 10.2"
        stroke={COLORS.cream}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeDasharray={dashLen}
        strokeDashoffset={offset}
      />
      <path
        d="M15.8 29c2-2.8 4-4.2 6.2-4.2s4.2 1.4 6.2 4.2"
        stroke={COLORS.sage}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeDasharray={dashLen}
        strokeDashoffset={offset}
      />
      <circle
        cx="22"
        cy="19.5"
        r="2.4"
        fill={COLORS.cream}
        opacity={Math.max(0, (progress - 0.5) * 2)}
      />
    </svg>
  );
}

/**
 * Crisp geometric microphone icon (reused across voice orb, composer & shared-element transition).
 */
export function MicGlyph({ size = 34, color = COLORS.cream }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="9" y="3" width="6" height="11" rx="3" stroke={color} strokeWidth="2.1" />
      <path
        d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2M8.8 21.2h6.4"
        stroke={color}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Slim floating surface frame (laptop / app canvas) with 3-8 deg 3D perspective tilt,
 * subtle diagonal glass reflection sheen, and moving contact shadow. Zero heavy bezels.
 */
export function FloatingSurface({
  width = 1480,
  height = 680,
  rotateY = 0,
  rotateX = 0,
  scale = 1,
  translateY = 0,
  translateX = 0,
  liftPx = 10,
  tint = 'charcoal',
  borderColor = COLORS.stone,
  background = COLORS.creamPure,
  children,
  style = {},
}) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 32,
        backgroundColor: background,
        border: `1.5px solid ${borderColor}`,
        boxShadow: dynamicContactShadow(liftPx, rotateY, tint),
        overflow: 'hidden',
        position: 'relative',
        transform: `perspective(1900px) translate3d(${translateX}px, ${translateY}px, 0) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
        transformOrigin: 'center center',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {/* Very subtle diagonal surface reflection sheen (never neon or heavy gloss) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(128deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 28%, rgba(255,255,255,0) 54%)',
          pointerEvents: 'none',
          zIndex: 8,
        }}
      />
      {children}
    </div>
  );
}

/**
 * Slim editorial phone frame scaled large for 100% legibility (>= 28px UI text inside).
 * Features whisper-thin aluminum/charcoal edge, subtle glass reflection, and soft moving shadow.
 */
export function FloatingPhoneFrame({
  width = 620,
  height = 820,
  rotateY = -5,
  rotateX = 2.5,
  scale = 1,
  translateY = 0,
  translateX = 0,
  children,
}) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 52,
        backgroundColor: '#252420',
        padding: 12,
        boxShadow: dynamicContactShadow(18, rotateY, 'charcoal'),
        position: 'relative',
        transform: `perspective(1900px) translate3d(${translateX}px, ${translateY}px, 0) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
        transformOrigin: 'center center',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 42,
          backgroundColor: COLORS.cream,
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Subtle top pill speaker notch */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            paddingTop: 14,
            paddingBottom: 8,
          }}
        >
          <div
            style={{
              width: 112,
              height: 18,
              borderRadius: 999,
              backgroundColor: '#252420',
            }}
          />
        </div>

        {/* Subtle diagonal glass reflection */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(122deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 34%, rgba(255,255,255,0) 56%)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          {children}
        </div>
      </div>
    </div>
  );
}
