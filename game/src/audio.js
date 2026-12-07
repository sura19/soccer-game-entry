// audio.js — all sound is synthesised with WebAudio, no audio files.
// Whistle (two-tone), kick thump, crowd roar (filtered noise), click.
// Audio starts only after the first user gesture, as browsers require.
export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  _noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }

  kick() { this._tone(150, 0.09, 'triangle', 0.5, 70); this._noise(0.06, 0.25, 900); }
  pass() { this._tone(220, 0.06, 'sine', 0.3, 160); }
  whistle(long) {
    // Referee's whistle: a piercing two-tone pea whistle.
    this._tone(2350, long ? 0.5 : 0.18, 'square', 0.12);
    this._tone(2480, long ? 0.5 : 0.18, 'square', 0.08);
    if (long) setTimeout(() => { this._tone(2350, 0.4, 'square', 0.12); this._tone(2480, 0.4, 'square', 0.08); }, 550);
  }
  cheer() { this._noise(1.6, 0.5, 700); this._noise(1.2, 0.3, 1400); }
  click() { this._tone(660, 0.05, 'sine', 0.2); }
  bounce() { this._tone(110, 0.05, 'triangle', 0.25, 80); }
}
