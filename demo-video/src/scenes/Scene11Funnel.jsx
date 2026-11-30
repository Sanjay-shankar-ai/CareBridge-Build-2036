import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { FloatingSurface } from '../components/DeviceMockups';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const CONTINUITY_STEPS = [
  { label: 'Appointment booked', count: 120, pct: 100 },
  { label: 'Test done', count: 94, pct: 78 },
  { label: 'Report uploaded', count: 87, pct: 72, badge: '7 patients may need support' },
  { label: 'Follow-up visit', count: 82, pct: 68 },
];

/**
 * Scene 11: Clinic Continuity Dashboard — "Care that keeps in touch."
 * Phase 1: Continuity bars with soft saffron badge "7 patients may need support" (NOT terracotta).
 * Phase 2: Clean focused outreach card with "GENTLE REMINDER DUE" and "Send reminder" / "Offer a call".
 */
export default function Scene11Funnel({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const tOutreach = findPhraseFrame(scene.words, 'kindness', Math.round(dur * 0.62), fps, -28);
  const tPress = tOutreach + 76;

  const p1Exit = interpolate(frame, [tOutreach - 10, tOutreach + 20], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });
  const p2Enter = interpolate(frame, [tOutreach + 10, tOutreach + 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const btnPress = interpolate(frame, [tPress, tPress + 10, tPress + 24], [1, 0.95, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="saffron" shapePos="topRight" driftFrom={1.0} driftTo={1.02}>
      {/* PHASE 1: Continuity Dashboard Bars + Soft Saffron Support Badge */}
      {p1Exit > 0.01 && (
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
            opacity: p1Exit,
          }}
        >
          <div>
            <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28} style={{ marginBottom: 8 }}>
              CLINIC CONTINUITY DASHBOARD
            </Eyebrow>
            <MaskedWords
              text="Care that keeps in touch."
              highlightWords={['keeps', 'touch']}
              italicWords={['touch']}
              startFrame={10}
              staggerFrames={4}
              wordDuration={28}
              fontSize={74}
              color={COLORS.charcoal}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, flex: 1, justifyContent: 'center' }}>
            {CONTINUITY_STEPS.map((row, idx) => {
              const start = 26 + idx * 24;
              const grow = interpolate(frame, [start, start + 52], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: EASE_ENTER,
              });
              const displayCount = Math.round(row.count * grow);
              const isSupportRow = Boolean(row.badge);

              return (
                <div
                  key={row.label}
                  style={{
                    borderRadius: 24,
                    backgroundColor: isSupportRow ? COLORS.creamPure : COLORS.sandSoft,
                    border: `2px solid ${isSupportRow ? COLORS.saffron : COLORS.stone}`,
                    padding: '22px 34px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    boxShadow: isSupportRow ? dynamicContactShadow(14, 0, 'saffron') : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                      <span style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 600, color: COLORS.charcoal }}>
                        {row.label}
                      </span>
                      {row.badge && (
                        <span
                          style={{
                            fontFamily: FONTS.sans,
                            fontSize: 28,
                            fontWeight: 700,
                            color: COLORS.saffronDeep,
                            backgroundColor: COLORS.saffronWash,
                            border: `1.5px solid ${COLORS.saffron}`,
                            padding: '6px 22px',
                            borderRadius: 999,
                          }}
                        >
                          {row.badge}
                        </span>
                      )}
                    </div>
                    <span style={{ fontFamily: FONTS.serif, fontSize: 38, fontWeight: 500, color: COLORS.charcoal }}>
                      {displayCount}
                    </span>
                  </div>

                  {/* Smooth Horizontal Bar */}
                  <div
                    style={{
                      height: 18,
                      borderRadius: 999,
                      backgroundColor: COLORS.sand,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${row.pct * grow}%`,
                        height: '100%',
                        borderRadius: 999,
                        backgroundColor: isSupportRow ? COLORS.saffron : COLORS.olive,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2: Focused Kind Outreach Card ("GENTLE REMINDER DUE") */}
      {p2Enter > 0.01 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 20,
            opacity: p2Enter,
          }}
        >
          <FloatingSurface
            width={1440}
            height={560}
            rotateY={3}
            rotateX={1.8}
            scale={interpolate(p2Enter, [0, 1], [0.95, 1])}
            liftPx={22}
            tint="saffron"
            borderColor={COLORS.saffron}
            background={COLORS.creamPure}
          >
            <div
              style={{
                padding: '54px 64px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1,
                gap: 28,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: COLORS.saffronDeep,
                    backgroundColor: COLORS.saffronWash,
                    padding: '10px 26px',
                    borderRadius: 999,
                  }}
                >
                  GENTLE REMINDER DUE
                </span>
                <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.muted }}>
                  Clinic care team
                </span>
              </div>

              <div>
                <div style={{ fontFamily: FONTS.serif, fontSize: 66, fontWeight: 500, color: COLORS.charcoal }}>
                  Meenakshi Devi
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 34, color: COLORS.muted, marginTop: 14 }}>
                  Report not yet uploaded · Lab visit completed two days ago
                </div>
              </div>

              <div style={{ display: 'flex', gap: 26, alignItems: 'center' }}>
                <div
                  style={{
                    borderRadius: 999,
                    backgroundColor: frame >= tPress ? COLORS.oliveDark : COLORS.olive,
                    color: COLORS.cream,
                    padding: '22px 44px',
                    fontFamily: FONTS.sans,
                    fontSize: 32,
                    fontWeight: 700,
                    transform: `scale(${btnPress})`,
                    boxShadow: dynamicContactShadow(14, 0, 'olive'),
                  }}
                >
                  {frame >= tPress + 18 ? 'Reminder sent' : 'Send reminder'}
                </div>

                <div
                  style={{
                    borderRadius: 999,
                    backgroundColor: COLORS.cream,
                    border: `2.5px solid ${COLORS.olive}`,
                    color: COLORS.olive,
                    padding: '22px 44px',
                    fontFamily: FONTS.sans,
                    fontSize: 32,
                    fontWeight: 700,
                  }}
                >
                  Offer a call
                </div>
              </div>
            </div>
          </FloatingSurface>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
