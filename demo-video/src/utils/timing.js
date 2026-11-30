/**
 * Finds the exact 60fps frame when a spoken word/phrase begins inside scene.words
 * (from ElevenLabs character alignment timestamps), with a clean fallback frame.
 */
export function findPhraseFrame(words, phrase, fallbackFrame, fps = 60, offsetFrames = 0) {
  if (!Array.isArray(words) || words.length === 0) return fallbackFrame;
  const targets = phrase
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9']/g, ''))
    .filter(Boolean);
  if (targets.length === 0) return fallbackFrame;

  const cleaned = words.map((w) => ({
    raw: w,
    clean: String(w.text || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9']/g, ''),
  }));

  for (let i = 0; i <= cleaned.length - targets.length; i += 1) {
    let matched = true;
    for (let j = 0; j < targets.length; j += 1) {
      if (!cleaned[i + j].clean.startsWith(targets[j])) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return Math.max(0, Math.round((cleaned[i].raw.startMs / 1000) * fps) + offsetFrames);
    }
  }
  return fallbackFrame;
}
