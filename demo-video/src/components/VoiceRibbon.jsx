import React from 'react';
import { staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useAudioData, visualizeAudio } from '@remotion/media-utils';
import { COLORS } from '../theme';

function AudioReactiveAmplitude({ audioFile, leadInSec, children }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const src = staticFile(audioFile);
  const audioData = useAudioData(src);

  let energy = 0.2;
  if (audioData) {
    const audioFrame = Math.max(0, Math.round(frame - leadInSec * fps));
    const maxAudioFrame = Math.max(0, Math.floor(audioData.durationInSeconds * fps) - 2);
    if (audioFrame <= maxAudioFrame) {
      const samples = visualizeAudio({
        fps,
        frame: audioFrame,
        audioData,
        numberOfSamples: 32,
      });
      const avg = samples.reduce((acc, v) => acc + v, 0) / Math.max(1, samples.length);
      energy = Math.min(1, 0.16 + Math.pow(avg, 0.56) * 1.72);
    } else {
      energy = 0.16;
    }
  }

  return children(energy);
}

function syntheticSpeechEnergy(frame, fps) {
  const t = frame / fps;
  const phrase = 0.5 + 0.5 * Math.sin(t * 1.45) * Math.cos(t * 0.62);
  const syllable = 0.5 + 0.5 * Math.sin(t * 5.6 + Math.sin(t * 2.1));
  return 0.18 + phrase * 0.46 + syllable * 0.22;
}

function RibbonSvg({
  width,
  height,
  energy,
  frame,
  fps,
  drawProgress = 1,
  color = COLORS.olive,
  secondaryColor = COLORS.sage,
  amplitudeScale = 1,
  focusX = 0.5,
  opacity = 1,
  strokeWidth = 3.4,
}) {
  const pointsCount = 80;
  const midY = height / 2;
  const phase = (frame / fps) * 2.1;

  const buildPath = (strandIndex, ampMult, freqMult, phaseOffset) => {
    const pts = [];
    const maxVisible = Math.max(2, Math.floor(pointsCount * Math.max(0.02, Math.min(1, drawProgress))));
    for (let i = 0; i <= maxVisible; i += 1) {
      const u = i / pointsCount;
      const x = u * width;
      const edgeTaper = Math.sin(Math.PI * u) ** 1.25;
      const focusEnv = 0.42 + 0.58 * Math.exp(-Math.pow((u - focusX) * 2.7, 2));
      const wave1 = Math.sin(u * Math.PI * 4.2 * freqMult + phase + phaseOffset);
      const wave2 = 0.42 * Math.sin(u * Math.PI * 8.4 * freqMult - phase * 1.25 + strandIndex);
      const disp =
        (wave1 + wave2) * (height * 0.28) * energy * amplitudeScale * ampMult * edgeTaper * focusEnv;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(midY + disp).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: 'visible', opacity, display: 'block' }}
    >
      <path
        d={buildPath(2, 0.72, 0.86, 2.1)}
        fill="none"
        stroke={secondaryColor}
        strokeWidth={strokeWidth * 0.75}
        strokeOpacity={0.38}
        strokeLinecap="round"
      />
      <path
        d={buildPath(1, 0.9, 1.12, 1.05)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth * 0.88}
        strokeOpacity={0.48}
        strokeLinecap="round"
      />
      <path
        d={buildPath(0, 1.0, 1.0, 0)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeOpacity={0.95}
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Living olive voice waveform ribbon reacting directly to real ElevenLabs audio amplitude
 * via @remotion/media-utils visualizeAudio.
 */
export default function VoiceRibbon({
  audioFile = null,
  leadInSec = 0.25,
  width = 1560,
  height = 140,
  drawProgress = 1,
  color = COLORS.olive,
  secondaryColor = COLORS.sage,
  amplitudeScale = 1,
  focusX = 0.5,
  opacity = 1,
  strokeWidth = 3.4,
  style = {},
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ pointerEvents: 'none', ...style }}>
      {audioFile ? (
        <AudioReactiveAmplitude audioFile={audioFile} leadInSec={leadInSec}>
          {(energy) => (
            <RibbonSvg
              width={width}
              height={height}
              energy={energy}
              frame={frame}
              fps={fps}
              drawProgress={drawProgress}
              color={color}
              secondaryColor={secondaryColor}
              amplitudeScale={amplitudeScale}
              focusX={focusX}
              opacity={opacity}
              strokeWidth={strokeWidth}
            />
          )}
        </AudioReactiveAmplitude>
      ) : (
        <RibbonSvg
          width={width}
          height={height}
          energy={syntheticSpeechEnergy(frame, fps)}
          frame={frame}
          fps={fps}
          drawProgress={drawProgress}
          color={color}
          secondaryColor={secondaryColor}
          amplitudeScale={amplitudeScale}
          focusX={focusX}
          opacity={opacity}
          strokeWidth={strokeWidth}
        />
      )}
    </div>
  );
}
