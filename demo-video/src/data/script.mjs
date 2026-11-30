// CareBridge Product Launch Film — Exact 13-Scene Voiceover Script & 60fps Timeline Defaults
// Target total duration: 175.0 seconds (2m 55s) at 60fps (10,500 frames), accounting for
// TransitionSeries overlaps. Real durations and word-level timestamps from ElevenLabs
// override defaults automatically via scripts/generate-voiceover.mjs + scripts/scan-media.mjs.

export const FPS = 60;
export const TARGET_DURATION_SEC = 175;
export const SILENCE_GAP_SEC = 0.4;
export const TRANSITION_FRAMES = 24; // 0.40s smooth transition between scenes

export const SCENES = [
  {
    id: 1,
    slug: 'open',
    title: 'Opening — Just say what’s wrong',
    targetSec: 9.5,
    minHoldSec: 1.2,
    weight: 1.0,
    clip: null,
    text: "Everyone deserves to be understood when they're unwell. And the easiest way to be understood is to speak, in your own language.",
  },
  {
    id: 2,
    slug: 'steps',
    title: 'Six steps — A lot to carry',
    targetSec: 15.0,
    minHoldSec: 1.1,
    weight: 1.3,
    clip: null,
    text: "Seeing a doctor today asks a lot. Searching, comparing, booking, remembering tests, uploading reports, making sense of medical terms. That's a lot to carry, especially when you're not feeling well.",
  },
  {
    id: 3,
    slug: 'conversation',
    title: 'CareBridge — One conversation',
    targetSec: 9.5,
    minHoldSec: 1.1,
    weight: 1.0,
    clip: null,
    text: "CareBridge is a voice-first healthcare journey. One conversation, in the language you're most comfortable with. You just say what's wrong.",
  },
  {
    id: 4,
    slug: 'speak',
    title: 'Speaking in Tamil with Wispr Flow',
    targetSec: 17.5,
    minHoldSec: 1.3,
    weight: 1.5,
    clip: 'clips/clip-speak.mp4',
    text: 'Here, Lakshmi speaks in Tamil using Wispr Flow. Her words appear instantly in the chat. CareBridge writes a clear symptom summary and watches for warning signs, like chest pain or trouble breathing, so urgent cases are escalated right away.',
  },
  {
    id: 5,
    slug: 'options',
    title: 'Four clear options & voice confirmation',
    targetSec: 22.0,
    minHoldSec: 1.5,
    weight: 1.7,
    clip: 'clips/clip-options.mp4',
    text: "Next, she hears four clear options: the earliest slot, the best fit, the lowest cost, and her own doctor. She says, the second one. CareBridge asks, should I confirm? She says yes, and it's booked. Anything important is always confirmed by voice first.",
  },
  {
    id: 6,
    slug: 'doctor-brief',
    title: 'Doctor one-page pre-visit brief',
    targetSec: 13.5,
    minHoldSec: 1.1,
    weight: 1.1,
    clip: null,
    text: "Before the visit, the doctor gets a one-page brief: symptoms, history, medicines, and Lakshmi's own questions. So the consultation time goes to caring for her, not to asking the basics.",
  },
  {
    id: 7,
    slug: 'tests',
    title: 'Test order, nearby labs & fasting prep',
    targetSec: 13.0,
    minHoldSec: 1.1,
    weight: 1.1,
    clip: null,
    text: 'The doctor orders a test. Lakshmi hears, in simple words, why it matters. She sees nearby labs with prices and slots, and gets a reminder with preparation instructions, like fasting.',
  },
  {
    id: 8,
    slug: 'report',
    title: 'Report dashboard, range bars & gentle critical alert',
    targetSec: 22.5,
    minHoldSec: 1.4,
    weight: 1.6,
    clip: 'clips/clip-report.mp4',
    text: 'After the test, she uploads the report. CareBridge reads every value and explains it in plain language: what is normal, what is slightly off, and what needs attention. It never diagnoses. If something is critical, it gently tells her to contact her doctor right away. And she can ask questions about the report, by voice, any time.',
  },
  {
    id: 9,
    slug: 'followup',
    title: 'Gentle follow-ups & reaching out',
    targetSec: 14.5,
    minHoldSec: 1.0,
    weight: 1.1,
    clip: null,
    text: "Then gentle follow-ups begin. Did you do the test? Did you upload the report? Did you take your medicine? If there's no reply, CareBridge reaches out in more ways: a voice call, a message, and, with consent, a family member.",
  },
  {
    id: 10,
    slug: 'caregiver',
    title: 'Caregiver mode with consent',
    targetSec: 9.0,
    minHoldSec: 0.9,
    weight: 0.9,
    clip: null,
    text: 'In caregiver mode, a relative can receive reminders and help, with her consent, and every action is clearly shown.',
  },
  {
    id: 11,
    slug: 'continuity',
    title: 'Care that keeps in touch',
    targetSec: 12.0,
    minHoldSec: 1.1,
    weight: 1.1,
    clip: null,
    text: 'Clinics get a continuity dashboard. They can see who might need a helping hand: a test still pending, a report not yet uploaded. And they can reach out with kindness before it becomes a worry.',
  },
  {
    id: 12,
    slug: 'care',
    title: 'Built with care',
    targetSec: 13.5,
    minHoldSec: 1.0,
    weight: 1.0,
    clip: null,
    text: 'CareBridge is built with care. It explains, it never diagnoses. It confirms before it acts. And a human is always one tap away. Just voice, in your own language.',
  },
  {
    id: 13,
    slug: 'finale',
    title: 'CareBridge — Just say what’s wrong',
    targetSec: 6.2,
    minHoldSec: 3.5,
    weight: 0.8,
    clip: null,
    text: "CareBridge. Just say what's wrong.",
  },
];

/**
 * Fallback proportional word-level Caption array (compatible with @remotion/captions)
 * used only when ElevenLabs character timestamps are unavailable.
 */
export function buildProportionalWordCaptions(text, audioDurationSec, leadInSec = 0.25) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const weights = words.map((w) => {
    const base = Math.max(2.5, w.length);
    const pause = /[.!?]$/.test(w) ? 4.2 : /[,;:]$/.test(w) ? 2.2 : 0;
    return base + pause;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cursorMs = Math.round(leadInSec * 1000);
  const totalMs = Math.round(audioDurationSec * 1000);

  return words.map((word, idx) => {
    const durMs = Math.max(90, Math.round((weights[idx] / totalWeight) * totalMs));
    const startMs = cursorMs;
    const endMs = startMs + durMs;
    cursorMs = endMs;
    return {
      text: idx === 0 ? word : ` ${word}`,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: 1,
    };
  });
}

/**
 * Converts ElevenLabs character-level alignment arrays into @remotion/captions
 * word-level Caption entries shifted by leadInSec.
 */
export function buildWordCaptionsFromAlignment(alignment, leadInSec = 0.25) {
  const chars = alignment?.characters || [];
  const starts = alignment?.character_start_times_seconds || [];
  const ends = alignment?.character_end_times_seconds || [];
  if (!chars.length || chars.length !== starts.length || chars.length !== ends.length) {
    return null;
  }

  const offsetMs = Math.round(leadInSec * 1000);
  const words = [];
  let buf = '';
  let wordStartSec = null;
  let wordEndSec = null;

  const flush = () => {
    const trimmed = buf.trim();
    if (!trimmed || wordStartSec === null || wordEndSec === null) {
      buf = '';
      wordStartSec = null;
      wordEndSec = null;
      return;
    }
    const startMs = offsetMs + Math.round(wordStartSec * 1000);
    const endMs = Math.max(startMs + 60, offsetMs + Math.round(wordEndSec * 1000));
    words.push({
      text: words.length === 0 ? trimmed : ` ${trimmed}`,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: 1,
    });
    buf = '';
    wordStartSec = null;
    wordEndSec = null;
  };

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      flush();
    } else {
      if (wordStartSec === null) wordStartSec = starts[i];
      wordEndSec = ends[i];
      buf += ch;
    }
  }
  flush();

  return words.length > 0 ? words : null;
}
