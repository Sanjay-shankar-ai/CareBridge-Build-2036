# CareBridge Launch Film (`/demo-video`)

A 2 minute 55 second (`175s`) Apple / Linear / Stripe–style product launch film for **CareBridge** built with **Remotion** and **ElevenLabs** (`eleven_multilingual_v2`).

- **Palette**: Cream `#F6F1E4`, Deep Olive `#4A5A2A`, Warm Charcoal `#2B2A26`, Sand `#E9E1CC`, Sage `#9AAA7A`, Muted Terracotta `#B4623F` (alerts only).
- **Typography**: Fraunces (serif headlines), DM Sans (UI & captions), Noto Sans Tamil & Noto Sans Devanagari (Indic script clarity).
- **Audio-driven timing**: Scene lengths are computed automatically from the real ElevenLabs MP3 durations via `calculateMetadata` (`src/data/mediaManifest.json`), adjusting only hold pauses so the film lands at `175s ± 3s` without changing voice speed.
- **Audio-reactive motif**: A silky olive waveform ribbon (`src/components/VoiceRibbon.jsx`) reacts directly to each scene's generated voiceover amplitude via `@remotion/media-utils`.

---

## Quick Start

### 1. Install dependencies
```bash
cd demo-video
npm install
```

### 2. Configure ElevenLabs (`.env`)
Copy `.env.example` to `.env` and paste your API key (`.env` is gitignored and never logged):
```bash
cp .env.example .env
```
Inside `demo-video/.env`:
```env
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
ELEVENLABS_VOICE_ID=GoGUcAZovo4MFeLxJdZd
```

### 3. Generate the voiceover (`scene-1.mp3` … `scene-13.mp3`)
```bash
npm run voiceover
```
- Uses `eleven_multilingual_v2`, stability `0.5`, similarity `0.75`, low style `0.08`, and `0.4s` silence padding between lines.
- Skips already generated MP3s automatically. Pass `npm run voiceover -- --force` to regenerate all clips.
- Prints the full per-scene breakdown and final total runtime.

### 4. (Optional) Add real screen recordings & ambient music
If you want to drop real app captures into Scenes 4, 5, or 8, save them in `public/clips/`:
- `public/clips/clip-speak.mp4` — Scene 4 (Lakshmi dictating in Tamil via Wispr Flow)
- `public/clips/clip-options.mp4` — Scene 5 (Four doctor options & voice confirmation)
- `public/clips/clip-report.mp4` — Scene 8 (Report Dashboard with range bars & trends)

If any clip file is absent, Remotion automatically renders the rebuilt, pixel-clean animated CareBridge UI for that scene instead.

Optional ambient music bed:
- Drop a calm instrumental track at `public/audio/music.mp3`. It automatically ducks underneath the voiceover and fades gently at the open and close. If missing, the film renders cleanly without music.

Subtle UI sound effects (`sfx-click.wav`, `sfx-whoosh.wav`, `sfx-chime.wav`) are pre-generated in `public/audio/` (regenerate anytime with `npm run sfx`).

### 5. Preview in Remotion Studio
```bash
npm run preview
```

### 6. Render Final Export
- **1080p ProRes-quality H.264** (`out/carebridge-demo.mp4`, CRF 16, yuv420p):
  ```bash
  npm run render
  ```
- **4K UHD 3840×2160 H.264** (`out/carebridge-demo-4k.mp4`):
  ```bash
  npm run render:4k
  ```
