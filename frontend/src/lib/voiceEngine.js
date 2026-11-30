import { API_BASE, apiFetch, getStoredToken } from './api';

const LOCALE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

function pcm16ToWavBuffer(pcmBuffer, sampleRate = 16000) {
  const pcmBytes = new Uint8Array(pcmBuffer);
  const wav = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(wav);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.length, true);

  new Uint8Array(wav, 44).set(pcmBytes);
  return wav;
}

function pcm16ToWavBase64(pcmBuffer, sampleRate = 16000) {
  const wav = pcm16ToWavBuffer(pcmBuffer, sampleRate);
  let binary = '';
  const bytes = new Uint8Array(wav);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function concatPcmBuffers(buffers) {
  const totalBytes = buffers.reduce((sum, b) => sum + b.byteLength, 0);
  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const b of buffers) {
    out.set(new Uint8Array(b), offset);
    offset += b.byteLength;
  }
  return out.buffer;
}

/**
 * Sentence-queued TTS player supporting:
 * - Gemini TTS / Google Cloud TTS audio (matched to patient language & speed)
 * - Active bubble + option-card highlighting via onSegmentChange(meta)
 * - Completion callback onAllFinished() (used to auto-open mic after confirmation speech)
 * - Instant barge-in cancellation via stopAll()
 */
export class SpeechPlayer {
  constructor({ onSpeakingChange, onSegmentChange, onPlaybackIdle } = {}) {
    this.onSpeakingChange = onSpeakingChange || (() => {});
    this.onSegmentChange = onSegmentChange || (() => {});
    this.onPlaybackIdle = onPlaybackIdle || (() => {});
    this.queue = [];
    this.playing = false;
    this.muted = false;
    this.speed = 1.0;
    this.currentAudio = null;
    this.abortController = null;
    this.generation = 0;
    this.pendingOnComplete = null;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  setSpeed(speed) {
    this.speed = speed;
    if (this.currentAudio) {
      this.currentAudio.playbackRate = speed;
    }
  }

  /**
   * True Barge-In: immediately halts audio playback, aborts in-flight TTS,
   * clears highlights, and cancels any queued auto-open callbacks.
   */
  stopAll() {
    this.generation += 1;
    this.queue = [];
    this.pendingOnComplete = null;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.onSegmentChange(null);
    if (this.playing) {
      this.playing = false;
      this.onSpeakingChange(false);
    }
  }

  enqueueSentence(text, language = 'en', meta = null, onComplete = null) {
    const clean = (text || '').trim();
    if (!clean) return;
    if (this.muted) {
      if (onComplete) setTimeout(() => onComplete(), 150);
      return;
    }
    this.queue.push({ text: clean, language, meta });
    if (onComplete) {
      this.pendingOnComplete = onComplete;
    }
    if (!this.playing) {
      this._drain();
    }
  }

  speakSequence(segments, { interrupt = true, onComplete = null } = {}) {
    if (interrupt) this.stopAll();
    const valid = (segments || []).filter((s) => (s.text || '').trim());
    if (valid.length === 0) {
      if (onComplete) setTimeout(() => onComplete(), 120);
      return;
    }
    if (this.muted) {
      if (onComplete) setTimeout(() => onComplete(), 180);
      return;
    }
    valid.forEach((seg) => {
      this.queue.push({
        text: seg.text.trim(),
        language: seg.language || 'en',
        meta: seg.meta || null,
      });
    });
    if (onComplete) {
      this.pendingOnComplete = onComplete;
    }
    if (!this.playing) {
      this._drain();
    }
  }

  async _drain() {
    if (this.playing || this.muted) return;
    this.playing = true;
    this.onSpeakingChange(true);
    const myGen = this.generation;

    while (this.queue.length > 0 && this.generation === myGen && !this.muted) {
      const item = this.queue.shift();
      this.onSegmentChange(item.meta || null);

      try {
        this.abortController = new AbortController();
        const token = getStoredToken();
        const res = await fetch(`${API_BASE}/voice/tts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            text: item.text,
            language: item.language,
            speed: this.speed,
          }),
          signal: this.abortController.signal,
        });

        if (this.generation !== myGen || this.muted) break;

        if (res.ok) {
          const data = await res.json();
          if (data.audio_base64 && data.mime_type) {
            await this._playBase64Audio(data.audio_base64, data.mime_type, myGen);
            continue;
          }
        }
        await this._playBrowserSpeech(item.text, item.language, myGen);
      } catch {
        if (this.generation !== myGen || this.muted) break;
        await this._playBrowserSpeech(item.text, item.language, myGen);
      }
    }

    if (this.generation === myGen) {
      this.playing = false;
      this.onSegmentChange(null);
      this.onSpeakingChange(false);
      const cb = this.pendingOnComplete;
      this.pendingOnComplete = null;
      if (cb) cb();
      this.onPlaybackIdle();
    }
  }

  _playBase64Audio(base64Data, mimeType, myGen) {
    return new Promise((resolve) => {
      if (this.generation !== myGen) return resolve();
      const audio = new Audio(`data:${mimeType};base64,${base64Data}`);
      audio.playbackRate = this.speed;
      this.currentAudio = audio;
      const done = () => {
        if (this.currentAudio === audio) this.currentAudio = null;
        resolve();
      };
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    });
  }

  _playBrowserSpeech(text, language, myGen) {
    return new Promise((resolve) => {
      if (this.generation !== myGen || !('speechSynthesis' in window)) {
        return resolve();
      }
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = LOCALE_MAP[language] || 'en-IN';
        utter.rate = this.speed;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }
}

/**
 * Voice Capture Session:
 * - Primary: Wispr Flow WebSocket API (/api/voice/wispr-token -> client_ws) when WISPR_API_KEY is configured
 * - High-accuracy fallback: Gemini Audio STT (/api/voice/transcribe) via 16 kHz mono WAV AudioWorklet
 * - Optional silence auto-stop (VAD) for hands-free auto-opened Yes/No confirmations
 */
export class VoiceCaptureSession {
  constructor({
    onPartial,
    onFinal,
    onVolume,
    onMode,
    onError,
    language = 'en',
    autoStopOnSilence = false,
  }) {
    this.onPartial = onPartial || (() => {});
    this.onFinal = onFinal || (() => {});
    this.onVolume = onVolume || (() => {});
    this.onMode = onMode || (() => {});
    this.onError = onError || (() => {});
    this.language = language;
    this.autoStopOnSilence = autoStopOnSilence;

    this.active = false;
    this.mode = 'wispr_ws';
    this.ws = null;
    this.audioCtx = null;
    this.mediaStream = null;
    this.workletNode = null;
    this.authenticated = false;
    this.pendingChunks = [];
    this.recordedPcmChunks = [];
    this.packetPosition = 0;
    this.latestTranscript = '';
    this.latestLang = language;
    this.finalEmitted = false;
    this.committing = false;
    this.commitTimeoutId = null;

    // Gentle VAD silence detection for auto-opened confirmation mic
    this.heardSpeech = false;
    this.silenceStartAt = 0;
    this.maxDurationTimer = null;
  }

  async start() {
    if (this.active) return;
    this.active = true;
    this.authenticated = false;
    this.pendingChunks = [];
    this.recordedPcmChunks = [];
    this.packetPosition = 0;
    this.latestTranscript = '';
    this.finalEmitted = false;
    this.committing = false;
    this.heardSpeech = false;
    this.silenceStartAt = 0;

    try {
      const tokenResp = await apiFetch('/voice/wispr-token', { method: 'POST' });
      if (tokenResp.mode === 'wispr_ws' && tokenResp.ws_url && tokenResp.access_token) {
        this.mode = 'wispr_ws';
        this.onMode('wispr_ws');
        await this._startWisprWebSocket(tokenResp);
      } else {
        this.mode = 'gemini_audio';
        this.onMode('gemini_audio');
        await this._startGeminiAudioRecorder();
      }

      if (this.autoStopOnSilence) {
        // Safety cap: stop auto-opened confirmation listen after 9 seconds if user didn't speak
        this.maxDurationTimer = setTimeout(() => {
          if (this.active) {
            this.stop(this.heardSpeech);
          }
        }, 9000);
      }
    } catch (err) {
      this.active = false;
      this._cleanupAll();
      this.onError(err.message || 'Could not access microphone.');
    }
  }

  _handleVolumeForVad(rms) {
    const level = Math.min(1, rms * 5);
    if (this.active) this.onVolume(level);
    if (!this.autoStopOnSilence || !this.active) return;

    const now = Date.now();
    if (rms > 0.032) {
      this.heardSpeech = true;
      this.silenceStartAt = 0;
    } else if (this.heardSpeech) {
      if (!this.silenceStartAt) {
        this.silenceStartAt = now;
      } else if (now - this.silenceStartAt > 1250) {
        this.stop(true);
      }
    }
  }

  async _startGeminiAudioRecorder() {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    this.audioCtx = new AudioContext();
    await this.audioCtx.audioWorklet.addModule('/pcm-processor.js');
    const source = this.audioCtx.createMediaStreamSource(this.mediaStream);
    this.workletNode = new AudioWorkletNode(this.audioCtx, 'carebridge-pcm-processor');
    source.connect(this.workletNode);

    this.workletNode.port.onmessage = async (e) => {
      if (e.data.type === 'volume') {
        this._handleVolumeForVad(e.data.rms);
        return;
      }
      if (e.data.type === 'chunk') {
        this.recordedPcmChunks.push(e.data.pcm);
        return;
      }
      if (e.data.type === 'flushed') {
        await this._transcribeRecordedAudio();
      }
    };
  }

  async _transcribeRecordedAudio() {
    const chunks = this.recordedPcmChunks.splice(0, this.recordedPcmChunks.length);
    this._cleanupMedia();
    if (!chunks.length) {
      this.onError('No audio captured. Tap the mic, speak, then tap stop.');
      return;
    }
    try {
      this.onPartial('Transcribing…', this.language);
      const pcm = concatPcmBuffers(chunks);
      const wavBuf = pcm16ToWavBuffer(pcm, 16000);
      const blob = new Blob([wavBuf], { type: 'audio/wav' });
      const form = new FormData();
      form.append('audio', blob, 'speech.wav');
      form.append('preferred_language', this.language);

      const res = await apiFetch('/voice/transcribe', {
        method: 'POST',
        body: form,
      });
      const text = (res.text || '').trim();
      const detLang = res.detected_language || this.language;
      if (text && !this.finalEmitted) {
        this.finalEmitted = true;
        this.onFinal(text, detLang);
      } else if (!text) {
        this.onError('Could not hear clear words. Tap the mic and try again.');
      }
    } catch (err) {
      this.onError(err.message || 'Voice transcription failed.');
    }
  }

  _sendAudioChunk(chunkData) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const wavB64 = pcm16ToWavBase64(chunkData.pcm, 16000);
    this.ws.send(
      JSON.stringify({
        type: 'append',
        position: this.packetPosition,
        audio_packets: {
          packets: [wavB64],
          volumes: [chunkData.volume],
          packet_duration: chunkData.duration,
          audio_encoding: 'wav',
          byte_encoding: 'base64',
        },
      })
    );
    this.packetPosition += 1;
  }

  _sendCommit() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this._cleanupAll();
      return;
    }
    this.ws.send(
      JSON.stringify({
        type: 'commit',
        total_packets: this.packetPosition,
      })
    );
    this._cleanupMedia();

    this.commitTimeoutId = setTimeout(() => {
      if (!this.finalEmitted) {
        if (this.latestTranscript) {
          this.finalEmitted = true;
          this.onFinal(this.latestTranscript, this.latestLang);
        } else {
          this.onError('Wispr Flow did not return speech text. Please try again.');
        }
      }
      this._cleanupAll();
    }, 10000);
  }

  async _startWisprWebSocket(tokenResp) {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    this.audioCtx = new AudioContext();
    await this.audioCtx.audioWorklet.addModule('/pcm-processor.js');
    const source = this.audioCtx.createMediaStreamSource(this.mediaStream);
    this.workletNode = new AudioWorkletNode(this.audioCtx, 'carebridge-pcm-processor');
    source.connect(this.workletNode);

    this.ws = new WebSocket(tokenResp.ws_url);

    this.ws.onopen = () => {
      this.ws.send(
        JSON.stringify({
          type: 'auth',
          access_token: tokenResp.access_token,
          context: {
            app: { name: 'CareBridge Voice', type: 'ai' },
            dictionary_context: tokenResp.dictionary_context || [],
          },
        })
      );
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.status === 'auth') {
          this.authenticated = true;
          while (this.pendingChunks.length > 0) {
            this._sendAudioChunk(this.pendingChunks.shift());
          }
          if (this.committing) this._sendCommit();
          return;
        }
        if (msg.status === 'text' && msg.body) {
          const txt = (msg.body.text || '').trim();
          const detLang = msg.body.detected_language || this.latestLang;
          if (txt) this.latestTranscript = txt;
          if (detLang) this.latestLang = detLang;

          if (msg.final && !this.finalEmitted) {
            this.finalEmitted = true;
            if (this.latestTranscript) {
              this.onFinal(this.latestTranscript, this.latestLang);
            } else {
              this.onError('No speech detected. Tap the mic and try again.');
            }
            this._cleanupAll();
          } else if (txt) {
            this.onPartial(txt, this.latestLang);
          }
          return;
        }
        if (msg.status === 'error') {
          const detail =
            typeof msg.message === 'string'
              ? msg.message
              : msg.message?.error || 'Wispr Flow returned an error.';
          this.onError(`Wispr Flow error: ${detail}`);
          this._cleanupAll();
        }
      } catch {
        // ignore non-JSON frames
      }
    };

    this.ws.onerror = () => {
      if (!this.finalEmitted) {
        this.onError('Wispr Flow WebSocket failed. Check WISPR_API_KEY and network.');
      }
      this._cleanupAll();
    };

    this.ws.onclose = () => {
      if (this.active && !this.finalEmitted && this.latestTranscript) {
        this.finalEmitted = true;
        this.onFinal(this.latestTranscript, this.latestLang);
      }
      this._cleanupMedia();
    };

    this.workletNode.port.onmessage = (e) => {
      if (e.data.type === 'volume') {
        this._handleVolumeForVad(e.data.rms);
        return;
      }
      if (e.data.type === 'chunk') {
        if (this.authenticated) {
          this._sendAudioChunk(e.data);
        } else {
          this.pendingChunks.push(e.data);
        }
        return;
      }
      if (e.data.type === 'flushed') {
        if (this.authenticated) {
          this._sendCommit();
        } else {
          this.committing = true;
        }
      }
    };
  }

  stop(commit = true) {
    if (!this.active) return;
    this.active = false;
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }

    if (!commit) {
      this._cleanupAll();
      return;
    }

    if (this.workletNode) {
      this.workletNode.port.postMessage({ type: 'flush' });
    } else if (this.mode === 'wispr_ws' && this.authenticated) {
      this._sendCommit();
    } else {
      this._cleanupAll();
    }
  }

  _cleanupMedia() {
    if (this.workletNode) {
      try {
        this.workletNode.disconnect();
      } catch {
        // ignore
      }
      this.workletNode = null;
    }
    if (this.audioCtx) {
      try {
        this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    this.onVolume(0);
  }

  _cleanupAll() {
    this.active = false;
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.commitTimeoutId) {
      clearTimeout(this.commitTimeoutId);
      this.commitTimeoutId = null;
    }
    this._cleanupMedia();
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close();
        }
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}

export async function streamVoiceTurn({
  transcript,
  preferredLanguage,
  actedByCaregiver,
  contextMode = 'general',
  reportId = null,
  onMeta,
  onToken,
  onSentence,
  onDone,
}) {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/voice/turn/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      transcript,
      preferred_language: preferredLanguage,
      acted_by_caregiver: actedByCaregiver,
      context_mode: contextMode,
      report_id: reportId,
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error('Could not stream voice reply.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() || '';

    for (const block of blocks) {
      let eventType = 'message';
      let dataStr = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataStr += line.slice(5).trim();
        }
      }
      if (!dataStr) continue;
      try {
        const payload = JSON.parse(dataStr);
        if (eventType === 'meta' && onMeta) onMeta(payload);
        if (eventType === 'token' && onToken) onToken(payload);
        if (eventType === 'sentence' && onSentence) onSentence(payload);
        if (eventType === 'done' && onDone) onDone(payload);
      } catch {
        // ignore malformed chunk
      }
    }
  }
}
