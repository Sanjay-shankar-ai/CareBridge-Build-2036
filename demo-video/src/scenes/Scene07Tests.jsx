import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, SPRING_UI, rackFocusBlur } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { FloatingSurface } from '../components/DeviceMockups';
import { Eyebrow } from '../components/KineticText';
import VoiceRibbon from '../components/VoiceRibbon';
import { findPhraseFrame } from '../utils/timing';

/**
 * Scene 7: Morphing single-focus sequence:
 * 1) Test order card -> 2) "Why this test" spoken bubble -> 3) Nearby labs list -> 4) Fasting reminder.
 */
export default function Scene07Tests({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const tWhy = findPhraseFrame(scene.words, 'simple', Math.round(dur * 0.24), fps, -12);
  const tLabs = findPhraseFrame(scene.words, 'nearby', Math.round(dur * 0.48), fps, -12);
  const tFast = findPhraseFrame(scene.words, 'reminder', Math.round(dur * 0.72), fps, -12);

  const stageOpacity = (start, end) => {
    const enter = interpolate(frame, [start, start + 28], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_ENTER,
    });
    const exit =
      end === null
        ? 1
        : interpolate(frame, [end - 8, end + 16], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE_EXIT,
          });
    return Math.min(enter, exit);
  };

  const op1 = stageOpacity(4, tWhy);
  const op2 = stageOpacity(tWhy, tLabs);
  const op3 = stageOpacity(tLabs, tFast);
  const op4 = stageOpacity(tFast, null);

  const labPick = spring({
    frame: Math.max(0, frame - (tLabs + 48)),
    fps,
    config: SPRING_UI,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="topRight" driftFrom={1.0} driftTo={1.024}>
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: SAFE.bottomCaptionClearance - 24,
        }}
      >
        {/* STEP 1: Test Order Card */}
        {op1 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              opacity: op1,
              filter: rackFocusBlur(frame, 4, 24, 6, 0) > 0.2 ? `blur(${rackFocusBlur(frame, 4, 24, 6, 0)}px)` : 'none',
            }}
          >
            <FloatingSurface width={1360} height={470} rotateY={-3.5} rotateX={2} liftPx={18} tint="olive">
              <div
                style={{
                  padding: '54px 62px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28}>
                    NEW TEST ORDER
                  </Eyebrow>
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 28,
                      fontWeight: 600,
                      color: COLORS.olive,
                      backgroundColor: COLORS.sageWash,
                      padding: '8px 24px',
                      borderRadius: 999,
                    }}
                  >
                    Dr. Ananya Menon
                  </span>
                </div>

                <div>
                  <div style={{ fontFamily: FONTS.serif, fontSize: 68, fontWeight: 500, color: COLORS.charcoal }}>
                    Complete Blood Count &amp; Fasting Sugar
                  </div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 32, color: COLORS.muted, marginTop: 18 }}>
                    CBC · Hemoglobin · Fasting Blood Glucose
                  </div>
                </div>
              </div>
            </FloatingSurface>
          </div>
        )}

        {/* STEP 2: "Why this test" Plain-Language Spoken Bubble */}
        {op2 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              opacity: op2,
              filter:
                rackFocusBlur(frame, tWhy, 26, 8, 0) > 0.2
                  ? `blur(${rackFocusBlur(frame, tWhy, 26, 8, 0)}px)`
                  : 'none',
            }}
          >
            <FloatingSurface
              width={1420}
              height={500}
              rotateY={3}
              rotateX={2}
              liftPx={20}
              tint="olive"
              background={COLORS.sandSoft}
            >
              <div
                style={{
                  padding: '54px 64px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1,
                  gap: 24,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 28,
                      fontWeight: 700,
                      color: COLORS.olive,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}
                  >
                    WHY THIS TEST MATTERS · READ ALOUD
                  </span>
                  <VoiceRibbon
                    audioFile={scene.audioFile}
                    leadInSec={scene.leadInSec}
                    width={260}
                    height={54}
                    strokeWidth={3.2}
                  />
                </div>

                <div
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 52,
                    fontWeight: 500,
                    lineHeight: 1.24,
                    color: COLORS.charcoal,
                  }}
                >
                  “This checks your iron and morning blood sugar, which often explain feeling dizzy or tired on stairs.”
                </div>
              </div>
            </FloatingSurface>
          </div>
        )}

        {/* STEP 3: Nearby Labs List (Prices & Slots, all >= 28px) */}
        {op3 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              width: 1460,
              opacity: op3,
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
              filter:
                rackFocusBlur(frame, tLabs, 26, 8, 0) > 0.2
                  ? `blur(${rackFocusBlur(frame, tLabs, 26, 8, 0)}px)`
                  : 'none',
            }}
          >
            <Eyebrow startFrame={tLabs} color={COLORS.olive} fontSize={28}>
              NEARBY ACCREDITED LABS
            </Eyebrow>

            {[
              {
                name: 'Prana Diagnostics',
                dist: '1.2 km · Home sample option',
                slot: 'Tomorrow · 7:30 AM',
                price: '₹450',
                selected: true,
              },
              {
                name: 'Surya Path Lab',
                dist: '1.8 km · Walk-in morning slot',
                slot: 'Tomorrow · 8:15 AM',
                price: '₹380',
                selected: false,
              },
            ].map((lab) => {
              const active = lab.selected && labPick > 0.35;
              return (
                <div
                  key={lab.name}
                  style={{
                    borderRadius: 30,
                    backgroundColor: active ? COLORS.creamPure : COLORS.sandSoft,
                    border: `2.5px solid ${active ? COLORS.olive : COLORS.stone}`,
                    padding: '38px 46px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: dynamicContactShadow(active ? 20 : 8, active ? -2.5 : 0, active ? 'olive' : 'charcoal'),
                    transform: `scale(${active ? interpolate(labPick, [0, 1], [1, 1.02]) : 1})`,
                  }}
                >
                  <div>
                    <div style={{ fontFamily: FONTS.serif, fontSize: 48, fontWeight: 500, color: COLORS.charcoal }}>
                      {lab.name}
                    </div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 30, color: COLORS.muted, marginTop: 8 }}>
                      {lab.dist}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 700, color: COLORS.olive }}>
                      {lab.price}
                    </div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.charcoal, marginTop: 6 }}>
                      {lab.slot}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 4: Fasting Preparation Reminder Notification */}
        {op4 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              opacity: op4,
              filter:
                rackFocusBlur(frame, tFast, 26, 8, 0) > 0.2
                  ? `blur(${rackFocusBlur(frame, tFast, 26, 8, 0)}px)`
                  : 'none',
            }}
          >
            <FloatingSurface
              width={1360}
              height={460}
              rotateY={-3}
              rotateX={2}
              liftPx={22}
              tint="saffron"
              borderColor={COLORS.saffron}
              background={COLORS.creamPure}
            >
              <div
                style={{
                  padding: '52px 62px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 28,
                      fontWeight: 700,
                      color: COLORS.saffronDeep,
                      backgroundColor: COLORS.saffronWash,
                      padding: '10px 26px',
                      borderRadius: 999,
                      letterSpacing: '0.06em',
                    }}
                  >
                    PREPARATION REMINDER
                  </span>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.muted }}>
                    Tonight · 9:30 PM
                  </span>
                </div>

                <div>
                  <div style={{ fontFamily: FONTS.serif, fontSize: 66, fontWeight: 500, color: COLORS.charcoal }}>
                    Fast for 8–10 hours before 7:30 AM
                  </div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 34, color: COLORS.muted, marginTop: 16 }}>
                    Plain water is completely fine. Morning medicines can wait until after the test.
                  </div>
                </div>
              </div>
            </FloatingSurface>
          </div>
        )}
      </AbsoluteFill>
    </SceneStage>
  );
}
