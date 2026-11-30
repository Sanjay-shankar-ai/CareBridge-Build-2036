import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, FONTS, SAFE, SPRING_CALM } from '../theme';
import { SceneStage } from '../components/FilmSurface';
import { FloatingPhoneFrame } from '../components/DeviceMockups';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

/**
 * Scene 10: Caregiver Mode with Consent.
 * Scaled-up phone mockup so every line of UI text inside is >= 28px and effortlessly legible.
 * Shows dignity, consent, and full transparency of every caregiver action.
 */
export default function Scene10Caregiver({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const tAction = findPhraseFrame(scene.words, 'action', Math.round(dur * 0.56), fps, -12);

  const phoneIn = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: SPRING_CALM,
  });

  const logIn = interpolate(frame, [tAction, tAction + 34], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sand" shapePos="topLeft" driftFrom={1.0} driftTo={1.022}>
      <AbsoluteFill
        style={{
          paddingTop: SAFE.top,
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: SAFE.bottomCaptionClearance,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 64,
        }}
      >
        {/* Left Editorial Column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 28 }}>
          <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28}>
            CAREGIVER MODE
          </Eyebrow>
          <MaskedWords
            text="Family support, always with consent."
            highlightWords={['consent']}
            italicWords={['consent']}
            startFrame={10}
            staggerFrames={4}
            wordDuration={30}
            fontSize={76}
            color={COLORS.charcoal}
            maxWidth={820}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 8 }}>
            {[
              'Shared test & medicine reminders',
              'Every action clearly visible to Lakshmi',
              'Consent can be updated anytime',
            ].map((line, idx) => {
              const p = interpolate(frame, [34 + idx * 14, 62 + idx * 14], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: EASE_ENTER,
              });
              return (
                <div
                  key={line}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    opacity: p,
                    transform: `translate3d(0, ${interpolate(p, [0, 1], [16, 0])}px, 0)`,
                  }}
                >
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 999,
                      backgroundColor: COLORS.olive,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 500, color: COLORS.charcoal }}>
                    {line}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Scaled-Up Phone Frame (every label >= 28px) */}
        <div
          style={{
            opacity: phoneIn,
            transform: `translate3d(0, ${interpolate(phoneIn, [0, 1], [44, 0])}px, 0)`,
          }}
        >
          <FloatingPhoneFrame width={700} height={740} rotateY={-5.5} rotateX={2.2}>
            <div
              style={{
                padding: '22px 34px 32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1,
                gap: 22,
              }}
            >
              {/* Consent Active Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: 16,
                  borderBottom: `1.5px solid ${COLORS.stone}`,
                }}
              >
                <span style={{ fontFamily: FONTS.serif, fontSize: 36, fontWeight: 500, color: COLORS.charcoal }}>
                  Lakshmi’s Care
                </span>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.olive,
                    backgroundColor: COLORS.sageWash,
                    padding: '6px 20px',
                    borderRadius: 999,
                  }}
                >
                  Consent on
                </span>
              </div>

              {/* Shared Reminder Card */}
              <div
                style={{
                  borderRadius: 24,
                  backgroundColor: COLORS.creamPure,
                  border: `1.5px solid ${COLORS.stone}`,
                  padding: '24px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.olive,
                    letterSpacing: '0.06em',
                  }}
                >
                  UPCOMING REMINDER
                </span>
                <span style={{ fontFamily: FONTS.serif, fontSize: 36, fontWeight: 500, color: COLORS.charcoal }}>
                  Fasting blood test · 7:30 AM
                </span>
                <span style={{ fontFamily: FONTS.sans, fontSize: 28, color: COLORS.muted }}>
                  Prana Diagnostics · Tomorrow
                </span>
              </div>

              {/* Transparent Shared Activity Log */}
              <div
                style={{
                  borderRadius: 24,
                  backgroundColor: COLORS.sandSoft,
                  border: `2px solid ${COLORS.olive}`,
                  padding: '24px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  opacity: interpolate(logIn, [0, 1], [0.25, 1]),
                  transform: `translate3d(0, ${interpolate(logIn, [0, 1], [16, 0])}px, 0)`,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.charcoal,
                    letterSpacing: '0.04em',
                  }}
                >
                  SHARED ACTIVITY LOG
                </span>
                <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 500, color: COLORS.charcoal, lineHeight: 1.32 }}>
                  Lab slot confirmed by family · 6:15 PM
                </span>
                <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.olive }}>
                  Visible to Lakshmi
                </span>
              </div>
            </div>
          </FloatingPhoneFrame>
        </div>
      </AbsoluteFill>
    </SceneStage>
  );
}
