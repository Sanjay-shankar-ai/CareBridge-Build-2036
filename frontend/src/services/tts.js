// Speech Output (TTS) Service — Soft, calm, and warm browser speechSynthesis implementation.
// Selects natural/neural warm voices (e.g. Neerja, Swara, Pallavi, Shruti, Google, Aria, Samantha),
// applies gentle pacing, warmer pitch, softer volume, and calm breath pauses between sentences.
// Replace `speakChunk` with a server TTS call (Gemini TTS / Cloud TTS) later without changing components.

import { LANG_TO_BCP47 } from '../mock/i18nReplies.js';

const SETTINGS_KEY = 'carebridge_tts_settings_v2';

export const VOICE_TONE_PRESETS = {
  soft_warm: {
    id: 'soft_warm',
    label: 'Soft & calm',
    description: 'Gentle pace, warm pitch, soothing breath pauses',
    baseRate: 0.88,
    pitch: 0.93,
    volume: 0.84,
    sentencePauseMs: 260,
    sequencePauseMs: 360,
  },
  extra_gentle: {
    id: 'extra_gentle',
    label: 'Extra gentle',
    description: 'Unhurried, comforting cadence ideal for seniors',
    baseRate: 0.8,
    pitch: 0.91,
    volume: 0.82,
    sentencePauseMs: 340,
    sequencePauseMs: 420,
  },
  warm_steady: {
    id: 'warm_steady',
    label: 'Warm & steady',
    description: 'Clear conversational warmth with a natural flow',
    baseRate: 0.96,
    pitch: 0.96,
    volume: 0.9,
    sentencePauseMs: 180,
    sequencePauseMs: 260,
  },
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        speed: typeof parsed.speed === 'number' ? parsed.speed : 1.0,
        muted: Boolean(parsed.muted),
        tone: VOICE_TONE_PRESETS[parsed.tone] ? parsed.tone : 'soft_warm',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { speed: 1.0, muted: false, tone: 'soft_warm' };
}

function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

let settings = loadSettings();
let currentSessionId = 0;
let speakingState = { active: false, tag: null, activeVoiceName: '' };
const listeners = new Set();

function notify() {
  const snapshot = { ...speakingState, ...settings };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

// Wait briefly for browser speechSynthesis voices to hydrate (avoids harsh fallback voice on first utterance)
function ensureVoicesLoaded() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const existing = window.speechSynthesis.getVoices();
  if (existing && existing.length > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve(window.speechSynthesis.getVoices() || []);
    };
    const timer = setTimeout(done, 450);
    const handler = () => {
      clearTimeout(timer);
      done();
    };
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', handler, { once: true });
    } else {
      window.speechSynthesis.onvoiceschanged = handler;
    }
  });
}

// Preferred warm, soft, neural/natural voices per language (and penalizing harsh legacy SAPI voices)
const WARM_VOICE_HINTS = [
  'neerja',
  'swara',
  'pallavi',
  'shruti',
  'kavya',
  'ananya',
  'veena',
  'heera',
  'lekha',
  'vani',
  'chitra',
  'aria',
  'jenny',
  'sara',
  'ava',
  'emma',
  'sonia',
  'libby',
  'samantha',
  'karen',
  'moira',
  'tessa',
  'google uk english female',
  'google हिन्दी',
  'google தமிழ்',
  'google తెలుగు',
];

const HARSH_VOICE_HINTS = [
  'david',
  'mark',
  'zira',
  'ravi',
  'hemant',
  'valluvar',
  'espeak',
  'compact',
  'prabhat',
  'madhur',
  'mohan',
];

function scoreVoice(voice, langCode) {
  const name = (voice.name || '').toLowerCase();
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const target = (LANG_TO_BCP47[langCode] || 'en-IN').toLowerCase();
  const prefix = target.split('-')[0];

  let score = 0;

  // Language match
  if (lang === target) score += 50;
  else if (lang.startsWith(`${prefix}-in`)) score += 45;
  else if (lang.startsWith(prefix)) score += 32;
  else if (langCode === 'en' && lang.startsWith('en-gb')) score += 28;
  else if (langCode === 'en' && lang.startsWith('en-us')) score += 24;
  else return -100; // Wrong language family

  // Strong boost for Neural / Natural / Online / Google cloud voices (dramatically softer & warmer)
  if (/natural|neural|online|wavenet/.test(name)) score += 60;
  else if (/google/.test(name)) score += 42;

  // Boost for warm, gentle personas
  if (WARM_VOICE_HINTS.some((hint) => name.includes(hint))) {
    score += 34;
  }

  // Penalize robotic legacy desktop SAPI voices
  if (HARSH_VOICE_HINTS.some((hint) => name.includes(hint))) {
    score -= 45;
  }
  if (/desktop/.test(name) && !/natural|online/.test(name)) {
    score -= 18;
  }

  return score;
}

export function pickWarmVoice(langCode, voiceList) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = voiceList && voiceList.length ? voiceList : window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const ranked = voices
    .map((v) => ({ voice: v, score: scoreVoice(v, langCode) }))
    .filter((entry) => entry.score > -50)
    .sort((a, b) => b.score - a.score);

  if (ranked.length > 0) return ranked[0].voice;

  // Fallback to best English warm voice if browser has no Indic voice installed
  const enRanked = voices
    .map((v) => ({ voice: v, score: scoreVoice(v, 'en') }))
    .sort((a, b) => b.score - a.score);
  return enRanked[0]?.voice || voices[0];
}

/**
 * Soften punctuation and abbreviations so speech sounds calm, natural, and unhurried
 * (prevents harsh stops on "Dr." and reads symbols like "₹500" or "—" gently).
 */
function softenTextForSpeech(text, langCode) {
  let out = (text || '')
    .replace(/\s+/g, ' ')
    .replace(/[—–·|;]+/g, ', ')
    .replace(/:\s+/g, ', ')
    .replace(/“|”|"/g, '')
    .trim();

  if (langCode === 'en') {
    out = out
      .replace(/₹\s*(\d[\d,]*)/g, '$1 rupees')
      .replace(/\bDr\.\s*/g, 'Doctor ')
      .replace(/\bMr\.\s*/g, 'Mister ')
      .replace(/\bMrs\.\s*/g, 'Missus ');
  } else {
    out = out.replace(/₹\s*(\d[\d,]*)/g, '$1');
  }

  return out;
}

/**
 * Split text into calm natural sentences without breaking on abbreviations like "Dr." or decimals like "10.4".
 */
function splitSentences(text, langCode) {
  const softened = softenTextForSpeech(text, langCode);
  if (!softened) return [];

  // Protect decimal numbers (e.g. 10.4) and common abbreviations before splitting
  const protectedText = softened
    .replace(/(\d)\.(\d)/g, '$1__DOT__$2')
    .replace(/\b(Dr|Mr|Mrs|Ms|St)\./gi, '$1__DOT__');

  const parts = protectedText.match(/[^.!?।]+[.!?।]*/g) || [protectedText];
  return parts
    .map((p) => p.replace(/__DOT__/g, '.').trim())
    .filter(Boolean);
}

function breathPause(ms, sessionId) {
  return new Promise((resolve) => {
    if (!ms || ms <= 0 || sessionId !== currentSessionId) {
      resolve();
      return;
    }
    setTimeout(resolve, ms);
  });
}

function speakChunk(chunk, langCode, sessionId, voiceList) {
  return new Promise((resolve) => {
    if (sessionId !== currentSessionId || settings.muted) {
      resolve(false);
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      const timer = setTimeout(() => resolve(sessionId === currentSessionId), 420);
      if (sessionId !== currentSessionId) clearTimeout(timer);
      return;
    }

    const synth = window.speechSynthesis;
    const preset = VOICE_TONE_PRESETS[settings.tone] || VOICE_TONE_PRESETS.soft_warm;
    const utter = new SpeechSynthesisUtterance(chunk);
    const voice = pickWarmVoice(langCode, voiceList);

    if (voice) {
      utter.voice = voice;
      if (speakingState.activeVoiceName !== voice.name) {
        speakingState = { ...speakingState, activeVoiceName: voice.name };
        notify();
      }
    }

    utter.lang = LANG_TO_BCP47[langCode] || 'en-IN';

    // Combine soft calm base rate with user speed multiplier (clamped for natural warmth)
    const effectiveRate = (preset.baseRate || 0.88) * (settings.speed || 1.0);
    utter.rate = Math.max(0.72, Math.min(1.18, Number(effectiveRate.toFixed(2))));
    utter.pitch = preset.pitch ?? 0.93;
    utter.volume = preset.volume ?? 0.84;

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const safetyMs = Math.max(5200, chunk.length * 135);
    const watchdog = setTimeout(() => finish(sessionId === currentSessionId), safetyMs);

    utter.onend = () => {
      clearTimeout(watchdog);
      finish(sessionId === currentSessionId);
    };
    utter.onerror = () => {
      clearTimeout(watchdog);
      finish(false);
    };

    try {
      synth.speak(utter);
    } catch {
      clearTimeout(watchdog);
      finish(false);
    }
  });
}

export const ttsService = {
  subscribe(listener) {
    listeners.add(listener);
    listener({ ...speakingState, ...settings });
    return () => listeners.delete(listener);
  },

  getState() {
    return { ...speakingState, ...settings };
  },

  setSpeed(speed) {
    settings = { ...settings, speed: Number(speed) || 1.0 };
    saveSettings(settings);
    notify();
  },

  setTone(toneId) {
    if (!VOICE_TONE_PRESETS[toneId]) return;
    settings = { ...settings, tone: toneId };
    saveSettings(settings);
    notify();
  },

  setMuted(muted) {
    settings = { ...settings, muted: Boolean(muted) };
    saveSettings(settings);
    if (settings.muted) {
      this.stop();
    } else {
      notify();
    }
  },

  stop() {
    currentSessionId += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (speakingState.active || speakingState.tag !== null) {
      speakingState = { ...speakingState, active: false, tag: null };
      notify();
    }
  },

  /**
   * Speak a single assistant reply softly and calmly, with gentle breath pauses between sentences.
   */
  async speak(text, lang = 'en', { tag = 'message', onDone } = {}) {
    if (!text || !text.trim()) return;
    this.stop();
    if (settings.muted) {
      onDone?.();
      return;
    }

    const sessionId = ++currentSessionId;
    speakingState = { ...speakingState, active: true, tag };
    notify();

    const voiceList = await ensureVoicesLoaded();
    if (sessionId !== currentSessionId) return;

    const preset = VOICE_TONE_PRESETS[settings.tone] || VOICE_TONE_PRESETS.soft_warm;
    const chunks = splitSentences(text, lang);

    for (let i = 0; i < chunks.length; i += 1) {
      if (sessionId !== currentSessionId) break;
      await speakChunk(chunks[i], lang, sessionId, voiceList);
      if (i < chunks.length - 1 && sessionId === currentSessionId) {
        await breathPause(preset.sentencePauseMs, sessionId);
      }
    }

    if (sessionId === currentSessionId) {
      speakingState = { ...speakingState, active: false, tag: null };
      notify();
      onDone?.();
    }
  },

  /**
   * Read an ordered list of items (e.g., the 4 appointment option cards) one by one
   * with a calm pause between cards, highlighting the active card in sync.
   */
  async speakSequence(items, lang = 'en', { tag = 'sequence', onItemStart, onDone } = {}) {
    if (!Array.isArray(items) || !items.length) {
      onDone?.();
      return;
    }
    this.stop();
    if (settings.muted) {
      onDone?.();
      return;
    }

    const sessionId = ++currentSessionId;
    speakingState = { ...speakingState, active: true, tag };
    notify();

    const voiceList = await ensureVoicesLoaded();
    if (sessionId !== currentSessionId) return;

    const preset = VOICE_TONE_PRESETS[settings.tone] || VOICE_TONE_PRESETS.soft_warm;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (sessionId !== currentSessionId) break;
      onItemStart?.(item.id);
      const softened = softenTextForSpeech(item.text, lang);
      await speakChunk(softened, lang, sessionId, voiceList);
      if (i < items.length - 1 && sessionId === currentSessionId) {
        await breathPause(preset.sequencePauseMs, sessionId);
      }
    }

    if (sessionId === currentSessionId) {
      onItemStart?.(null);
      speakingState = { ...speakingState, active: false, tag: null };
      notify();
      onDone?.();
    }
  },
};

export default ttsService;
