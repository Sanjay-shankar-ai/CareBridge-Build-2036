import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, rackFocusBlur } from '../theme';
import { SceneStage } from '../components/FilmSurface';
import { FloatingSurface } from '../components/DeviceMockups';
import { Eyebrow } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const BRIEF_SECTIONS = [
  {
    id: '01',
    tab: 'Symptoms',
    heading: 'Chief complaint',
    body: 'Dizziness since this morning, with noticeable tiredness while climbing stairs. Screened clear for urgent chest pain or breathing trouble.',
    tag: 'Captured in Lakshmi’s voice',
    keyword: 'symptoms',
  },
  {
    id: '02',
    tab: 'History',
    heading: 'Relevant history',
    body: 'Mild iron-deficiency anemia noted six months ago. Blood pressure within usual range. No known drug allergies.',
    tag: 'From prior clinic records',
    keyword: 'history',
  },
  {
    id: '03',
    tab: 'Medicines',
    heading: 'Current medications',
    body: 'Iron & folic acid tablet once daily after lunch — taken occasionally over the past month.',
    tag: 'Verified before visit',
    keyword: 'medicines',
  },
  {
    id: '04',
    tab: 'Questions',
    heading: 'Lakshmi’s own questions',
    body: '“Could my iron level have dipped again? Should I get a fasting blood sugar check this week?”',
    tag: 'Ready for Dr. Ananya Menon',
    keyword: 'questions',
  },
];

/**
 * Scene 6: Doctor's one-page pre-visit brief.
 * Camera zooms into ONE section at a time (complaint, history, medications, patient questions)
 * with rack-focus transitions synced directly to the voiceover.
 */
export default function Scene06DoctorBrief({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const sectionStarts = BRIEF_SECTIONS.map((sec, idx) =>
    findPhraseFrame(scene.words, sec.keyword, 130 + idx * 105, fps, -12)
  );
  // Start Section 1 right from the opening of Scene 6 so frame 15 is already rich & focused
  const starts = [12, sectionStarts[1], sectionStarts[2], sectionStarts[3]];

  let activeIdx = 0;
  for (let i = 0; i < starts.length; i += 1) {
    if (frame >= starts[i]) activeIdx = i;
  }

  return (
    <SceneStage durationInFrames={dur} shapeTone="sand" shapePos="topLeft" driftFrom={1.0} driftTo={1.024}>
      {/* Top Brief Identity + 4-Section Pill Stepper (all >= 28px) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE.top,
          left: SAFE.x,
          right: SAFE.x,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <div>
          <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28}>
            ONE-PAGE PRE-VISIT BRIEF · LAKSHMI N.
          </Eyebrow>
        </div>

        <div style={{ display: 'flex', gap: 14 }}>
          {BRIEF_SECTIONS.map((sec, idx) => {
            const isActive = idx === activeIdx;
            const isPast = idx < activeIdx;
            return (
              <div
                key={sec.id}
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: isActive ? 700 : 500,
                  padding: '8px 22px',
                  borderRadius: 999,
                  backgroundColor: isActive ? COLORS.olive : isPast ? COLORS.sageWash : COLORS.sandSoft,
                  color: isActive ? COLORS.cream : isPast ? COLORS.olive : COLORS.muted,
                  border: `1.5px solid ${isActive ? COLORS.olive : COLORS.stone}`,
                }}
              >
                {sec.tab}
              </div>
            );
          })}
        </div>
      </div>

      {/* Focused Single-Section Zoom Card (one crisp idea per frame, centered cleanly above captions) */}
      <div
        style={{
          position: 'absolute',
          top: 162,
          left: SAFE.x,
          right: SAFE.x,
          bottom: SAFE.bottomCaptionClearance + 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {BRIEF_SECTIONS.map((sec, idx) => {
          const start = starts[idx];
          const end = idx < starts.length - 1 ? starts[idx + 1] : dur + 40;
          const isVisible = frame >= start - 4 && frame <= end + 24;
          if (!isVisible) return null;

          const enterP = interpolate(frame, [start, start + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE_ENTER,
          });
          const exitP =
            idx < starts.length - 1
              ? interpolate(frame, [end - 6, end + 18], [1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: EASE_EXIT,
                })
              : 1;

          const opacity = Math.min(enterP, exitP);
          const blur = rackFocusBlur(frame, start, 28, 8, 0);
          const tiltY = idx % 2 === 0 ? -3.0 : 3.0;

          return (
            <div
              key={sec.id}
              style={{
                position: 'absolute',
                opacity,
                filter: blur > 0.2 ? `blur(${blur}px)` : 'none',
              }}
            >
              <FloatingSurface
                width={1520}
                height={520}
                rotateY={tiltY}
                rotateX={1.8}
                scale={interpolate(enterP, [0, 1], [0.95, 1.015])}
                translateY={interpolate(enterP, [0, 1], [24, 0])}
                liftPx={20}
                tint="olive"
              >
                <div
                  style={{
                    padding: '48px 60px',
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
                        letterSpacing: '0.1em',
                        color: COLORS.olive,
                      }}
                    >
                      SECTION {sec.id} OF 04
                    </span>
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
                      {sec.tag}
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
                        marginBottom: 20,
                      }}
                    >
                      {sec.heading}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 36,
                        fontWeight: 400,
                        lineHeight: 1.4,
                        color: COLORS.charcoal,
                      }}
                    >
                      {sec.body}
                    </div>
                  </div>
                </div>
              </FloatingSurface>
            </div>
          );
        })}
      </div>
    </SceneStage>
  );
}
