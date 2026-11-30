import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, EASE_ENTER, FONTS, SAFE, SPRING_CALM } from '../theme';
import { SceneStage, dynamicContactShadow } from '../components/FilmSurface';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import { MicGlyph } from '../components/DeviceMockups';
import VoiceRibbon from '../components/VoiceRibbon';

/**
 * Scene 3: Shared-element continuation from Scene 2's converging mic orb.
 * The orb expands calmly into ONE large chat bubble with a mic (>= 40px text)
 * under the headline "One conversation. Your own language."
 */
export default function Scene03Collapse({ scene }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = scene.durationInFrames;

  // Shared-element expansion from central 148px orb -> full 1380px single chat bubble
  const expandP = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: SPRING_CALM,
  });

  const bubbleWidth = interpolate(expandP, [0, 1], [180, 1400]);
  const bubbleRadius = interpolate(expandP, [0, 1], [90, 42]);
  const contentOpacity = interpolate(expandP, [0.45, 0.92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const tiltY = interpolate(expandP, [0, 1], [5, 0]);

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="center" driftFrom={1.0} driftTo={1.024}>
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: SAFE.bottomCaptionClearance - 20,
          gap: 36,
        }}
      >
        {/* Editorial Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <Eyebrow startFrame={16} color={COLORS.olive} fontSize={28}>
            INTRODUCING CAREBRIDGE
          </Eyebrow>
          <MaskedWords
            text="One conversation. Your own language."
            highlightWords={['language']}
            italicWords={['language']}
            startFrame={22}
            staggerFrames={4}
            wordDuration={32}
            fontSize={80}
            align="center"
            color={COLORS.charcoal}
          />
        </div>

        {/* Single Large Chat Bubble with Olive Mic (shared element expanded from Scene 2) */}
        <div
          style={{
            width: bubbleWidth,
            minHeight: 204,
            borderRadius: bubbleRadius,
            backgroundColor: COLORS.creamPure,
            border: `2px solid ${COLORS.stone}`,
            boxShadow: dynamicContactShadow(22, tiltY, 'olive'),
            padding: '32px 40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 36,
            transform: `perspective(1800px) rotateY(${tiltY}deg)`,
          }}
        >
          {/* Left: Prompt text >= 42px */}
          <div
            style={{
              flex: 1,
              opacity: contentOpacity,
              transform: `translate3d(${interpolate(contentOpacity, [0, 1], [24, 0])}px, 0, 0)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.serif,
                fontSize: 46,
                fontWeight: 500,
                lineHeight: 1.18,
                color: COLORS.charcoal,
              }}
            >
              “Just tell me what’s been bothering you.”
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                flexWrap: 'wrap',
              }}
            >
              {['தமிழ்', 'हिन्दी', 'తెలుగు', 'Your choice of language'].map((lang, idx) => (
                <span
                  key={lang}
                  style={{
                    fontFamily: idx === 0 ? FONTS.tamil : idx === 1 ? FONTS.hindi : FONTS.sans,
                    fontSize: 28,
                    fontWeight: 600,
                    color: idx === 3 ? COLORS.olive : COLORS.charcoal,
                    backgroundColor: idx === 3 ? COLORS.sageWash : COLORS.sandSoft,
                    padding: '6px 20px',
                    borderRadius: 999,
                  }}
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>

          {/* Right: Shared Olive Mic Button */}
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: 999,
              backgroundColor: COLORS.olive,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: dynamicContactShadow(16, 0, 'olive'),
            }}
          >
            <MicGlyph size={48} color={COLORS.cream} />
          </div>
        </div>

        {/* Audio-reactive ribbon breathing gently below */}
        <div style={{ opacity: contentOpacity }}>
          <VoiceRibbon
            audioFile={scene.audioFile}
            leadInSec={scene.leadInSec}
            width={1180}
            height={82}
            strokeWidth={3.2}
          />
        </div>
      </AbsoluteFill>
    </SceneStage>
  );
}
