/* ============================================================================
 * FESTIVE WEB AUDIO SOUNDBOARD + WINTER MUSIC BOX + UK VOICE TTS
 * Zero external MP3 dependencies. Safe on school WiFi & mobile browsers.
 * ============================================================================ */

class PolarAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this._musicTimer = null;
    this._noteIdx = 0;
  }

  _ensureCtx() {
    if (!this.sfxEnabled && !this.musicEnabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => { });
    }
    return this.ctx;
  }

  _tone(freq, dur = 0.12, type = 'sine', vol = 0.12, delay = 0) {
    if (!this.sfxEnabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  tick() { this._tone(880, 0.04, 'triangle', 0.06); }
  wheelClick() { this._tone(640, 0.03, 'triangle', 0.07); }
  buzz() {
    this._tone(520, 0.08, 'sawtooth', 0.09, 0);
    this._tone(780, 0.14, 'triangle', 0.12, 0.05);
  }
  correct() {
    this._tone(523.25, 0.11, 'triangle', 0.12, 0);
    this._tone(659.25, 0.11, 'triangle', 0.12, 0.08);
    this._tone(783.99, 0.18, 'triangle', 0.14, 0.16);
  }
  wrong() {
    this._tone(240, 0.16, 'sawtooth', 0.09, 0);
    this._tone(180, 0.24, 'sawtooth', 0.09, 0.12);
  }
  giftOpen() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.14, 'sine', 0.11, i * 0.07));
  }
  steal() {
    this._tone(740, 0.09, 'square', 0.08, 0);
    this._tone(554, 0.09, 'square', 0.08, 0.08);
    this._tone(880, 0.16, 'triangle', 0.12, 0.16);
  }
  snowball() {
    this._tone(320, 0.09, 'sine', 0.12, 0);
    this._tone(180, 0.15, 'triangle', 0.1, 0.04);
  }
  grinchAlarm() {
    this._tone(220, 0.18, 'sawtooth', 0.11, 0);
    this._tone(207, 0.18, 'sawtooth', 0.11, 0.2);
    this._tone(196, 0.26, 'sawtooth', 0.12, 0.4);
  }
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.52, 0.65];
    notes.forEach((n, idx) => this._tone(n, 0.22, 'triangle', 0.13, times[idx]));
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this._startMusic();
    } else {
      this._stopMusic();
    }
    return this.musicEnabled;
  }

  _startMusic() {
    this._stopMusic();
    // Gentle Winter Music Box melody (Jingle Bells / We Wish motif)
    const melody = [
      659.25, 659.25, 659.25, 0, 659.25, 659.25, 659.25, 0,
      659.25, 783.99, 523.25, 587.33, 659.25, 0, 0, 0,
      698.46, 698.46, 698.46, 698.46, 698.46, 659.25, 659.25, 659.25,
      659.25, 587.33, 587.33, 659.25, 587.33, 0, 783.99, 0
    ];
    this._noteIdx = 0;
    this._musicTimer = setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const freq = melody[this._noteIdx % melody.length];
      this._noteIdx++;
      if (!freq) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    }, 340);
  }

  _stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  speakUK(text, rate = 0.96) {
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || ''));
      const voices = window.speechSynthesis.getVoices() || [];
      const uk = voices.find(v => /en[-_]GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
      if (uk) u.voice = uk;
      u.lang = 'en-GB';
      u.rate = rate;
      window.speechSynthesis.speak(u);
    } catch (_) { }
  }
}

export const SFX = new PolarAudioEngine();
