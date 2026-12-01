// Synthesized sound effects with plain WebAudio: no audio files, so
// the game stays fully offline. Created lazily on first user gesture
// (browsers block audio before interaction).
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  setEnabled(on) {
    this.enabled = on;
    if (!on && this.ctx) this.ctx.suspend();
    if (on && this.ctx) this.ctx.resume();
  }
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  _tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  _noise(dur, vol = 0.1, lowpass = 1200) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }
  chop() { this._noise(0.09, 0.16, 900); this._tone(140, 0.08, 'triangle', 0.1, 70); }
  pickup() { this._tone(520, 0.09, 'sine', 0.12, 780); }
  eat() { this._tone(300, 0.12, 'sine', 0.1, 180); this._tone(420, 0.1, 'sine', 0.08, 240); }
  build() { this._noise(0.16, 0.14, 700); this._tone(220, 0.14, 'square', 0.05, 330); }
  hurt() { this._tone(200, 0.18, 'sawtooth', 0.1, 90); }
  wolfDie() { this._tone(320, 0.3, 'sawtooth', 0.09, 60); }
  wolfHowl() { this._tone(620, 0.7, 'sine', 0.05, 880); }
  day() { [523, 659, 784].forEach((f, i) => setTimeout(() => this._tone(f, 0.22, 'sine', 0.09), i * 110)); }
  gameOver() { [392, 311, 233].forEach((f, i) => setTimeout(() => this._tone(f, 0.35, 'triangle', 0.1), i * 180)); }
  error() { this._tone(160, 0.12, 'square', 0.06, 120); }
}
