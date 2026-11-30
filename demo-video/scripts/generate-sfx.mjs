#!/usr/bin/env node
// Generates subtle, warm procedural WAV sound effects + gentle acoustic room tone in public/audio/
// (soft UI tap, gentle air whoosh, warm two-note confirmation chime, subtle room-tone bed).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUDIO_DIR = path.resolve(__dirname, '..', 'public', 'audio');
const SAMPLE_RATE = 44100;

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buffer);
}

function makeClick() {
  const len = Math.round(SAMPLE_RATE * 0.08);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 92) * Math.min(1, t / 0.002);
    const freq = 520 + 240 * Math.exp(-t * 140);
    out[i] = env * (0.55 * Math.sin(2 * Math.PI * freq * t) + 0.16 * Math.sin(2 * Math.PI * 1040 * t));
  }
  return out;
}

function makeWhoosh() {
  const len = Math.round(SAMPLE_RATE * 0.45);
  const out = new Float32Array(len);
  let lp1 = 0;
  let lp2 = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  for (let i = 0; i < len; i += 1) {
    const p = i / len;
    const env = Math.sin(Math.PI * p) ** 1.65;
    const cutoff = 0.028 + 0.08 * Math.sin(Math.PI * p);
    const n = rand();
    lp1 += cutoff * (n - lp1);
    lp2 += cutoff * (lp1 - lp2);
    out[i] = env * lp2 * 0.85;
  }
  return out;
}

function makeChime() {
  const len = Math.round(SAMPLE_RATE * 0.72);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const env1 = Math.exp(-t * 7.2) * Math.min(1, t / 0.012);
    const n1 = env1 * Math.sin(2 * Math.PI * 523.25 * t) * 0.34;
    const t2 = Math.max(0, t - 0.12);
    const env2 = t >= 0.12 ? Math.exp(-t2 * 5.8) * Math.min(1, t2 / 0.015) : 0;
    const n2 = env2 * Math.sin(2 * Math.PI * 783.99 * t2) * 0.32;
    out[i] = n1 + n2;
  }
  return out;
}

// 4. Warm seamless 10-second low-pass acoustic room tone (keeps pauses breathing, never sterile)
function makeRoomTone() {
  const durSec = 10;
  const len = SAMPLE_RATE * durSec;
  const raw = new Float32Array(len);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let lp = 0;
  let seed = 98765;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  for (let i = 0; i < len; i += 1) {
    const white = rand();
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    const pink = (b0 + b1 + b2 + white * 0.015) * 0.35;
    lp += 0.018 * (pink - lp);
    raw[i] = lp;
  }
  // Crossfade last 0.4s with start for completely seamless loop
  const fadeLen = Math.round(SAMPLE_RATE * 0.4);
  for (let i = 0; i < fadeLen; i += 1) {
    const w = i / fadeLen;
    raw[len - fadeLen + i] = raw[len - fadeLen + i] * (1 - w) + raw[i] * w;
  }
  return raw;
}

fs.mkdirSync(AUDIO_DIR, { recursive: true });
writeWav(path.join(AUDIO_DIR, 'sfx-click.wav'), makeClick());
writeWav(path.join(AUDIO_DIR, 'sfx-whoosh.wav'), makeWhoosh());
writeWav(path.join(AUDIO_DIR, 'sfx-chime.wav'), makeChime());
writeWav(path.join(AUDIO_DIR, 'room-tone.wav'), makeRoomTone());
console.log('[generate-sfx] Created sfx-click.wav, sfx-whoosh.wav, sfx-chime.wav, room-tone.wav');
