import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, FONTS, SAFE } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { FloatingSurface } from '../components/DeviceMockups';
import { Eyebrow } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const LAB_MARKERS = [
  {
    name: 'Hemoglobin',
    targetVal: 10.2,
    decimals: 1,
    unit: 'g/dL',
    rangeLabel: 'Normal 12.0 – 15.5',
    status: 'Slightly off',
    markerPct: 24, // inside left amber/saffron zone
    tone: 'saffron',
  },
  {
    name: 'Fasting Blood Glucose',
    targetVal: 118,
    decimals: 0,
    unit: 'mg/dL',
    rangeLabel: 'Normal 70 – 99',
    status: 'Needs attention',
    markerPct: 77,
    tone: 'saffron',
  },
  {
    name: 'Thyroid (TSH)',
    targetVal: 2.8,
    decimals: 1,
    unit: 'mIU/L',
    rangeLabel: 'Normal 0.4 – 4.5',
    status: 'Normal',
    markerPct: 52, // squarely inside green/olive normal band
    tone: 'olive',
  },
];

/**
 * Scene 8:
 * Part 1: Full-size Report Dashboard with counting numbers & smooth range-bar markers settling.
 * Part 2: CLEAN CUT to a dedicated full-size, calm critical alert card with "Contact your doctor now"
 * pulsing calmly ONCE — strictly NO blurred pile of cards behind it.
 */
export default function Scene08Report({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const tCut = findPhraseFrame(scene.words, 'critical', Math.round(dur * 0.62), fps, -24);
  const tContact = findPhraseFrame(scene.words, 'contact', tCut + 65, fps, -8);

  const isCriticalCut = frame >= tCut;

  // Single calm button pulse (exact one pulse, never frantic)
  const pulseP = interpolate(frame, [tContact, tContact + 26, tContact + 58], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  if (isCriticalCut) {
    const alertIn = interpolate(frame, [tCut, tCut + 28], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_ENTER,
    });

    return (
      <SceneStage durationInFrames={dur} shapeTone="terracotta" shapePos="topRight" driftFrom={1.0} driftTo={1.018}>
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 24,
            opacity: alertIn,
          }}
        >
          {/* Full-size calm critical alert on clean cream stage — ZERO blurred card pile behind */}
          <FloatingSurface
            width={1500}
            height={610}
            rotateY={-2.5}
            rotateX={1.5}
            scale={interpolate(alertIn, [0, 1], [0.96, 1])}
            liftPx={22}
            tint="terracotta"
            borderColor={COLORS.terracotta}
            background={COLORS.creamPure}
          >
            <div
              style={{
                padding: '54px 66px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1,
                gap: 26,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: COLORS.terracottaDeep,
                    backgroundColor: COLORS.terracottaWash,
                    padding: '10px 26px',
                    borderRadius: 999,
                  }}
                >
                  NEEDS PROMPT CARE · DOCTOR NOTIFIED
                </span>
                <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.muted }}>
                  Explains · Never diagnoses
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 72,
                    fontWeight: 500,
                    color: COLORS.charcoal,
                    lineHeight: 1.08,
                  }}
                >
                  Serum Potassium ·{' '}
                  <span style={{ color: COLORS.terracottaDeep }}>6.4 mEq/L</span>
                </div>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 34,
                    lineHeight: 1.38,
                    color: COLORS.charcoal,
                    marginTop: 18,
                  }}
                >
                  This reading is outside the usual range (3.5 – 5.1). Please reach out to Dr. Ananya Menon right away so she can guide your next step.
                </div>
              </div>

              {/* Single gentle pulse CTA button */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
                <div style={{ position: 'relative', display: 'inline-flex' }}>
                  {/* Soft single expanding halo ring */}
                  {pulseP > 0.01 && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: -12 * pulseP,
                        borderRadius: 999,
                        border: `3px solid ${COLORS.terracotta}`,
                        opacity: (1 - pulseP) * 0.65,
                      }}
                    />
                  )}
                  <div
                    style={{
                      borderRadius: 999,
                      backgroundColor: COLORS.terracotta,
                      color: COLORS.cream,
                      padding: '22px 46px',
                      fontFamily: FONTS.sans,
                      fontSize: 32,
                      fontWeight: 700,
                      boxShadow: dynamicContactShadow(14 + pulseP * 8, 0, 'terracotta'),
                      transform: `scale(${1 + pulseP * 0.035})`,
                    }}
                  >
                    Contact your doctor now
                  </div>
                </div>

                <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 500, color: COLORS.muted }}>
                  Or ask a question by voice anytime
                </span>
              </div>
            </div>
          </FloatingSurface>
        </AbsoluteFill>
      </SceneStage>
    );
  }

  // PART 1: Clean Report Dashboard with Range Bars & Counting Numbers
  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="topLeft" driftFrom={1.0} driftTo={1.022}>
      <AbsoluteFill
        style={{
          paddingTop: SAFE.top,
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: SAFE.bottomCaptionClearance,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28} style={{ marginBottom: 8 }}>
              PLAIN-LANGUAGE REPORT EXPLANATION
            </Eyebrow>
            <div style={{ fontFamily: FONTS.serif, fontSize: 72, fontWeight: 500, color: COLORS.charcoal, lineHeight: 1.06 }}>
              Every value, explained clearly
            </div>
          </div>
          <span
            style={{
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 600,
              color: COLORS.olive,
              backgroundColor: COLORS.sageWash,
              padding: '10px 26px',
              borderRadius: 999,
            }}
          >
            Never diagnoses
          </span>
        </div>

        {/* Three Crisp Animated Range Bar Rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, flex: 1, justifyContent: 'center' }}>
          {LAB_MARKERS.map((m, idx) => {
            const rowStart = 28 + idx * 52;
            const enterP = interpolate(frame, [rowStart, rowStart + 36], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: EASE_ENTER,
            });
            const countP = interpolate(frame, [rowStart + 10, rowStart + 76], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: EASE_ENTER,
            });
            const displayVal = (m.targetVal * countP).toFixed(m.decimals);
            const markerX = interpolate(countP, [0, 1], [8, m.markerPct]);
            const isNormal = m.tone === 'olive';

            return (
              <div
                key={m.name}
                style={{
                  borderRadius: 28,
                  backgroundColor: COLORS.creamPure,
                  border: `1.5px solid ${COLORS.stone}`,
                  padding: '28px 42px',
                  boxShadow: dynamicContactShadow(12, 0, 'charcoal'),
                  opacity: enterP,
                  transform: `translate3d(0, ${interpolate(enterP, [0, 1], [24, 0])}px, 0)`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}>
                    <span style={{ fontFamily: FONTS.serif, fontSize: 40, fontWeight: 500, color: COLORS.charcoal }}>
                      {m.name}
                    </span>
                    <span style={{ fontFamily: FONTS.sans, fontSize: 28, color: COLORS.muted }}>
                      {m.rangeLabel}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                    <span style={{ fontFamily: FONTS.sans, fontSize: 42, fontWeight: 700, color: COLORS.charcoal }}>
                      {displayVal}{' '}
                      <span style={{ fontSize: 28, fontWeight: 500, color: COLORS.muted }}>{m.unit}</span>
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 700,
                        padding: '8px 22px',
                        borderRadius: 999,
                        backgroundColor: isNormal ? COLORS.sageWash : COLORS.saffronWash,
                        color: isNormal ? COLORS.olive : COLORS.saffronDeep,
                      }}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>

                {/* Tactile Range Bar with Olive Normal Center Band & Settling Marker */}
                <div
                  style={{
                    position: 'relative',
                    height: 22,
                    borderRadius: 999,
                    backgroundColor: COLORS.sand,
                    overflow: 'visible',
                  }}
                >
                  {/* Normal reference zone */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '34%',
                      width: '34%',
                      top: 0,
                      bottom: 0,
                      borderRadius: 999,
                      backgroundColor: 'rgba(154, 170, 122, 0.55)',
                    }}
                  />
                  {/* Settling Value Marker */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: `${markerX}%`,
                      width: 32,
                      height: 32,
                      borderRadius: 999,
                      backgroundColor: isNormal ? COLORS.olive : COLORS.saffron,
                      border: `4px solid ${COLORS.creamPure}`,
                      boxShadow: '0 4px 12px rgba(43,42,38,0.24)',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </SceneStage>
  );
}
