import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { COLORS, EASE_ENTER, EASE_IN_OUT, FONTS, cameraDriftScale } from '../theme';

/**
 * Global fine 35mm matte grain, subtle warm color grade & soft vignette overlay.
 * Preloads the seamless grain bitmap via delayRender so frame 0 never pops in.
 */
export function FilmGrainOverlay() {
  const [handle] = useState(() => delayRender('Preloading film grain texture'));
  const src = staticFile('grain-tile.png');

  useEffect(() => {
    const img = new Image();
    img.onload = () => continueRender(handle);
    img.onerror = () => continueRender(handle);
    img.src = src;
  }, [handle, src]);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 90 }}>
      {/* Warm filmic highlight grade + very soft editorial vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 46%, rgba(251,248,240,0.06) 0%, rgba(246,241,228,0) 58%, rgba(43,42,38,0.09) 100%)',
        }}
      />

      {/* Consistent fine matte 35mm paper/film grain (anti-banding dither) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${src})`,
          backgroundRepeat: 'repeat',
          backgroundSize: '256px 256px',
          opacity: 0.032,
          mixBlendMode: 'multiply',
        }}
      />
    </AbsoluteFill>
  );
}

/**
 * Subtle warm sunlight sweep passing gently across key reveals (headline, Booked card, logo).
 * Strictly understated editorial light sheen — never neon or glassmorphism.
 */
export function LightSweep({ startFrame = 24, duration = 64, opacity = 0.34, borderRadius = 28 }) {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_IN_OUT,
  });
  if (p <= 0 || p >= 1) return null;

  const xPct = interpolate(p, [0, 1], [-45, 135]);
  const alpha = Math.sin(Math.PI * p) * opacity;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 12,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-25%',
          bottom: '-25%',
          width: '36%',
          left: `${xPct}%`,
          transform: 'skewX(-18deg)',
          background:
            'linear-gradient(90deg, rgba(251,248,240,0) 0%, rgba(251,248,240,0.92) 50%, rgba(251,248,240,0) 100%)',
          opacity: alpha,
        }}
      />
    </div>
  );
}

/**
 * Shared cream stage container with:
 * - Straight cream (#F6F1E4) open (no dark/grey fade at start)
 * - ONE slow soft organic shape layer for calm depth (zero ghost/blurred decorative cards)
 * - Subtle 1.5–2.5% slow cinematic camera drift across every scene
 */
export function SceneStage({
  durationInFrames,
  shapeTone = 'sage', // sage | sand | saffron | terracotta | none
  shapePos = 'topRight', // topRight | topLeft | center | bottomRight
  driftFrom = 1.0,
  driftTo = 1.022,
  children,
}) {
  const frame = useCurrentFrame();
  const drift = cameraDriftScale(frame, durationInFrames, driftFrom, driftTo);

  const shapeDriftX = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 34], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_IN_OUT,
  });
  const shapeDriftY = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, -22], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_IN_OUT,
  });

  const shapeColor =
    shapeTone === 'saffron'
      ? 'rgba(200, 150, 62, 0.11)'
      : shapeTone === 'terracotta'
      ? 'rgba(180, 98, 63, 0.085)'
      : shapeTone === 'sand'
      ? 'rgba(233, 225, 204, 0.62)'
      : 'rgba(154, 170, 122, 0.15)';

  const anchor =
    shapePos === 'topLeft'
      ? { top: -220, left: -180 }
      : shapePos === 'bottomRight'
      ? { bottom: -260, right: -160 }
      : shapePos === 'center'
      ? { top: 80, left: 460 }
      : { top: -240, right: -180 };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.cream,
        fontFamily: FONTS.sans,
        color: COLORS.charcoal,
        overflow: 'hidden',
      }}
    >
      {/* Single slow organic soft shape layer for subtle atmospheric depth */}
      {shapeTone !== 'none' && (
        <div
          style={{
            position: 'absolute',
            width: 980,
            height: 980,
            borderRadius: '46% 54% 52% 48% / 48% 46% 54% 52%',
            background: `radial-gradient(circle at 50% 50%, ${shapeColor} 0%, rgba(246,241,228,0) 70%)`,
            transform: `translate3d(${shapeDriftX}px, ${shapeDriftY}px, 0)`,
            pointerEvents: 'none',
            ...anchor,
          }}
        />
      )}

      {/* Subtle slow camera drift layer */}
      <AbsoluteFill
        style={{
          transform: `scale(${drift})`,
          transformOrigin: '50% 48%',
          willChange: 'transform',
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/**
 * Helper to compute moving soft contact shadow matching a card's 3D tilt & lift.
 */
export function dynamicContactShadow(liftPx = 0, tiltY = 0, tint = 'charcoal') {
  const offsetX = Math.round(-tiltY * 2.2);
  const offsetY = Math.round(28 + liftPx * 0.7);
  const blur = Math.round(62 + liftPx * 1.1);
  const spread = Math.round(-20 - liftPx * 0.2);
  const rgb =
    tint === 'olive'
      ? '74, 90, 42'
      : tint === 'saffron'
      ? '158, 112, 34'
      : tint === 'terracotta'
      ? '142, 61, 34'
      : '43, 42, 38';
  const alpha = tint === 'charcoal' ? 0.16 : 0.22;
  return `${offsetX}px ${offsetY}px ${blur}px ${spread}px rgba(${rgb}, ${alpha}), 0 8px 22px -10px rgba(43, 42, 38, 0.09)`;
}
