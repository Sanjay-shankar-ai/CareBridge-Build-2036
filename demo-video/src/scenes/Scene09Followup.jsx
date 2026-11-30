import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, SPRING_UI } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const CHECKINS = [
  { text: 'Did you do the test?', keyword: 'test' },
  { text: 'Did you upload the report?', keyword: 'upload' },
  { text: 'Did you take your medicine?', keyword: 'medicine' },
];

const LADDER = [
  { num: '01', label: 'Gentle voice prompt', sub: 'Soft check-in inside CareBridge', keyword: 'reaches' },
  { num: '02', label: 'Voice call', sub: 'Calm automated call in her language', keyword: 'call' },
  { num: '03', label: 'Message', sub: 'Simple reminder with one-tap reply', keyword: 'message' },
  { num: '04', label: 'Family member (with consent)', sub: 'Notifies a trusted relative to help', keyword: 'family' },
];

/**
 * Scene 9: Large type, one idea per frame.
 * Phase 1: Three gentle follow-up check-in prompts reveal cleanly in sync with narration.
 * Phase 2: Clean transition into the 4-step reaching-out ladder lighting each step in sync with the voice.
 */
export default function Scene09Followup({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const checkinFrames = CHECKINS.map((c, idx) =>
    findPhraseFrame(scene.words, c.keyword, 95 + idx * 80, fps, -10)
  );
  const tLadder = findPhraseFrame(scene.words, 'no reply', Math.round(dur * 0.48), fps, -16);
  const ladderFrames = [
    tLadder + 16,
    findPhraseFrame(scene.words, 'voice call', tLadder + 90, fps, -8),
    findPhraseFrame(scene.words, 'message', tLadder + 150, fps, -8),
    findPhraseFrame(scene.words, 'family', tLadder + 210, fps, -8),
  ];

  const p1Exit = interpolate(frame, [tLadder - 8, tLadder + 24], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });
  const p2Enter = interpolate(frame, [tLadder + 10, tLadder + 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  let activeStep = -1;
  for (let i = 0; i < ladderFrames.length; i += 1) {
    if (frame >= ladderFrames[i]) activeStep = i;
  }

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="bottomRight" driftFrom={1.0} driftTo={1.022}>
      {/* PHASE 1: Gentle Check-in Questions */}
      {p1Exit > 0.01 && (
        <AbsoluteFill
          style={{
            paddingTop: SAFE.top,
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 28,
            opacity: p1Exit,
          }}
        >
          <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28}>
            GENTLE FOLLOW-UPS
          </Eyebrow>
          <MaskedWords
            text="Staying gently in touch."
            highlightWords={['gently']}
            italicWords={['gently']}
            startFrame={12}
            staggerFrames={4}
            wordDuration={28}
            fontSize={76}
            color={COLORS.charcoal}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 12 }}>
            {CHECKINS.map((c, idx) => {
              const pop = spring({
                frame: Math.max(0, frame - checkinFrames[idx]),
                fps,
                config: SPRING_UI,
              });
              return (
                <div
                  key={c.text}
                  style={{
                    borderRadius: 28,
                    backgroundColor: COLORS.creamPure,
                    border: `2px solid ${COLORS.stone}`,
                    padding: '28px 40px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 26,
                    opacity: pop,
                    boxShadow: dynamicContactShadow(12, 0, 'charcoal'),
                    transform: `translate3d(0, ${interpolate(pop, [0, 1], [24, 0])}px, 0)`,
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 999,
                      backgroundColor: COLORS.sageWash,
                      border: `2px solid ${COLORS.olive}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke={COLORS.olive}
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span style={{ fontFamily: FONTS.serif, fontSize: 46, fontWeight: 500, color: COLORS.charcoal }}>
                    {c.text}
                  </span>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2: 4-Step Reaching-Out Ladder Lighting Up in Sync with Voice */}
      {p2Enter > 0.01 && (
        <AbsoluteFill
          style={{
            paddingTop: SAFE.top,
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 22,
            opacity: p2Enter,
          }}
        >
          <div>
            <Eyebrow startFrame={tLadder + 10} color={COLORS.olive} fontSize={28} style={{ marginBottom: 8 }}>
              IF THERE’S NO REPLY
            </Eyebrow>
            <div style={{ fontFamily: FONTS.serif, fontSize: 72, fontWeight: 500, color: COLORS.charcoal, lineHeight: 1.06 }}>
              CareBridge reaches out in more ways
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1, justifyContent: 'center' }}>
            {LADDER.map((step, idx) => {
              const isLit = idx <= activeStep;
              const isCurrent = idx === activeStep;
              const litSpring = spring({
                frame: Math.max(0, frame - ladderFrames[idx]),
                fps,
                config: SPRING_UI,
              });
              const isConsentStep = idx === 3;

              return (
                <div
                  key={step.num}
                  style={{
                    borderRadius: 26,
                    backgroundColor: isCurrent
                      ? COLORS.creamPure
                      : isLit
                      ? COLORS.sageWash
                      : COLORS.sandSoft,
                    border: `2.5px solid ${
                      isCurrent
                        ? isConsentStep
                          ? COLORS.saffron
                          : COLORS.olive
                        : isLit
                        ? COLORS.sage
                        : COLORS.stone
                    }`,
                    padding: '24px 38px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 28,
                    boxShadow: isCurrent
                      ? dynamicContactShadow(16, 0, isConsentStep ? 'saffron' : 'olive')
                      : 'none',
                    transform: `translate3d(${isCurrent ? interpolate(litSpring, [0, 1], [0, 12]) : 0}px, 0, 0)`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 700,
                        color: isLit ? COLORS.cream : COLORS.muted,
                        backgroundColor: isLit
                          ? isConsentStep && isCurrent
                            ? COLORS.saffron
                            : COLORS.olive
                          : COLORS.sand,
                        width: 58,
                        height: 58,
                        borderRadius: 999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {step.num}
                    </span>
                    <div>
                      <div style={{ fontFamily: FONTS.serif, fontSize: 40, fontWeight: 500, color: COLORS.charcoal }}>
                        {step.label}
                      </div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 28,
                      fontWeight: 500,
                      color: isLit ? COLORS.charcoal : COLORS.muted,
                    }}
                  >
                    {step.sub}
                  </span>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
