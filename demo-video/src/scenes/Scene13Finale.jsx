import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, SAFE } from '../theme';
import { SceneStage, LightSweep } from '../components/FilmSurface';
import { MaskedWords } from '../components/KineticText';
import { CareBridgeLogoMark } from '../components/DeviceMockups';
import VoiceRibbon from '../components/VoiceRibbon';

/**
 * Scene 13 (Finale): Soft audio-reactive olive ribbon resolves into the CareBridge emblem.
 * Holds logo + tagline serenely for >= 3 full seconds, then gently fades to cream (#F6F1E4).
 */
export default function Scene13Finale({ scene }) {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;

  // Ribbon glides smoothly into the emblem center
  const ribbonFade = interpolate(frame, [26, 76], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });
  const ribbonScaleX = interpolate(frame, [8, 72], [1, 0.12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  const logoDraw = interpolate(frame, [26, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  // Gentle fade to pure cream over the final 42 frames (0.7s), preserving > 3.5s calm hold
  const finalFade = interpolate(frame, [dur - 42, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sand" shapePos="center" driftFrom={1.0} driftTo={1.018}>
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: 60,
          opacity: finalFade,
        }}
      >
        {/* Converging Audio-Reactive Olive Waveform */}
        <div
          style={{
            position: 'absolute',
            opacity: ribbonFade,
            transform: `translate3d(0, -82px, 0) scaleX(${ribbonScaleX})`,
          }}
        >
          <VoiceRibbon
            audioFile={scene.audioFile}
            leadInSec={scene.leadInSec}
            width={1420}
            height={140}
            strokeWidth={3.6}
          />
        </div>

        {/* Resolved Logo Mark + Wordmark + Tagline */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
            padding: '24px 56px',
            transform: 'translate3d(0, -18px, 0)',
          }}
        >
          <div
            style={{
              opacity: interpolate(logoDraw, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' }),
              transform: `scale(${interpolate(logoDraw, [0, 1], [0.82, 1])})`,
            }}
          >
            <CareBridgeLogoMark size={108} progress={logoDraw} />
          </div>

          <MaskedWords
            text="CareBridge"
            startFrame={42}
            staggerFrames={5}
            wordDuration={36}
            fontSize={114}
            align="center"
            color={COLORS.charcoal}
          />

          <MaskedWords
            text="Just say what’s wrong."
            startFrame={64}
            staggerFrames={5}
            wordDuration={34}
            fontSize={48}
            align="center"
            color={COLORS.olive}
            style={{ fontStyle: 'italic' }}
          />

          <LightSweep startFrame={105} duration={78} opacity={0.34} borderRadius={28} />
        </div>
      </AbsoluteFill>
    </SceneStage>
  );
}
