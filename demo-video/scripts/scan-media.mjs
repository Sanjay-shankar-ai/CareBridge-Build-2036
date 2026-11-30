#!/usr/bin/env node
// Scans public/audio and public/clips, measures actual MP3 voiceover durations & ElevenLabs alignments,
// adjusts hold pauses only (never voice speed) to hit 175.0s (+/- 3s) accounting for TransitionSeries
// overlap frames at 60fps, and writes src/data/mediaManifest.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCENES,
  FPS,
  TARGET_DURATION_SEC,
  SILENCE_GAP_SEC,
  TRANSITION_FRAMES,
  buildProportionalWordCaptions,
  buildWordCaptionsFromAlignment,
} from '../src/data/script.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'mediaManifest.json');

async function probeMp3Duration(filePath) {
  try {
    const mm = await import('music-metadata');
    const meta = await mm.parseFile(filePath, { duration: true });
    if (meta?.format?.duration && Number.isFinite(meta.format.duration)) {
      return meta.format.duration;
    }
  } catch {
    try {
      const stat = fs.statSync(filePath);
      return Math.max(1.5, stat.size / 16000);
    } catch {
      return null;
    }
  }
  return null;
}

export async function rebuildMediaManifest({ quiet = false } = {}) {
  const hasMusic = fs.existsSync(path.join(PUBLIC_DIR, 'audio', 'music.mp3'));
  const hasRoomTone = fs.existsSync(path.join(PUBLIC_DIR, 'audio', 'room-tone.wav'));
  const sfx = {
    click: fs.existsSync(path.join(PUBLIC_DIR, 'audio', 'sfx-click.wav')),
    whoosh: fs.existsSync(path.join(PUBLIC_DIR, 'audio', 'sfx-whoosh.wav')),
    chime: fs.existsSync(path.join(PUBLIC_DIR, 'audio', 'sfx-chime.wav')),
  };

  const clips = {
    'clips/clip-speak.mp4': fs.existsSync(path.join(PUBLIC_DIR, 'clips', 'clip-speak.mp4')),
    'clips/clip-options.mp4': fs.existsSync(path.join(PUBLIC_DIR, 'clips', 'clip-options.mp4')),
    'clips/clip-report.mp4': fs.existsSync(path.join(PUBLIC_DIR, 'clips', 'clip-report.mp4')),
  };

  const transitionSec = TRANSITION_FRAMES / FPS;
  const totalOverlapSec = (SCENES.length - 1) * transitionSec;
  // TransitionSeries subtracts overlap frames from total duration, so sum of individual scenes
  // must equal TARGET_DURATION_SEC + totalOverlapSec.
  const targetSumSec = TARGET_DURATION_SEC + totalOverlapSec;

  const rawScenes = [];
  let audioCount = 0;

  for (const scene of SCENES) {
    const audioRel = `audio/scene-${scene.id}.mp3`;
    const audioAbs = path.join(PUBLIC_DIR, audioRel);
    const alignAbs = path.join(PUBLIC_DIR, `audio/scene-${scene.id}.alignment.json`);
    const hasAudio = fs.existsSync(audioAbs);
    let audioDurationSec = null;

    if (hasAudio) {
      audioDurationSec = await probeMp3Duration(audioAbs);
      if (audioDurationSec) audioCount += 1;
    }

    let alignment = null;
    if (fs.existsSync(alignAbs)) {
      try {
        alignment = JSON.parse(fs.readFileSync(alignAbs, 'utf8'));
      } catch {
        alignment = null;
      }
    }

    const baseAudioSec = audioDurationSec ?? Math.max(2.0, scene.targetSec - scene.minHoldSec - SILENCE_GAP_SEC);
    // Scene 1 opens straight on cream (0.25s lead-in); scenes 2..13 wait past transition overlap (0.45s)
    const leadInSec = scene.id === 1 ? 0.25 : 0.45;
    // Trailing hold accounts for 0.4s silence + transition overlap on non-final scenes (and 3.2s hold on finale)
    const minTail = scene.id === 13 ? 3.5 : Math.max(SILENCE_GAP_SEC + transitionSec, scene.minHoldSec);
    const minSceneSec = hasAudio ? leadInSec + baseAudioSec + minTail : scene.targetSec + (scene.id < 13 ? transitionSec : 0);

    rawScenes.push({
      id: scene.id,
      slug: scene.slug,
      title: scene.title,
      text: scene.text,
      hasAudio: Boolean(hasAudio && audioDurationSec),
      audioFile: hasAudio && audioDurationSec ? audioRel : null,
      audioDurationSec: Number(baseAudioSec.toFixed(3)),
      leadInSec,
      durationSec: minSceneSec,
      weight: scene.weight,
      minHoldSec: scene.minHoldSec,
      clipFile: scene.clip && clips[scene.clip] ? scene.clip : null,
      alignment,
    });
  }

  // Calibrate total duration toward TARGET_DURATION_SEC (175s) adjusting hold padding only (never voice speed)
  const currentSumSec = rawScenes.reduce((acc, s) => acc + s.durationSec, 0);
  if (audioCount > 0 && Math.abs(currentSumSec - targetSumSec) > 0.2) {
    const diff = targetSumSec - currentSumSec;
    if (diff > 0) {
      const weightSum = rawScenes.reduce((acc, s) => acc + s.weight, 0);
      rawScenes.forEach((s) => {
        s.durationSec += (diff * s.weight) / weightSum;
      });
    } else {
      const shrinkable = rawScenes.map((s) => {
        const minTail = s.id === 13 ? 3.25 : SILENCE_GAP_SEC + transitionSec;
        const floor = s.leadInSec + s.audioDurationSec + minTail;
        return Math.max(0, s.durationSec - floor);
      });
      const totalShrinkable = shrinkable.reduce((a, b) => a + b, 0);
      const needed = Math.min(Math.abs(diff), totalShrinkable);
      if (totalShrinkable > 0 && needed > 0) {
        rawScenes.forEach((s, idx) => {
          s.durationSec -= (needed * shrinkable[idx]) / totalShrinkable;
        });
      }
    }
  }

  let cursorFrame = 0;
  const scenesOut = rawScenes.map((s, idx) => {
    const durationInFrames = Math.max(120, Math.round(s.durationSec * FPS));
    const startFrame = cursorFrame;
    // Next scene begins TRANSITION_FRAMES before this scene ends inside TransitionSeries
    cursorFrame += durationInFrames - (idx < rawScenes.length - 1 ? TRANSITION_FRAMES : 0);
    const roundedDurSec = Number((durationInFrames / FPS).toFixed(3));

    const exactWords = s.alignment ? buildWordCaptionsFromAlignment(s.alignment, s.leadInSec) : null;
    const words = exactWords || buildProportionalWordCaptions(s.text, s.audioDurationSec, s.leadInSec);

    return {
      id: s.id,
      slug: s.slug,
      title: s.title,
      text: s.text,
      hasAudio: s.hasAudio,
      audioFile: s.audioFile,
      audioDurationSec: s.audioDurationSec,
      leadInSec: s.leadInSec,
      startFrame,
      durationInFrames,
      durationSec: roundedDurSec,
      clipFile: s.clipFile,
      hasExactTimestamps: Boolean(exactWords),
      words,
    };
  });

  const manifest = {
    fps: FPS,
    transitionFrames: TRANSITION_FRAMES,
    totalFrames: cursorFrame,
    totalDurationSec: Number((cursorFrame / FPS).toFixed(2)),
    voiceoverReadyCount: audioCount,
    totalScenes: scenesOut.length,
    hasMusic,
    musicFile: hasMusic ? 'audio/music.mp3' : null,
    hasRoomTone,
    roomToneFile: hasRoomTone ? 'audio/room-tone.wav' : null,
    sfx,
    clips,
    scenes: scenesOut,
  };

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  if (!quiet) {
    const mins = Math.floor(manifest.totalDurationSec / 60);
    const secs = (manifest.totalDurationSec % 60).toFixed(2).padStart(5, '0');
    console.log(
      `[scan-media] Manifest updated: ${manifest.totalScenes} scenes, ${manifest.voiceoverReadyCount}/${manifest.totalScenes} voice clips, total ${manifest.totalDurationSec}s (${mins}m ${secs}s / ${manifest.totalFrames} frames @ ${FPS}fps)`
    );
  }

  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  rebuildMediaManifest().catch((err) => {
    console.error('[scan-media] Failed:', err.message);
    process.exit(1);
  });
}
