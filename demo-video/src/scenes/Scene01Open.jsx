import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { COLORS, EASE_ENTER, SAFE } from '../theme';
import { SceneStage, LightSweep } from '../components/FilmSurface';
import { Eyebrow, MaskedWords } from '../components/KineticText';
import VoiceRibbon from '../components/VoiceRibbon';

/**
 * Scene 1: Opens straight on cream (#F6F1E4) with the first element animating within 10 frames.
 * Headline typography unchanged ("Just say / what's wrong."), paired with audio-reactive olive ribbon
 * and a subtle warm light sweep.
 */
export default function Scene01Open({ scene }) {
  const frame = useCurrentFrame();
  const dur = scene.durationInFrames;

  // First visual element draws immediately from frame 0 (well within 10 frames)
  const ribbonDraw = interpolate(frame, [0, 74], [0.06, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  // Gentle vertical settle as headline enters
  const ribbonY = interpolate(frame, [28, 86], [40, 178], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });

  return (
    <SceneStage durationInFrames={dur} shapeTone="sage" shapePos="topRight" driftFrom={1.0} driftTo={1.028}>
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: SAFE.x,
          paddingRight: SAFE.x,
          paddingBottom: SAFE.bottomCaptionClearance - 40,
        }}
      >
        {/* Audio-reactive living olive voice waveform */}
        <div
          style={{
            position: 'absolute',
            transform: `translate3d(0, ${ribbonY}px, 0)`,
          }}
        >
          <VoiceRibbon
            audioFile={scene.audioFile}
            leadInSec={scene.leadInSec}
            width={1580}
            height={160}
            drawProgress={ribbonDraw}
            color={COLORS.olive}
            secondaryColor={COLORS.sage}
            strokeWidth={3.6}
            amplitudeScale={1.08}
          />
        </div>

        {/* Centered Editorial Title Block (headline typography preserved verbatim) */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            transform: 'translate3d(0, -64px, 0)',
            padding: '16px 36px',
          }}
        >
          <Eyebrow startFrame={4} color={COLORS.olive} fontSize={28} style={{ marginBottom: 18 }}>
            CAREBRIDGE · VOICE-FIRST HEALTHCARE
          </Eyebrow>

          <MaskedWords
            text="Just say"
            startFrame={10}
            staggerFrames={5}
            wordDuration={34}
            fontSize={126}
            align="center"
            color={COLORS.charcoal}
            lineHeight={1.06}
          />
          <MaskedWords
            text="what’s wrong."
            highlightWords={['wrong']}
            italicWords={['wrong']}
            highlightColor={COLORS.olive}
            startFrame={24}
            staggerFrames={5}
            wordDuration={36}
            fontSize={126}
            align="center"
            color={COLORS.charcoal}
            lineHeight={1.06}
          />

          {/* Subtle warm sunlight sweep across the headline reveal */}
          <LightSweep startFrame={72} duration={76} opacity={0.28} borderRadius={24} />
        </div>
      </AbsoluteFill>
    </SceneStage>
  );
}
