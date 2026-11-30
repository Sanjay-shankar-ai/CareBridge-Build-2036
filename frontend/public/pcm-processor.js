/**
 * CareBridge AudioWorkletProcessor for Wispr Flow WebSocket API.
 * Captures mic Float32 frames, downsamples to 16 kHz mono Int16 PCM,
 * emits consistent 1-second packets (16,000 samples) + RMS volumes,
 * and supports explicit `flush` on stop so short utterances are never clipped.
 */
class CareBridgePCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    this.chunkSamples = 16000; // 1.0s consistent chunks per Wispr Flow spec
    this.buffer = [];
    this.ratio = sampleRate / this.targetSampleRate;
    this.remainder = 0;

    this.port.onmessage = (event) => {
      if (event.data?.type === 'flush') {
        this._flushRemaining();
      }
    };
  }

  _emitChunk(samples) {
    const int16 = new Int16Array(this.chunkSamples);
    for (let i = 0; i < samples.length && i < this.chunkSamples; i++) {
      int16[i] = samples[i];
    }
    let chunkSq = 0;
    for (let i = 0; i < int16.length; i++) {
      const norm = int16[i] / 32768;
      chunkSq += norm * norm;
    }
    const chunkVol = Math.min(1, Math.sqrt(chunkSq / int16.length) * 4);
    this.port.postMessage(
      {
        type: 'chunk',
        pcm: int16.buffer,
        volume: chunkVol,
        duration: this.chunkSamples / this.targetSampleRate,
      },
      [int16.buffer]
    );
  }

  _flushRemaining() {
    if (this.buffer.length > 0) {
      const remaining = this.buffer.splice(0, this.buffer.length);
      this._emitChunk(remaining);
    }
    this.port.postMessage({ type: 'flushed' });
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];

    // Live RMS level for waveform animation
    let sumSq = 0;
    for (let i = 0; i < channel.length; i++) {
      sumSq += channel[i] * channel[i];
    }
    const rms = Math.sqrt(sumSq / channel.length);
    this.port.postMessage({ type: 'volume', rms });

    // Downsample to 16 kHz mono Int16
    let pos = this.remainder;
    while (pos < channel.length) {
      const idx = Math.floor(pos);
      const sample = Math.max(-1, Math.min(1, channel[idx]));
      this.buffer.push(sample < 0 ? sample * 0x8000 : sample * 0x7fff);
      pos += this.ratio;
    }
    this.remainder = pos - channel.length;

    while (this.buffer.length >= this.chunkSamples) {
      const slice = this.buffer.splice(0, this.chunkSamples);
      this._emitChunk(slice);
    }
    return true;
  }
}

registerProcessor('carebridge-pcm-processor', CareBridgePCMProcessor);
