import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, SPRING_UI, rackFocusBlur } from '../theme';
import { SceneStage } from '../components/FilmSurface';
import { FloatingSurface, MicGlyph } from '../components/DeviceMockups';
import { Eyebrow } from '../components/KineticText';
import VoiceRibbon from '../components/VoiceRibbon';
import { findPhraseFrame } from '../utils/timing';

const TAMIL_SPEECH = 'காலைல இருந்து தலை சுத்துது, மாடி ஏறினா ரொம்ப சோர்வா இருக்கு.';

/**
 * Scene 4: Camera pushed onto the live composer (never an empty panel).
 * Tamil text types live at 48px with NO translated subtitle, paired with the neutral chip
 * "Tamil (தமிழ்) · detected automatically". Then the symptom summary card slides in with
 * a calm warning-sign check indicator synced to the narration.
 */
export default function Scene04Speak({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const tTypeStart = findPhraseFrame(scene.words, 'tamil', 48, fps, -12);
  const tSummary = findPhraseFrame(scene.words, 'symptom', Math.round(dur * 0.48), fps, -14);
  const tWarn = findPhraseFrame(scene.words, 'warning', Math.round(dur * 0.72), fps, -8);

  // Live Tamil typing progress (grapheme-safe slicing via Array.from)
  const chars = Array.from(TAMIL_SPEECH);
  const typeP = interpolate(frame, [tTypeStart, tTypeStart + 180], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const visibleChars = Math.max(1, Math.round(typeP * chars.length));
  const typedTamil = chars.slice(0, visibleChars).join('');
  const cursorVisible = frame < tSummary && Math.floor(frame / 22) % 2 === 0;

  // Phase transition: Composer exits cleanly left as Symptom Summary card glides into sharp focus
  const summaryPhase = interpolate(frame, [tSummary, tSummary + 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const composerOpacity = interpolate(frame, [tSummary - 6, tSummary + 30], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  const composerBlur = interpolate(frame, [tSummary - 6, tSummary + 28], [0, 8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const summaryBlur = rackFocusBlur(frame, tSummary + 6, 36, 9, 0);

  const warnPop = spring({
    frame: Math.max(0, frame - tWarn),
    fps,
    config: SPRING_UI,
  });

  const chipReveal = interpolate(frame, [tTypeStart + 30, tTypeStart + 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="topRight" driftFrom={1.0} driftTo={1.026}>
      {/* PHASE 1: Pushed-in Close-Up on the Composer (Tamil typing live at 48px) */}
      {composerOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 24,
            opacity: composerOpacity,
            filter: composerBlur > 0.2 ? `blur(${composerBlur}px)` : 'none',
          }}
        >
          <FloatingSurface
            width={1540}
            height={650}
            rotateY={interpolate(frame, [0, tSummary], [-4.5, -1.5], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: EASE_ENTER,
            })}
            rotateX={2.2}
            translateX={interpolate(summaryPhase, [0, 1], [0, -120])}
            liftPx={16}
            tint="olive"
          >
            {/* Top context bar inside CareBridge chat */}
            <div
              style={{
                padding: '32px 48px',
                borderBottom: `1.5px solid ${COLORS.stone}`,
                backgroundColor: COLORS.sandSoft,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 999,
                    backgroundColor: COLORS.olive,
                  }}
                />
                <span style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 600, color: COLORS.charcoal }}>
                  Lakshmi · CareBridge Conversation
                </span>
              </div>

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
                Voice input with Wispr Flow
              </span>
            </div>

            {/* Warm populated assistant message (never an empty chat panel) */}
            <div style={{ padding: '32px 48px 18px', display: 'flex', flexDirection: 'column', gap: 28, flex: 1 }}>
              <div
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: COLORS.sand,
                  borderRadius: '26px 26px 26px 8px',
                  padding: '22px 32px',
                  fontFamily: FONTS.sans,
                  fontSize: 30,
                  fontWeight: 500,
                  color: COLORS.charcoal,
                }}
              >
                I’m listening. Tell me how you’re feeling in your own words.
              </div>

              {/* Active Voice Composer — Tamil typing live at 48px, NO translated subtitle */}
              <div
                style={{
                  flex: 1,
                  borderRadius: 28,
                  backgroundColor: COLORS.cream,
                  border: `2.5px solid ${COLORS.olive}`,
                  padding: '30px 36px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.tamil,
                    fontSize: 48,
                    fontWeight: 500,
                    lineHeight: 1.42,
                    color: COLORS.charcoal,
                    minHeight: 140,
                  }}
                >
                  {typedTamil}
                  {cursorVisible && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 4,
                        height: 46,
                        backgroundColor: COLORS.olive,
                        marginLeft: 8,
                        verticalAlign: 'middle',
                        borderRadius: 2,
                      }}
                    />
                  )}
                </div>

                {/* Bottom row inside composer: Neutral language detection chip + active mic + ribbon */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 24,
                    paddingTop: 18,
                    borderTop: `1px solid ${COLORS.stone}`,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 14,
                      backgroundColor: COLORS.sandSoft,
                      border: `1.5px solid ${COLORS.stone}`,
                      padding: '10px 24px',
                      borderRadius: 999,
                      opacity: chipReveal,
                      transform: `translate3d(0, ${interpolate(chipReveal, [0, 1], [12, 0])}px, 0)`,
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 999,
                        backgroundColor: COLORS.olive,
                      }}
                    />
                    <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 600, color: COLORS.charcoal }}>
                      Tamil (<span style={{ fontFamily: FONTS.tamil }}>தமிழ்</span>) · detected automatically
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                    <VoiceRibbon
                      audioFile={scene.audioFile}
                      leadInSec={scene.leadInSec}
                      width={240}
                      height={54}
                      strokeWidth={3.2}
                    />
                    <div
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 999,
                        backgroundColor: COLORS.olive,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MicGlyph size={34} color={COLORS.cream} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FloatingSurface>
        </AbsoluteFill>
      )}

      {/* PHASE 2: Structured Symptom Summary + Calm Warning-Sign Check */}
      {summaryPhase > 0.01 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 24,
            opacity: summaryPhase,
            filter: summaryBlur > 0.2 ? `blur(${summaryBlur}px)` : 'none',
          }}
        >
          <FloatingSurface
            width={1500}
            height={650}
            rotateY={interpolate(summaryPhase, [0, 1], [5, 2.2])}
            rotateX={2}
            translateX={interpolate(summaryPhase, [0, 1], [110, 0])}
            liftPx={18}
            tint="olive"
          >
            <div
              style={{
                padding: '44px 56px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1,
                gap: 28,
              }}
            >
              <div>
                <Eyebrow startFrame={tSummary + 6} color={COLORS.olive} fontSize={28} style={{ marginBottom: 12 }}>
                  SYMPTOM SUMMARY · READY FOR CARE
                </Eyebrow>
                <div
                  style={{
                    fontFamily: FONTS.serif,
                    fontSize: 60,
                    fontWeight: 500,
                    lineHeight: 1.1,
                    color: COLORS.charcoal,
                  }}
                >
                  Dizziness &amp; fatigue on exertion
                </div>
              </div>

              {/* Clean 3-column structured summary (>= 28px throughout) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 28 }}>
                {[
                  { label: 'ONSET', value: 'Since this morning' },
                  { label: 'TRIGGER', value: 'Climbing stairs' },
                  { label: 'SUGGESTED CARE', value: 'General Medicine' },
                ].map((item) => (
                  <div
                    key={item.label}
                    style={{
                      backgroundColor: COLORS.cream,
                      border: `1.5px solid ${COLORS.stone}`,
                      borderRadius: 24,
                      padding: '26px 30px',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: COLORS.muted,
                        marginBottom: 10,
                      }}
                    >
                      {item.label}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 32,
                        fontWeight: 600,
                        color: COLORS.charcoal,
                      }}
                    >
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Calm Warning-Sign Check indicator synced to narration */}
              <div
                style={{
                  borderRadius: 24,
                  backgroundColor: COLORS.sageWash,
                  border: `2px solid ${COLORS.olive}`,
                  padding: '26px 34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 28,
                  opacity: interpolate(warnPop, [0, 1], [0.25, 1]),
                  transform: `scale(${interpolate(warnPop, [0, 1], [0.96, 1])})`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 999,
                      backgroundColor: COLORS.olive,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 600, color: COLORS.charcoal }}>
                    Warning-sign check: chest pain &amp; trouble breathing screened
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.olive,
                    whiteSpace: 'nowrap',
                  }}
                >
                  Urgent care ready
                </span>
              </div>
            </div>
          </FloatingSurface>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
