#!/usr/bin/env node
// Generates per-scene voiceover MP3 files + exact word-level timestamps via ElevenLabs TTS API.
// Reads ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID from /demo-video/.env.
// Caches existing MP3s and skips unless --force is passed.
// Never logs or exposes ELEVENLABS_API_KEY.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENES } from '../src/data/script.mjs';
import { rebuildMediaManifest } from './scan-media.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const DEFAULT_VOICE_ID = 'hpp4J3VqNfWAUOO0d1Us';

function loadDotEnv(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

async function generateSceneAudio({ scene, apiKey, voiceId, force }) {
  const outMp3 = path.join(AUDIO_DIR, `scene-${scene.id}.mp3`);
  const outAlign = path.join(AUDIO_DIR, `scene-${scene.id}.alignment.json`);

  if (!force && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 1024) {
    console.log(`  [cached] scene-${scene.id}.mp3 — skipped (use --force to regenerate)`);
    return;
  }

  const payload = {
    text: scene.text,
    model_id: 'eleven_multilingual_v2',
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.08,
      use_speaker_boost: true,
    },
  };

  // Prefer ElevenLabs /with-timestamps so word-level captions lock precisely to spoken audio
  const tsEndpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voiceId
  )}/with-timestamps?output_format=mp3_44100_128`;

  const tsRes = await fetch(tsEndpoint, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (tsRes.ok) {
    const data = await tsRes.json();
    if (data?.audio_base64) {
      const mp3Buf = Buffer.from(data.audio_base64, 'base64');
      fs.writeFileSync(outMp3, mp3Buf);
      const alignment = data.normalized_alignment || data.alignment || null;
      if (alignment) {
        fs.writeFileSync(outAlign, JSON.stringify(alignment, null, 2) + '\n', 'utf8');
      }
      console.log(
        `  [generated] scene-${scene.id}.mp3 (${Math.round(mp3Buf.byteLength / 1024)} KB · word timestamps saved)`
      );
      return;
    }
  }

  // Fallback to standard MP3 endpoint if /with-timestamps isn't available
  const fallbackEndpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
    voiceId
  )}?output_format=mp3_44100_128`;
  const response = await fetch(fallbackEndpoint, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      `ElevenLabs API failed for scene ${scene.id} (HTTP ${response.status}): ${errText.slice(0, 240)}`
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  fs.writeFileSync(outMp3, Buffer.from(arrayBuffer));
  if (fs.existsSync(outAlign)) fs.unlinkSync(outAlign);
  console.log(`  [generated] scene-${scene.id}.mp3 (${Math.round(arrayBuffer.byteLength / 1024)} KB)`);
}

async function main() {
  const force = process.argv.includes('--force');
  const dotEnv = loadDotEnv(ENV_PATH);
  const apiKey = (process.env.ELEVENLABS_API_KEY || dotEnv.ELEVENLABS_API_KEY || '').trim();
  const voiceId = (process.env.ELEVENLABS_VOICE_ID || dotEnv.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID).trim();

  if (!apiKey || apiKey === 'your_elevenlabs_api_key_here') {
    console.error('\nMissing ELEVENLABS_API_KEY in demo-video/.env.');
    process.exit(1);
  }

  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  console.log(`\nCareBridge Voiceover Generator`);
  console.log(`Model: eleven_multilingual_v2 · Voice ID: ${voiceId} · Force: ${force ? 'yes' : 'no'}\n`);

  for (const scene of SCENES) {
    await generateSceneAudio({ scene, apiKey, voiceId, force });
  }

  console.log('\nMeasuring durations and calibrating 175s (60fps) TransitionSeries timeline...');
  const manifest = await rebuildMediaManifest({ quiet: true });

  console.log('\nScene Timing Breakdown:');
  console.log('------------------------------------------------------------------------');
  for (const s of manifest.scenes) {
    const startSec = (s.startFrame / manifest.fps).toFixed(1).padStart(5);
    const audioSec = s.audioDurationSec.toFixed(2).padStart(5);
    const totalSec = s.durationSec.toFixed(2).padStart(5);
    const tsTag = s.hasExactTimestamps ? 'exact-ts' : 'est-ts';
    console.log(
      `  Scene ${String(s.id).padStart(2)} [${startSec}s] | VO: ${audioSec}s | Scene: ${totalSec}s | ${tsTag} | ${s.slug}`
    );
  }
  console.log('------------------------------------------------------------------------');
  const mins = Math.floor(manifest.totalDurationSec / 60);
  const rem = (manifest.totalDurationSec % 60).toFixed(2).padStart(5, '0');
  console.log(
    `FINAL DURATION: ${manifest.totalDurationSec}s (${mins}m ${rem}s · ${manifest.totalFrames} frames @ ${manifest.fps}fps)\n`
  );
}

main().catch((err) => {
  console.error('\nVoiceover generation error:', err.message);
  process.exit(1);
});
