import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { COLORS, SPRING_CALM } from './theme';
import { FilmGrainOverlay } from './components/FilmSurface';
import CaptionBar from './components/CaptionBar';
import { findPhraseFrame } from './utils/timing';

import Scene01Open from './scenes/Scene01Open';
import Scene02Problem from './scenes/Scene02Problem';
import Scene03Collapse from './scenes/Scene03Collapse';
import Scene04Speak from './scenes/Scene04Speak';
import Scene05Options from './scenes/Scene05Options';
import Scene06DoctorBrief from './scenes/Scene06DoctorBrief';
import Scene07Tests from './scenes/Scene07Tests';
import Scene08Report from './scenes/Scene08Report';
import Scene09Followup from './scenes/Scene09Followup';
import Scene10Caregiver from './scenes/Scene10Caregiver';
import Scene11Funnel from './scenes/Scene11Funnel';
import Scene12Safety from './scenes/Scene12Safety';
import Scene13Finale from './scenes/Scene13Finale';

const SCENE_COMPONENTS = {
  1: Scene01Open,
  2: Scene02Problem,
  3: Scene03Collapse,
  4: Scene04Speak,
  5: Scene05Options,
  6: Scene06DoctorBrief,
  7: Scene07Tests,
  8: Scene08Report,
  9: Scene09Followup,
  10: Scene10Caregiver,
  11: Scene11Funnel,
  12: Scene12Safety,
  13: Scene13Finale,
};

// Tasteful editorial transition choreography (shared-element fade or gentle cream push; zero spin/bounce)
function getPresentationAfterScene(sceneId) {
  if (sceneId === 2) return fade(); // Shared-element mic orb handoff into Scene 3
  if (sceneId === 3 || sceneId === 5 || sceneId === 10) return slide({ direction: 'from-right' });
  return fade();
}

function isVoiceActiveAtFrame(globalFrame, scenes, fps) {
  for (const s of scenes) {
    const voStart = s.startFrame + Math.round((s.leadInSec || 0.45) * fps);
    const voEnd = voStart + Math.round((s.audioDurationSec || 0) * fps);
    if (globalFrame >= voStart - 12 && globalFrame <= voEnd + 16) {
      return true;
    }
  }
  return false;
}

/**
 * CareBridge 175-second 60fps Launch Film Master Composition.
 * - Orchestrated with @remotion/transitions TransitionSeries timed to audio
 * - Subtle UI SFX mixed at ~ -28 dB (volume 0.04) under the voiceover
 * - Gentle acoustic room tone keeps pauses natural; optional music.mp3 auto-ducks under voice
 * - Pure vector rendering scales crisply between 1080p and 4K
 */
export default function CareBridgeFilm({ manifest }) {
  const { width, fps, durationInFrames } = useVideoConfig();
  const scaleFactor = width / 1920;

  const scenes = manifest?.scenes || [];
  const sfx = manifest?.sfx || {};
  const transitionFrames = manifest?.transitionFrames || 24;

  // Subtle UI sound design cues at ~ -28 dB (0.04 amplitude) synced to spoken phrases
  const sfxCues = [];
  const findScene = (id) => scenes.find((s) => s.id === id);

  const s3 = findScene(3);
  if (s3 && sfx.whoosh) {
    sfxCues.push({ key: 's3-expand', file: 'audio/sfx-whoosh.wav', from: s3.startFrame + 10, vol: 0.042 });
  }
  const s4 = findScene(4);
  if (s4 && sfx.click) {
    const tSum = findPhraseFrame(s4.words, 'symptom', Math.round(s4.durationInFrames * 0.48), fps, -8);
    sfxCues.push({ key: 's4-summary', file: 'audio/sfx-click.wav', from: s4.startFrame + tSum, vol: 0.04 });
  }
  const s5 = findScene(5);
  if (s5) {
    if (sfx.click) {
      const tPick = findPhraseFrame(s5.words, 'second', Math.round(s5.durationInFrames * 0.48), fps, -4);
      const tYes = findPhraseFrame(s5.words, 'yes', Math.round(s5.durationInFrames * 0.72), fps, -4);
      sfxCues.push({ key: 's5-pick', file: 'audio/sfx-click.wav', from: s5.startFrame + tPick, vol: 0.042 });
      sfxCues.push({ key: 's5-yes', file: 'audio/sfx-click.wav', from: s5.startFrame + tYes, vol: 0.042 });
    }
    if (sfx.chime) {
      const tBooked = findPhraseFrame(s5.words, 'booked', Math.round(s5.durationInFrames * 0.78), fps, -6);
      sfxCues.push({ key: 's5-booked', file: 'audio/sfx-chime.wav', from: s5.startFrame + tBooked, vol: 0.048 });
    }
  }
  const s7 = findScene(7);
  if (s7 && sfx.click) {
    const tLabs = findPhraseFrame(s7.words, 'nearby', Math.round(s7.durationInFrames * 0.48), fps, 42);
    sfxCues.push({ key: 's7-lab', file: 'audio/sfx-click.wav', from: s7.startFrame + tLabs, vol: 0.04 });
  }
  const s8 = findScene(8);
  if (s8 && sfx.whoosh) {
    const tCut = findPhraseFrame(s8.words, 'critical', Math.round(s8.durationInFrames * 0.62), fps, -20);
    sfxCues.push({ key: 's8-crit', file: 'audio/sfx-whoosh.wav', from: s8.startFrame + tCut, vol: 0.038 });
  }
  const s11 = findScene(11);
  if (s11 && sfx.click) {
    const tOut = findPhraseFrame(s11.words, 'kindness', Math.round(s11.durationInFrames * 0.62), fps, 48);
    sfxCues.push({ key: 's11-remind', file: 'audio/sfx-click.wav', from: s11.startFrame + tOut, vol: 0.042 });
  }
  const s13 = findScene(13);
  if (s13 && sfx.chime) {
    sfxCues.push({ key: 's13-logo', file: 'audio/sfx-chime.wav', from: s13.startFrame + 42, vol: 0.045 });
  }

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.cream, overflow: 'hidden' }}>
      {/* Soft warm room tone so silences between sentences breathe naturally */}
      {manifest?.hasRoomTone && manifest?.roomToneFile && (
        <Audio
          src={staticFile(manifest.roomToneFile)}
          loop
          volume={(f) => {
            const fadeOut = interpolate(f, [durationInFrames - 60, durationInFrames], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return 0.008 * fadeOut;
          }}
        />
      )}

      {/* Optional ambient music bed (public/audio/music.mp3), auto-ducked smoothly under voiceover */}
      {manifest?.hasMusic && manifest?.musicFile && (
        <Audio
          src={staticFile(manifest.musicFile)}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 90], [0, 1], { extrapolateRight: 'clamp' });
            const fadeOut = interpolate(f, [durationInFrames - 120, durationInFrames], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const duck = isVoiceActiveAtFrame(f, scenes, fps) ? 0.06 : 0.18;
            return duck * fadeIn * fadeOut;
          }}
        />
      )}

      {/* Subtle UI sound design cues (~ -28 dB under voice) */}
      {sfxCues.map((cue) => (
        <Sequence key={cue.key} from={Math.max(0, cue.from)} durationInFrames={64}>
          <Audio src={staticFile(cue.file)} volume={cue.vol} />
        </Sequence>
      ))}

      {/* Native 1920x1080 vector cinema stage (scales seamlessly to 4K) */}
      <div
        style={{
          width: 1920,
          height: 1080,
          position: 'relative',
          transformOrigin: 'top left',
          transform: `scale(${scaleFactor})`,
          overflow: 'hidden',
        }}
      >
        <TransitionSeries>
          {scenes.map((scene, idx) => {
            const SceneComp = SCENE_COMPONENTS[scene.id];
            if (!SceneComp) return null;
            const leadFrames = Math.round((scene.leadInSec || 0.45) * fps);

            return (
              <React.Fragment key={scene.id}>
                <TransitionSeries.Sequence
                  durationInFrames={scene.durationInFrames}
                  name={`Scene ${String(scene.id).padStart(2, '0')} — ${scene.title}`}
                >
                  <SceneComp scene={scene} />

                  {/* ElevenLabs voiceover synced cleanly after transition */}
                  {scene.hasAudio && scene.audioFile && (
                    <Sequence from={leadFrames}>
                      <Audio src={staticFile(scene.audioFile)} volume={1.0} />
                    </Sequence>
                  )}

                  {/* Word-level synced 44px captions (narration text only) */}
                  <CaptionBar words={scene.words} />
                </TransitionSeries.Sequence>

                {idx < scenes.length - 1 && (
                  <TransitionSeries.Transition
                    presentation={getPresentationAfterScene(scene.id)}
                    timing={springTiming({
                      config: SPRING_CALM,
                      durationInFrames: transitionFrames,
                    })}
                  />
                )}
              </React.Fragment>
            );
          })}
        </TransitionSeries>

        {/* Global fine 35mm matte grain & warm editorial vignette */}
        <FilmGrainOverlay />
      </div>
    </AbsoluteFill>
  );
}
