// Core Rush — synthesized sound effects with the Web Audio API.
// No audio files: every effect is an oscillator (and a noise burst for
// explosions) shaped by a gain envelope. Audio starts only after the
// player first interacts, so the game never needs autoplay permission.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Call from any user gesture (key press / click) before playing sounds.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, durationMs, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + durationMs / 1000);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  }

  noiseBurst(durationMs, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * (durationMs / 1000)));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    src.connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  pickup(combo) {
    const base = 520 + Math.min(combo, 8) * 45;
    this.tone(base, 90, 'sine', 0.14);
    this.tone(base * 1.5, 140, 'sine', 0.1, base * 2);
  }

  nearMiss() {
    this.tone(880, 70, 'triangle', 0.08, 1320);
  }

  pulse() {
    this.tone(220, 180, 'sawtooth', 0.1, 60);
    this.noiseBurst(120, 0.08);
  }

  explosion() {
    this.noiseBurst(320, 0.25);
    this.tone(140, 300, 'sawtooth', 0.14, 40);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 160, 'triangle', 0.12), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 260, 'triangle', 0.12), i * 160);
    });
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // A quiet looping bass pulse: four notes, one bar, repeated.
    const notes = [110, 0, 131, 98];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const f = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      if (f) this.tone(f, 220, 'sine', 0.05);
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
