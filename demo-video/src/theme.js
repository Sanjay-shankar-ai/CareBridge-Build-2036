import { Easing, interpolate } from 'remotion';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';
import { loadFont as loadDMSans } from '@remotion/google-fonts/DMSans';
import { loadFont as loadNotoTamil } from '@remotion/google-fonts/NotoSansTamil';
import { loadFont as loadNotoDevanagari } from '@remotion/google-fonts/NotoSansDevanagari';

// Preload all editorial & Indic fonts via @remotion/google-fonts (automatically uses delayRender)
const frauncesNormal = loadFraunces('normal', {
  weights: ['400', '500', '600'],
  subsets: ['latin'],
});
loadFraunces('italic', {
  weights: ['400', '500'],
  subsets: ['latin'],
});
const dmSans = loadDMSans('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});
const notoTamil = loadNotoTamil('normal', {
  weights: ['400', '500', '600'],
  subsets: ['tamil'],
});
const notoDevanagari = loadNotoDevanagari('normal', {
  weights: ['400', '500', '600'],
  subsets: ['devanagari'],
});

export const FONTS = {
  serif: `${frauncesNormal.fontFamily}, Georgia, serif`,
  sans: `${dmSans.fontFamily}, ${notoTamil.fontFamily}, ${notoDevanagari.fontFamily}, system-ui, sans-serif`,
  tamil: `${notoTamil.fontFamily}, ${dmSans.fontFamily}, sans-serif`,
  hindi: `${notoDevanagari.fontFamily}, ${dmSans.fontFamily}, sans-serif`,
};

export const COLORS = {
  cream: '#F6F1E4',
  creamPure: '#FBF8F0',
  sand: '#E9E1CC',
  sandSoft: '#F0E9D8',
  stone: '#D6CCB4',
  olive: '#4A5A2A',
  oliveDark: '#36431D',
  sage: '#9AAA7A',
  sageWash: '#E4EAD7',
  saffron: '#C8963E',
  saffronDeep: '#8A611C',
  saffronWash: '#F5EBD6',
  terracotta: '#B4623F',
  terracottaDeep: '#8E3D22',
  terracottaWash: '#F4E3DA',
  charcoal: '#2B2A26',
  muted: '#58564D',
  mutedLight: '#757266',
};

// Consistent margins (>= 96px = 5% of 1920px; >= 58px > 5% of 1080px)
export const SAFE = {
  x: 108,
  top: 72,
  bottomCaptionClearance: 164, // Space reserved cleanly above 44px caption pill
};

// One consistent easing family everywhere (zero linear motion, zero bounce)
export const EASE_ENTER = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_EXIT = Easing.bezier(0.7, 0, 0.84, 0);
export const EASE_CALM = EASE_ENTER;
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.15, 1);

export const SPRING_CALM = {
  damping: 200,
  stiffness: 120,
  mass: 1.0,
};

export const SPRING_UI = {
  damping: 200,
  stiffness: 180,
  mass: 0.9,
};

export function easeEnter(frame, start, duration) {
  if (duration <= 0) return frame >= start ? 1 : 0;
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
}

export function easeExit(frame, start, duration) {
  if (duration <= 0) return frame >= start ? 0 : 1;
  return interpolate(frame, [start, start + duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });
}

export function rackFocusBlur(frame, start, duration, fromBlur = 10, toBlur = 0) {
  return interpolate(frame, [start, start + duration], [fromBlur, toBlur], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
}

export function cameraDriftScale(frame, durationInFrames, from = 1.0, to = 1.024) {
  return interpolate(frame, [0, Math.max(1, durationInFrames)], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_IN_OUT,
  });
}

export const SHADOWS = {
  floatingDevice:
    '0 44px 104px -26px rgba(43, 42, 38, 0.22), 0 18px 40px -18px rgba(43, 42, 38, 0.12), 0 1px 0 rgba(255,255,255,0.65) inset',
  cardSoft:
    '0 22px 52px -20px rgba(43, 42, 38, 0.14), 0 6px 16px -8px rgba(43, 42, 38, 0.08)',
  cardLifted:
    '0 38px 82px -22px rgba(74, 90, 42, 0.26), 0 14px 30px -12px rgba(43, 42, 38, 0.14)',
  saffronLift:
    '0 28px 64px -20px rgba(200, 150, 62, 0.24), 0 10px 24px -10px rgba(43, 42, 38, 0.10)',
};
