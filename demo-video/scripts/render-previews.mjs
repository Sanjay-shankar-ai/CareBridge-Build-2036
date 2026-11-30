#!/usr/bin/env node
// Renders keyframe still PNGs for EVERY single scene (1 through 13) plus key secondary states
// in ONE fast bundled Remotion render pass so every frame can be visually reviewed at 100% zoom
// before committing to the full 60fps master export.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'mediaManifest.json'), 'utf8'));
const OUT_DIR = path.join(ROOT, 'out', 'previews');

function pickPreviewTargets(manifest) {
  const byId = Object.fromEntries(manifest.scenes.map((s) => [s.id, s]));
  const atPct = (id, pct) => {
    const s = byId[id];
    return Math.min(manifest.totalFrames - 1, s.startFrame + Math.round(s.durationInFrames * pct));
  };

  return [
    { name: 'scene-01-open.png', frame: atPct(1, 0.42) },
    { name: 'scene-02-steps.png', frame: atPct(2, 0.36) },
    { name: 'scene-03-conversation.png', frame: atPct(3, 0.55) },
    { name: 'scene-04a-tamil-composer.png', frame: atPct(4, 0.36) },
    { name: 'scene-04b-symptom-summary.png', frame: atPct(4, 0.80) },
    { name: 'scene-05a-four-options.png', frame: atPct(5, 0.34) },
    { name: 'scene-05b-booked.png', frame: atPct(5, 0.88) },
    { name: 'scene-06-doctor-brief.png', frame: atPct(6, 0.44) },
    { name: 'scene-07a-why-test.png', frame: atPct(7, 0.36) },
    { name: 'scene-07b-labs.png', frame: atPct(7, 0.62) },
    { name: 'scene-08a-report-bars.png', frame: atPct(8, 0.46) },
    { name: 'scene-08b-critical-alert.png', frame: atPct(8, 0.82) },
    { name: 'scene-09-followup-ladder.png', frame: atPct(9, 0.78) },
    { name: 'scene-10-caregiver.png', frame: atPct(10, 0.68) },
    { name: 'scene-11a-continuity.png', frame: atPct(11, 0.42) },
    { name: 'scene-11b-outreach.png', frame: atPct(11, 0.82) },
    { name: 'scene-12-trust.png', frame: atPct(12, 0.60) },
    { name: 'scene-13-finale.png', frame: atPct(13, 0.58) },
  ];
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('\nBundling CareBridgeLaunch for 13-scene still preview pass...');
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, 'src', 'index.js'),
    webpackOverride: (cfg) => ({ ...cfg, devtool: false }),
  });

  const browser = await openBrowser('chrome');
  try {
    const composition = await selectComposition({
      serveUrl,
      id: 'CareBridgeLaunch',
      puppeteerInstance: browser,
    });

    const targets = pickPreviewTargets(MANIFEST);
    console.log(`Rendering ${targets.length} full-HD (1920x1080) scene stills...\n`);

    for (const t of targets) {
      const outPath = path.join(OUT_DIR, t.name);
      await renderStill({
        composition,
        serveUrl,
        output: outPath,
        frame: t.frame,
        imageFormat: 'png',
        puppeteerInstance: browser,
      });
      console.log(`  [ok] ${t.name.padEnd(32)} frame=${String(t.frame).padStart(5)} (${(t.frame / MANIFEST.fps).toFixed(1)}s)`);
    }
    console.log(`\nSaved ${targets.length} scene stills to ${OUT_DIR}\n`);
  } finally {
    await browser.close({ silent: true });
  }
}

main().catch((err) => {
  console.error('\nPreview render failed:', err);
  process.exit(1);
});
