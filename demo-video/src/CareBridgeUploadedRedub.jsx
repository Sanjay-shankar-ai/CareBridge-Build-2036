import React from 'react';
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, EASE_ENTER, EASE_EXIT, FONTS } from './theme';
import { MaskedWords } from './components/KineticText';
import CaptionBar from './components/CaptionBar';
import { FilmGrainOverlay } from './components/FilmSurface';

// Exact 30fps scene map aligning the user's beloved uploaded video (public/uploaded-base.mp4)
// to the 13 new ElevenLabs voiceover clips (total = 5,250 frames = 175.00s @ 30fps).
export const REDUB_FPS = 30;
export const REDUB_SEGMENTS = [
  { id: 1, v1Start: 0, v1End: 264, dur: 264, leadFrames: 18 },
  { id: 2, v1Start: 295, v1End: 745, dur: 450, leadFrames: 12 },
  { id: 3, v1Start: 856, v1End: 1102, dur: 254, leadFrames: 10, holdAt: 1100 },
  { id: 4, v1Start: 1104, v1End: 1570, dur: 508, leadFrames: 10, holdAt: 1568 },
  { id: 5, v1Start: 1578, v1End: 2184, dur: 606, leadFrames: 10 },
  { id: 6, v1Start: 2236, v1End: 2638, dur: 402, leadFrames: 10 },
  { id: 7, v1Start: 2638, v1End: 2990, dur: 408, leadFrames: 10, holdAt: 2988 },
  { id: 8, v1Start: 2999, v1End: 3608, dur: 680, leadFrames: 10, holdAt: 3606 },
  { id: 9, v1Start: 3618, v1End: 4044, dur: 460, leadFrames: 10, holdAt: 4042 },
  { id: 10, v1Start: 4054, v1End: 4312, dur: 258, leadFrames: 10 },
  { id: 11, v1Start: 4342, v1End: 4630, dur: 386, leadFrames: 10, holdAt: 4628 },
  { id: 12, v1Start: 4640, v1End: 4942, dur: 400, leadFrames: 10, replaceTailFrom: 294 },
  { id: 13, v1Start: 5088, v1End: 5248, dur: 180, leadFrames: 10, holdAt: 5246 },
];

export const REDUB_TOTAL_FRAMES = REDUB_SEGMENTS.reduce((sum, s) => sum + s.dur, 0);

/**
 * Plays a slice of the user's uploaded video muted, seamlessly freezing the settled final frame
 * when extra breathing room is needed so the new voiceover never cuts off.
 */
function BaseVideoSegment({ seg }) {
  const src = staticFile('uploaded-base.mp4');
  const playDur = seg.v1End - seg.v1Start;
  const holdDur = Math.max(0, seg.dur - playDur);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.cream }}>
      <Sequence from={0} durationInFrames={Math.min(seg.dur, playDur)}>
        <OffthreadVideo
          src={src}
          muted
          startFrom={seg.v1Start}
          endAt={seg.v1End}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </Sequence>

      {holdDur > 0 && seg.holdAt !== undefined && (
        <Sequence from={playDur} durationInFrames={holdDur}>
          <OffthreadVideo
            src={src}
            muted
            startFrom={seg.holdAt}
            endAt={seg.holdAt + 1}
            pauseWhenBuffering
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Sequence>
      )}
    </AbsoluteFill>
  );
}

/**
 * Cleanly replaces V1 Scene 2's "Six hurdles — all in English forms." and "Many people simply give up."
 * while keeping V1's exact background, blurred forms, and 6-step cards untouched.
 */
function Scene2TextPatch({ dur }) {
  const frame = useCurrentFrame();

  // Headline patch covers "Six hurdles — all in English forms." cleanly during frames 10..365
  const headlineIn = interpolate(frame, [6, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const headlineBlurOut = interpolate(frame, [330, 358], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });
  const headlineOp = Math.min(headlineIn, headlineBlurOut);

  // Full soft cream overlay replaces V1's "Many people simply give up." starting cleanly at frame 340
  const closingIn = interpolate(frame, [340, 366], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const closingOut = interpolate(frame, [dur - 14, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 20 }}>
      {/* Seamless feathered cream band over old V1 Scene 2 eyebrow + headline */}
      {headlineOp > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: 368,
            left: 160,
            right: 160,
            height: 148,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            background:
              'radial-gradient(ellipse 68% 72% at 50% 52%, #F4EFE3 68%, rgba(244,239,227,0.96) 82%, rgba(244,239,227,0) 100%)',
            opacity: headlineOp,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: COLORS.olive,
            }}
          >
            TODAY’S HEALTHCARE JOURNEY
          </div>
          <div
            style={{
              fontFamily: FONTS.serif,
              fontSize: 68,
              fontWeight: 500,
              letterSpacing: '-0.024em',
              color: COLORS.charcoal,
              lineHeight: 1.08,
            }}
          >
            Six steps — a lot to carry.
          </div>
        </div>
      )}

      {/* Calm replacement closing frame replacing "Many people simply give up." */}
      {closingIn > 0.01 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.cream,
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(246,241,228,1) 0%, rgba(238,231,214,1) 100%)',
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: 70,
            opacity: Math.min(closingIn, closingOut),
          }}
        >
          <MaskedWords
            text="A lot to carry when you’re unwell."
            highlightWords={['unwell']}
            italicWords={['unwell']}
            highlightColor={COLORS.olive}
            startFrame={350}
            staggerFrames={3}
            wordDuration={20}
            fontSize={76}
            align="center"
            color={COLORS.charcoal}
          />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}

/**
 * Cleanly replaces V1 Scene 12's "No typing. No English required. Just voice."
 * with "Your own language. / Just voice." matching V1's exact visual aesthetic.
 */
function Scene12OwnLanguageCard({ replaceTailFrom, dur }) {
  const frame = useCurrentFrame();
  if (frame < replaceTailFrom - 12) return null;

  const fadeIn = interpolate(frame, [replaceTailFrom - 12, replaceTailFrom + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_ENTER,
  });
  const fadeOut = interpolate(frame, [dur - 14, dur], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_EXIT,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.cream,
        background:
          'radial-gradient(ellipse at 50% 46%, rgba(246,241,228,1) 0%, rgba(237,230,213,1) 100%)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 60,
        opacity: Math.min(fadeIn, fadeOut),
        zIndex: 25,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <MaskedWords
          text="Your own language."
          startFrame={replaceTailFrom + 4}
          staggerFrames={3}
          wordDuration={20}
          fontSize={80}
          align="center"
          color={COLORS.muted}
        />
        <MaskedWords
          text="Just voice."
          highlightWords={['Just', 'voice']}
          italicWords={['Just', 'voice']}
          highlightColor={COLORS.olive}
          startFrame={replaceTailFrom + 18}
          staggerFrames={3}
          wordDuration={22}
          fontSize={114}
          align="center"
          color={COLORS.olive}
        />
      </div>
    </AbsoluteFill>
  );
}

/**
 * Seamless feathered cream bottom mask that hides V1's old burned-in bottom caption pill
 * without touching any UI card above it, allowing the new synced captions to sit cleanly on top.
 */
function OldCaptionMask({ sceneId }) {
  const frame = useCurrentFrame();
  const op =
    sceneId === 1
      ? interpolate(frame, [52, 66], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;
  if (op <= 0.01) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 152,
        opacity: op,
        background:
          'linear-gradient(180deg, rgba(238,232,217,0) 0%, rgba(238,232,217,0.98) 20%, #ECE6D6 34%, #EAE3D2 100%)',
        pointerEvents: 'none',
        zIndex: 60,
      }}
    />
  );
}

/**
 * Sleek word-highlighted bottom caption pill calibrated cleanly to V1's spacious proportions
 * (32px DM Sans, >= 92% charcoal pill, current spoken word highlighted in warm saffron gold).
 */
function RedubCaptionBar({ words = [], leadShiftMs = 0 }) {
  const shiftedWords = React.useMemo(() => {
    if (!words?.length) return [];
    return words.map((w) => ({
      ...w,
      startMs: Math.max(0, w.startMs + leadShiftMs),
      endMs: Math.max(60, w.endMs + leadShiftMs),
      timestampMs: Math.max(30, w.timestampMs + leadShiftMs),
    }));
  }, [words, leadShiftMs]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 82,
      }}
    >
      <CaptionBar words={shiftedWords} fontSize={32} paddingBottom={36} />
    </div>
  );
}

/**
 * Master composition preserving 100% of the user's uploaded demo-video/carebridge-demo.mp4 visuals,
 * replacing the audio with all 13 new dignified ElevenLabs voiceover clips, syncing fresh captions,
 * and replacing "No typing. No English required." with "Your own language. / Just voice."
 */
export default function CareBridgeUploadedRedub({ manifest }) {
  const { fps } = useVideoConfig();
  const scenesById = Object.fromEntries((manifest?.scenes || []).map((s) => [s.id, s]));

  let cursor = 0;
  const scheduled = REDUB_SEGMENTS.map((seg) => {
    const startFrame = cursor;
    cursor += seg.dur;
    return { ...seg, startFrame };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.cream, overflow: 'hidden' }}>
      {/* Soft acoustic room tone so quiet moments feel natural */}
      {manifest?.hasRoomTone && manifest?.roomToneFile && (
        <Audio
          src={staticFile(manifest.roomToneFile)}
          loop
          volume={(f) => {
            const fadeOut = interpolate(f, [REDUB_TOTAL_FRAMES - 30, REDUB_TOTAL_FRAMES], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return 0.007 * fadeOut;
          }}
        />
      )}

      {/* Optional ambient music bed if dropped in public/audio/music.mp3 */}
      {manifest?.hasMusic && manifest?.musicFile && (
        <Audio src={staticFile(manifest.musicFile)} loop volume={0.08} />
      )}

      {scheduled.map((seg) => {
        const sceneMeta = scenesById[seg.id] || {};
        // sceneMeta.words were offset by sceneMeta.leadInSec (0.25s or 0.45s); adjust to seg.leadFrames @ 30fps
        const actualLeadMs = Math.round((seg.leadFrames / fps) * 1000);
        const manifestLeadMs = Math.round((sceneMeta.leadInSec || 0.45) * 1000);
        const leadShiftMs = actualLeadMs - manifestLeadMs;

        return (
          <Sequence
            key={seg.id}
            from={seg.startFrame}
            durationInFrames={seg.dur}
            name={`Scene ${String(seg.id).padStart(2, '0')} — Redub`}
          >
            {/* User's exact uploaded video visuals (muted) */}
            <BaseVideoSegment seg={seg} />

            {/* Clean Scene 2 patch (removes "all in English forms" & "give up") */}
            {seg.id === 2 && <Scene2TextPatch dur={seg.dur} />}

            {/* Clean Scene 12 patch (replaces "No typing. No English required." with "Your own language. Just voice.") */}
            {seg.id === 12 && (
              <Scene12OwnLanguageCard replaceTailFrom={seg.replaceTailFrom} dur={seg.dur} />
            )}

            {/* Hide V1's old burned-in bottom caption pill seamlessly */}
            <OldCaptionMask sceneId={seg.id} />

            {/* New ElevenLabs voiceover synced cleanly to this scene */}
            {sceneMeta.hasAudio && sceneMeta.audioFile && (
              <Sequence from={seg.leadFrames}>
                <Audio src={staticFile(sceneMeta.audioFile)} volume={1.0} />
              </Sequence>
            )}

            {/* New word-highlighted captions matching the new voiceover verbatim */}
            <RedubCaptionBar words={sceneMeta.words} leadShiftMs={leadShiftMs} />
          </Sequence>
        );
      })}

      {/* Subtle matching film grain for seamless edge cohesion */}
      <FilmGrainOverlay />
    </AbsoluteFill>
  );
}
