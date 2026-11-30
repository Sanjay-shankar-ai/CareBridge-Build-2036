#!/usr/bin/env node
// 1. Normalizes out/carebridge-demo-raw.mp4 audio to -16 LUFS (TP -1.5 dBTP, AAC 320k)
//    while stream-copying the pristine 1080p 60fps CRF-14 H.264 video into out/carebridge-demo.mp4.
// 2. Exports 3-second interval contact sheets (covering all 175s) and 100% native-pixel crops
//    of the 3 busiest frames into out/review/.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const RAW_MP4 = path.join(ROOT, 'out', 'carebridge-demo-raw.mp4');
const FINAL_MP4 = path.join(ROOT, 'out', 'carebridge-demo.mp4');
const REVIEW_DIR = path.join(ROOT, 'out', 'review');
const THUMBS_DIR = path.join(REVIEW_DIR, '_thumbs');

function runFfmpeg(args) {
  return execFileSync(FFMPEG, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

async function main() {
  if (!fs.existsSync(FFMPEG)) {
    throw new Error(`Bundled ffmpeg not found at ${FFMPEG}`);
  }

  // Step 1: Master -16 LUFS audio if raw render is present
  if (fs.existsSync(RAW_MP4)) {
    console.log('\nMastering audio to -16 LUFS (AAC 320k) while copying H.264 video stream losslessly...');
    runFfmpeg([
      '-y',
      '-i',
      RAW_MP4,
      '-c:v',
      'copy',
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-c:a',
      'aac',
      '-b:a',
      '320k',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      FINAL_MP4,
    ]);
  }

  if (!fs.existsSync(FINAL_MP4)) {
    throw new Error(`Master MP4 not found at ${FINAL_MP4}`);
  }

  // Measure final loudness cleanly (ffmpeg writes loudnorm summary to stderr on exit 0)
  const probe = spawnSync(
    FFMPEG,
    ['-i', FINAL_MP4, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=summary', '-f', 'null', '-'],
    { encoding: 'utf8' }
  );
  const probeErr = String(probe.stderr || '');
  const lufsMatch = probeErr.match(/Input Integrated:\s+([-\d.]+\s+LUFS)/);
  const tpMatch = probeErr.match(/Input True Peak:\s+([-\d.]+\s+dBTP)/);
  const sizeMb = (fs.statSync(FINAL_MP4).size / 1048576).toFixed(2);
  console.log(`  [ok] ${FINAL_MP4} (${sizeMb} MB)`);
  if (lufsMatch) {
    console.log(`  [ok] Measured Integrated Loudness: ${lufsMatch[1]} | True Peak: ${tpMatch ? tpMatch[1] : 'n/a'}`);
  }

  // Step 2: Extract 3-second interval thumbnails (480x270) + 3 busiest full-res 1920x1080 frames
  fs.rmSync(THUMBS_DIR, { recursive: true, force: true });
  fs.mkdirSync(THUMBS_DIR, { recursive: true });

  console.log('Extracting 3-second interval frames and 3 busiest 1920x1080 frames...');
  runFfmpeg([
    '-y',
    '-i',
    FINAL_MP4,
    '-r',
    '1/3',
    '-vf',
    'scale=480:270',
    path.join(THUMBS_DIR, 'thumb-%03d.png'),
  ]);

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'mediaManifest.json'), 'utf8'));
  const byId = Object.fromEntries(manifest.scenes.map((s) => [s.id, s]));
  const busySpecs = [
    {
      name: 'crop-100pct-scene05-options.png',
      sec: (byId[5].startFrame + byId[5].durationInFrames * 0.34) / manifest.fps,
      cropX: 480,
      cropY: 220,
    },
    {
      name: 'crop-100pct-scene08-report.png',
      sec: (byId[8].startFrame + byId[8].durationInFrames * 0.46) / manifest.fps,
      cropX: 480,
      cropY: 240,
    },
    {
      name: 'crop-100pct-scene11-continuity.png',
      sec: (byId[11].startFrame + byId[11].durationInFrames * 0.42) / manifest.fps,
      cropX: 480,
      cropY: 240,
    },
  ];

  for (const b of busySpecs) {
    runFfmpeg([
      '-y',
      '-ss',
      b.sec.toFixed(2),
      '-i',
      FINAL_MP4,
      '-frames:v',
      '1',
      path.join(THUMBS_DIR, `full-${b.name}`),
    ]);
  }

  // Step 3: Stitch timestamped 5x6 contact sheets + exact 100%-pixel 960x540 crops via System.Drawing
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    path.join(__dirname, 'build-review-sheets.ps1'),
  ], { stdio: 'inherit' });

  // Clean temp thumbs & raw intermediate file
  fs.rmSync(THUMBS_DIR, { recursive: true, force: true });
  if (fs.existsSync(RAW_MP4) && fs.existsSync(FINAL_MP4) && fs.statSync(FINAL_MP4).size > 1024 * 1024) {
    fs.unlinkSync(RAW_MP4);
  }
  console.log(`\nReview assets ready in ${REVIEW_DIR}\n`);
}

main().catch((err) => {
  console.error('\nAudio mastering / review export failed:', err);
  process.exit(1);
});
