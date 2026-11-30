import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS, SAFE, SPRING_CALM, SPRING_UI } from '../theme';
import { SceneStage, LightSweep, dynamicContactShadow } from '../components/FilmSurface';
import { MaskedWords } from '../components/KineticText';
import { findPhraseFrame } from '../utils/timing';

const OPTIONS = [
  {
    id: 1,
    tag: 'Earliest slot',
    doctor: 'Dr. Karthik Rao',
    slot: 'Today, 4:30 PM',
    fee: '₹400',
    keyword: 'earliest',
  },
  {
    id: 2,
    tag: 'Best fit',
    doctor: 'Dr. Ananya Menon',
    slot: 'Tomorrow, 10:00 AM',
    fee: '₹500',
    keyword: 'best',
  },
  {
    id: 3,
    tag: 'Lowest cost',
    doctor: 'Dr. Priya Nair',
    slot: 'Tomorrow, 11:30 AM',
    fee: '₹250',
    keyword: 'lowest',
  },
  {
    id: 4,
    tag: 'Your doctor',
    doctor: 'Dr. Ramesh Iyer',
    slot: 'Thu, 9:30 AM',
    fee: '₹500',
    keyword: 'own',
  },
];

/**
 * Scene 5: Headline "Four clear options. Read aloud."
 * All FOUR option cards visible together in a crisp 2x2 grid, highlighting sequentially
 * in sync with narration. Then #2 lifts forward -> Yes/No confirmation -> "Booked" card with light sweep.
 */
export default function Scene05Options({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  const optFrames = OPTIONS.map((opt, i) =>
    findPhraseFrame(scene.words, opt.keyword, 95 + i * 70, fps, -6)
  );
  const tSecondOne = findPhraseFrame(scene.words, 'second', Math.round(dur * 0.48), fps, -6);
  const tConfirm = findPhraseFrame(scene.words, 'confirm', Math.round(dur * 0.62), fps, -18);
  const tYes = findPhraseFrame(scene.words, 'yes', Math.round(dur * 0.72), fps, -6);
  const tBooked = findPhraseFrame(scene.words, 'booked', Math.round(dur * 0.78), fps, -10);

  // Active narration card during 2x2 grid walkthrough
  let activeGridIdx = -1;
  for (let i = 0; i < optFrames.length; i += 1) {
    if (frame >= optFrames[i]) activeGridIdx = i;
  }
  if (frame >= tSecondOne) activeGridIdx = 1;

  // Phase transitions (zero ghost pile — previous view exits cleanly)
  const focusP = interpolate(frame, [tSecondOne, tSecondOne + 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const confirmIn = spring({
    frame: Math.max(0, frame - tConfirm),
    fps,
    config: SPRING_UI,
  });

  const yesPress = interpolate(frame, [tYes, tYes + 10, tYes + 24], [1, 0.94, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const bookedP = spring({
    frame: Math.max(0, frame - tBooked),
    fps,
    config: SPRING_CALM,
  });

  const gridPhaseOut = interpolate(frame, [tBooked - 10, tBooked + 20], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="bottomRight" driftFrom={1.0} driftTo={1.022}>
      {/* Top Headline (visible cleanly during 2x2 options + confirmation) */}
      <div
        style={{
          position: 'absolute',
          top: SAFE.top,
          left: SAFE.x,
          right: SAFE.x,
          opacity: gridPhaseOut,
        }}
      >
        <MaskedWords
          text="Four clear options. Read aloud."
          highlightWords={['Read', 'aloud']}
          italicWords={['Read', 'aloud']}
          startFrame={6}
          staggerFrames={4}
          wordDuration={30}
          fontSize={72}
          color={COLORS.charcoal}
        />
      </div>

      {/* PHASE 1: Crisp 2x2 Grid showing all FOUR option cards together inside safe margins */}
      {focusP < 0.99 && (
        <div
          style={{
            position: 'absolute',
            top: 192,
            left: SAFE.x,
            right: SAFE.x,
            bottom: SAFE.bottomCaptionClearance + 22,
            opacity: 1 - focusP,
            transform: `scale(${interpolate(focusP, [0, 1], [1, 0.96])})`,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gridTemplateRows: '1fr 1fr',
              gap: 28,
              width: '100%',
              height: '100%',
            }}
          >
            {OPTIONS.map((opt, idx) => {
              const enter = interpolate(frame, [16 + idx * 6, 46 + idx * 6], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: EASE_ENTER,
              });
              const isHighlighted = idx === activeGridIdx;
              const lift = isHighlighted ? 16 : 6;
              const tiltY = idx % 2 === 0 ? 2.5 : -2.5;

              return (
                <div
                  key={opt.id}
                  style={{
                    borderRadius: 28,
                    backgroundColor: isHighlighted ? COLORS.creamPure : COLORS.sandSoft,
                    border: `2.5px solid ${isHighlighted ? COLORS.olive : COLORS.stone}`,
                    padding: '28px 36px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: enter,
                    boxShadow: dynamicContactShadow(lift, tiltY, isHighlighted ? 'olive' : 'charcoal'),
                    transform: `perspective(1800px) translate3d(0, ${
                      interpolate(enter, [0, 1], [24, 0]) - (isHighlighted ? 5 : 0)
                    }px, 0) rotateY(${tiltY}deg) scale(${isHighlighted ? 1.015 : 1})`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 28,
                        fontWeight: 700,
                        color: isHighlighted ? COLORS.cream : COLORS.olive,
                        backgroundColor: isHighlighted ? COLORS.olive : COLORS.sageWash,
                        padding: '8px 22px',
                        borderRadius: 999,
                      }}
                    >
                      {opt.id} · {opt.tag}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 32,
                        fontWeight: 700,
                        color: COLORS.charcoal,
                      }}
                    >
                      {opt.fee}
                    </span>
                  </div>

                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.serif,
                        fontSize: 44,
                        fontWeight: 500,
                        color: COLORS.charcoal,
                        lineHeight: 1.15,
                        marginBottom: 8,
                      }}
                    >
                      {opt.doctor}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 30,
                        fontWeight: 500,
                        color: COLORS.muted,
                      }}
                    >
                      {opt.slot}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 2: Chosen Card #2 lifts forward + Voice Yes/No Confirmation */}
      {focusP > 0.02 && gridPhaseOut > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: 192,
            left: SAFE.x,
            right: SAFE.x,
            bottom: SAFE.bottomCaptionClearance + 22,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 42,
            opacity: focusP * gridPhaseOut,
          }}
        >
          {/* Lifted Card #2 */}
          <div
            style={{
              width: 780,
              borderRadius: 32,
              backgroundColor: COLORS.creamPure,
              border: `3px solid ${COLORS.olive}`,
              padding: '44px 48px',
              boxShadow: dynamicContactShadow(24, 3.5, 'olive'),
              transform: `perspective(1800px) rotateY(3.5deg) scale(${interpolate(focusP, [0, 1], [0.9, 1])})`,
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 28,
                  fontWeight: 700,
                  color: COLORS.cream,
                  backgroundColor: COLORS.olive,
                  padding: '10px 26px',
                  borderRadius: 999,
                }}
              >
                2 · Best fit · Selected
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 36, fontWeight: 700, color: COLORS.charcoal }}>
                ₹500
              </span>
            </div>
            <div style={{ fontFamily: FONTS.serif, fontSize: 56, fontWeight: 500, color: COLORS.charcoal }}>
              Dr. Ananya Menon
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 500, color: COLORS.muted }}>
              General Medicine · Tomorrow, 10:00 AM
            </div>
          </div>

          {/* Voice Confirmation Yes/No Card */}
          {frame >= tConfirm - 4 && (
            <div
              style={{
                width: 680,
                borderRadius: 32,
                backgroundColor: COLORS.sandSoft,
                border: `2px solid ${COLORS.stone}`,
                padding: '44px 48px',
                boxShadow: dynamicContactShadow(18, -3.5, 'charcoal'),
                opacity: confirmIn,
                transform: `perspective(1800px) rotateY(-3.5deg) translate3d(${interpolate(
                  confirmIn,
                  [0, 1],
                  [48, 0]
                )}px, 0, 0)`,
                display: 'flex',
                flexDirection: 'column',
                gap: 32,
              }}
            >
              <div style={{ fontFamily: FONTS.serif, fontSize: 48, fontWeight: 500, color: COLORS.charcoal }}>
                Should I confirm this appointment?
              </div>

              <div style={{ display: 'flex', gap: 24 }}>
                <div
                  style={{
                    flex: 1,
                    borderRadius: 999,
                    backgroundColor: frame >= tYes ? COLORS.oliveDark : COLORS.olive,
                    color: COLORS.cream,
                    padding: '22px 32px',
                    textAlign: 'center',
                    fontFamily: FONTS.sans,
                    fontSize: 34,
                    fontWeight: 700,
                    transform: `scale(${yesPress})`,
                    boxShadow: dynamicContactShadow(12, 0, 'olive'),
                  }}
                >
                  Yes, confirm
                </div>
                <div
                  style={{
                    flex: 0.75,
                    borderRadius: 999,
                    backgroundColor: COLORS.cream,
                    border: `2px solid ${COLORS.stone}`,
                    color: COLORS.muted,
                    padding: '22px 32px',
                    textAlign: 'center',
                    fontFamily: FONTS.sans,
                    fontSize: 34,
                    fontWeight: 600,
                  }}
                >
                  No
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PHASE 3: Resolved Serene "Booked" Card with Subtle Warm Light Sweep */}
      {frame >= tBooked - 4 && (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingLeft: SAFE.x,
            paddingRight: SAFE.x,
            paddingBottom: SAFE.bottomCaptionClearance - 20,
            opacity: bookedP,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1120,
              borderRadius: 36,
              backgroundColor: COLORS.creamPure,
              border: `2.5px solid ${COLORS.olive}`,
              padding: '60px 68px',
              boxShadow: dynamicContactShadow(26, 0, 'olive'),
              transform: `scale(${interpolate(bookedP, [0, 1], [0.92, 1])})`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 24,
            }}
          >
            <LightSweep startFrame={tBooked + 12} duration={68} opacity={0.42} borderRadius={36} />

            {/* Crisp Olive Check Emblem */}
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 999,
                backgroundColor: COLORS.olive,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke={COLORS.cream}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div
              style={{
                fontFamily: FONTS.serif,
                fontSize: 84,
                fontWeight: 500,
                color: COLORS.charcoal,
                lineHeight: 1.05,
              }}
            >
              Booked
            </div>

            <div style={{ fontFamily: FONTS.sans, fontSize: 36, fontWeight: 600, color: COLORS.charcoal }}>
              Dr. Ananya Menon · Tomorrow, 10:00 AM
            </div>

            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 28,
                fontWeight: 600,
                color: COLORS.olive,
                backgroundColor: COLORS.sageWash,
                padding: '10px 28px',
                borderRadius: 999,
              }}
            >
              Confirmed by voice first
            </div>
          </div>
        </AbsoluteFill>
      )}
    </SceneStage>
  );
}
