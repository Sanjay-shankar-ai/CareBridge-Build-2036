import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, SPRING_CALM } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { MicGlyph } from '../components/DeviceMockups';
import { findPhraseFrame } from '../utils/timing';

const STEPS = [
  {
    num: '01',
    title: 'Search',
    formLine: 'Specialty · Clinic distance · Language',
    keyword: 'searching',
  },
  {
    num: '02',
    title: 'Compare',
    formLine: 'Consultation fee · Available slots · Timing',
    keyword: 'comparing',
  },
  {
    num: '03',
    title: 'Book',
    formLine: 'Patient details · Slot selection · OTP',
    keyword: 'booking',
  },
  {
    num: '04',
    title: 'Test',
    formLine: 'Lab order · Fasting window · Prep notes',
    keyword: 'remembering',
  },
  {
    num: '05',
    title: 'Upload',
    formLine: 'Scan PDF · Attach pages · Match visit',
    keyword: 'uploading',
  },
  {
    num: '06',
    title: 'Understand',
    formLine: 'Reference ranges · Units · Next steps',
    keyword: 'making',
  },
];

/**
 * Scene 2: "Six steps. A lot to carry."
 * Six large, crisp step cards slide cleanly along a horizontal track one at a time in sync
 * with the voiceover (with subtle motion blur), then merge smoothly toward the olive mic orb
 * to set up the shared-element transition into Scene 3.
 */
export default function Scene02Problem({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  // Sync step reveals & track glide directly to spoken keywords
  const stepFrames = STEPS.map((step, idx) =>
    findPhraseFrame(scene.words, step.keyword, 130 + idx * 72, fps, -8)
  );
  const tMerge = findPhraseFrame(scene.words, 'especially', Math.round(dur * 0.78), fps, 10);

  // Determine active step index along track
  let activeStep = 0;
  for (let i = 0; i < stepFrames.length; i += 1) {
    if (frame >= stepFrames[i]) activeStep = i;
  }

  // Smooth eased per-step glide so each card rests dead-center while spoken
  const cardPitch = 584; // 540px card + 44px gap
  let trackIndex = 0;
  for (let i = 1; i < stepFrames.length; i += 1) {
    trackIndex += interpolate(frame, [stepFrames[i] - 4, stepFrames[i] + 22], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_ENTER,
    });
  }
  const trackX = -(trackIndex * cardPitch);

  // End-of-scene convergence: all six cards softly merge inward toward the central olive mic orb
  const mergeP = interpolate(frame, [tMerge, Math.min(dur - 18, tMerge + 78)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const headlineExit = interpolate(frame, [tMerge - 6, tMerge + 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  const micScale = spring({
    frame: Math.max(0, frame - (tMerge + 26)),
    fps,
    config: SPRING_CALM,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sand" shapePos="topLeft" driftFrom={1.0} driftTo={1.02}>
      {/* Top Editorial Header */}
      <div
        style={{
          position: 'absolute',
          top: SAFE.top,
          left: SAFE.x,
          right: SAFE.x,
          opacity: headlineExit,
          transform: `translate3d(0, ${interpolate(headlineExit, [0, 1], [-18, 0])}px, 0)`,
        }}
      >
        <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28} style={{ marginBottom: 14 }}>
          EVERY VISIT TODAY
        </Eyebrow>
        <MaskedWords
          text="Six steps. A lot to carry."
          highlightWords={['carry']}
          italicWords={['carry']}
          startFrame={12}
          staggerFrames={4}
          wordDuration={30}
          fontSize={78}
          color={COLORS.charcoal}
        />
      </div>

      {/* Horizontal Sliding Step Cards Track with Subtle Motion Blur */}
      <CameraMotionBlur shutterAngle={95} samples={2}>
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: 58,
            paddingBottom: SAFE.bottomCaptionClearance - 20,
          }}
        >
          <div style={{ position: 'relative', width: 540, height: 356 }}>
            {STEPS.map((step, idx) => {
              const enterF = Math.max(24, stepFrames[idx] - 18);
              const enterP = interpolate(frame, [enterF, enterF + 34], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: EASE_ENTER,
              });

              const baseX = idx * cardPitch + trackX;
              const mergedX = interpolate(mergeP, [0, 1], [baseX, 0]);
              const mergedScale = interpolate(mergeP, [0, 1], [idx === activeStep ? 1.02 : 0.94, 0.24]);
              const cardOpacity =
                enterP *
                interpolate(mergeP, [0, 0.72, 1], [idx === activeStep ? 1 : 0.56, 0.45, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });

              const isFocused = idx === activeStep && mergeP < 0.3;
              const tiltY = interpolate(baseX, [-600, 0, 600], [5, 0, -5], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });

              return (
                <div
                  key={step.num}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 30,
                    backgroundColor: isFocused ? COLORS.creamPure : COLORS.sandSoft,
                    border: `2px solid ${isFocused ? COLORS.olive : COLORS.stone}`,
                    padding: '38px 42px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: cardOpacity,
                    boxShadow: dynamicContactShadow(isFocused ? 18 : 6, tiltY, isFocused ? 'olive' : 'charcoal'),
                    transform: `perspective(1600px) translate3d(${mergedX}px, ${interpolate(
                      enterP,
                      [0, 1],
                      [36, 0]
                    )}px, 0) rotateY(${tiltY * (1 - mergeP)}deg) scale(${mergedScale})`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        color: isFocused ? COLORS.olive : COLORS.muted,
                      }}
                    >
                      STEP {step.num}
                    </span>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        backgroundColor: isFocused ? COLORS.saffron : COLORS.stone,
                      }}
                    />
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.serif,
                        fontSize: 58,
                        fontWeight: 500,
                        lineHeight: 1.08,
                        letterSpacing: '-0.02em',
                        color: COLORS.charcoal,
                        marginBottom: 18,
                      }}
                    >
                      {step.title}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 500,
                        lineHeight: 1.32,
                        color: COLORS.muted,
                        padding: '14px 20px',
                        borderRadius: 16,
                        backgroundColor: COLORS.cream,
                        border: `1px solid ${COLORS.stone}`,
                      }}
                    >
                      {step.formLine}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </CameraMotionBlur>

      {/* Step Counter Dots (Safe Margin Bottom-Top Above Captions) */}
      <div
        style={{
          position: 'absolute',
          bottom: 204,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 16,
          opacity: 1 - mergeP,
        }}
      >
        {STEPS.map((s, idx) => (
          <div
            key={s.num}
            style={{
              width: idx === activeStep ? 44 : 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: idx <= activeStep ? COLORS.olive : COLORS.stone,
            }}
          />
        ))}
      </div>

      {/* Central Olive Mic Orb emerging as all six cards merge inward (shared element into Scene 3) */}
      {mergeP > 0.15 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: SAFE.bottomCaptionClearance - 40,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: 148,
              height: 148,
              borderRadius: 999,
              backgroundColor: COLORS.olive,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: dynamicContactShadow(24, 0, 'olive'),
              transform: `scale(${interpolate(micScale, [0, 1], [0.55, 1])})`,
              opacity: interpolate(mergeP, [0.15, 0.6], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <MicGlyph size={58} color={COLORS.cream} />
          </div>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
