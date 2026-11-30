// Built-in Microphone STT Fallback Interface.
// Primary dictation comes from Wispr Flow typing directly into the focused composer textarea.
// Swap the implementation inside `createVoiceSession` with a Wispr WebSocket or server STT
// without touching any UI component.

import { LANG_TO_BCP47 } from '../mock/i18nReplies';

const DEMO_FALLBACK_LINES = [
  'I have been feeling dizzy for three days and tired when climbing stairs',
  'மூன்று நாட்களாக தலை சுற்றல் மற்றும் மாடி ஏறும்போது சோர்வாக இருக்கிறது',
  'मुझे तीन दिनों से चक्कर आ रहे हैं और सीढ़ियाँ चढ़ने में थकान लगती है',
];

let demoCounter = 0;

export function isBuiltInSpeechSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Creates a built-in microphone capture session.
 * Uses browser Web Speech API when available, or a graceful mock dictation fallback
 * so the mic button always demonstrates live partial -> final dictation smoothly.
 */
export function createVoiceSession({
  lang = 'en',
  onPartial,
  onFinal,
  onError,
  onEnd,
} = {}) {
  let recognition = null;
  let mockTimers = [];
  let stopped = false;

  const clearMockTimers = () => {
    mockTimers.forEach((id) => clearTimeout(id));
    mockTimers = [];
  };

  return {
    start() {
      stopped = false;
      const SR =
        typeof window !== 'undefined'
          ? window.SpeechRecognition || window.webkitSpeechRecognition
          : null;

      if (SR) {
        try {
          recognition = new SR();
          recognition.lang = LANG_TO_BCP47[lang] || 'en-IN';
          recognition.interimResults = true;
          recognition.continuous = false;
          recognition.maxAlternatives = 1;

          let latestTranscript = '';

          recognition.onresult = (event) => {
            if (stopped) return;
            let interim = '';
            let finalText = '';
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
              const res = event.results[i];
              if (res.isFinal) {
                finalText += res[0].transcript;
              } else {
                interim += res[0].transcript;
              }
            }
            const combined = (finalText || interim).trim();
            if (combined) {
              latestTranscript = combined;
              onPartial?.(combined);
            }
          };

          recognition.onerror = (ev) => {
            if (stopped) return;
            if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
              onError?.(
                'Microphone access was blocked. You can still use your Wispr Flow shortcut or type below.'
              );
            } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
              onError?.('Could not hear clearly. Please try again or use your Wispr shortcut.');
            }
            onEnd?.();
          };

          recognition.onend = () => {
            if (!stopped && latestTranscript) {
              onFinal?.(latestTranscript);
            }
            onEnd?.();
          };

          recognition.start();
          return;
        } catch {
          // Fall through to graceful mock dictation if SpeechRecognition fails to boot
        }
      }

      // Mock STT fallback (simulates live partial streaming into the composer without auto-sending)
      const sample = DEMO_FALLBACK_LINES[demoCounter % DEMO_FALLBACK_LINES.length];
      demoCounter += 1;
      const words = sample.split(' ');
      let built = '';

      words.forEach((word, idx) => {
        const id = setTimeout(() => {
          if (stopped) return;
          built = built ? `${built} ${word}` : word;
          onPartial?.(built);
          if (idx === words.length - 1) {
            onFinal?.(built);
            onEnd?.();
          }
        }, 160 * (idx + 1));
        mockTimers.push(id);
      });
    },

    stop() {
      stopped = true;
      clearMockTimers();
      if (recognition) {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
        recognition = null;
      }
      onEnd?.();
    },

    cancel() {
      stopped = true;
      clearMockTimers();
      if (recognition) {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
        recognition = null;
      }
    },
  };
}
