// Synthesized Web Audio sound effects (zero external asset dependencies)
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playStep(isSnow = true) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (isSnow) {
      // Crunchy snow footstep using filtered white noise burst
      const bufferSize = this.ctx.sampleRate * 0.09;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100 + Math.random() * 350;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.09);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } else {
      // Indoor shoe tap
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  playClick() {
    this.tone(660, 0.06, 'sine', 0.12);
  }

  playBookPack() {
    this.tone(360, 0.08, 'triangle', 0.16);
    setTimeout(() => this.tone(520, 0.1, 'triangle', 0.16), 70);
  }

  playWash() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    [440, 554, 659, 880].forEach((freq, idx) => {
      setTimeout(() => this.tone(freq, 0.12, 'sine', 0.13), idx * 80);
    });
  }

  playLock() {
    this.tone(240, 0.05, 'square', 0.12);
    setTimeout(() => this.tone(180, 0.07, 'square', 0.14), 65);
  }

  playCardBeep(ok = true) {
    if (ok) {
      this.tone(1250, 0.11, 'sine', 0.18);
      setTimeout(() => this.tone(1680, 0.14, 'sine', 0.18), 110);
    } else {
      this.tone(220, 0.18, 'sawtooth', 0.14);
    }
  }

  playDoorOpen() {
    this.tone(140, 0.18, 'triangle', 0.14);
  }

  playFaceScan() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    [784, 1046, 1318, 1568].forEach((f, idx) => {
      setTimeout(() => this.tone(f, 0.1, 'sine', 0.15), idx * 75);
    });
  }

  playCosmicDrop() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep space warp sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 2.2);
    osc.frequency.exponentialRampToValueAtTime(180, now + 3.6);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 1.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 3.85);

    // Atmospheric wind whoosh noise
    const bufLen = Math.floor(this.ctx.sampleRate * 3.2);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.sin((i / bufLen) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now + 0.5);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 2.5);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.14, now + 2.0);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 3.5);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now + 0.3);

    // Shimmering landing chord at t = 3.5s
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      setTimeout(() => this.tone(freq, 0.55, 'sine', 0.14), 3450 + idx * 85);
    });
  }

  playBell() {
    // Classic 4-note school chime: E5 - C5 - D5 - G4
    const notes = [659.25, 523.25, 587.33, 392.0];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.42, 'sine', 0.2), i * 320);
    });
  }

  playChalk() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.045);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2300;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.002, now + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  tone(freq, duration = 0.1, type = 'sine', vol = 0.15) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
}

export const sound = new SoundManager();
