/* ============================================================================
 * FESTIVE WEB AUDIO SOUNDBOARD + WINTER CELESTA MUSIC + UK VOICE TTS
 * Zero external MP3 dependencies. Gesture-unlocked for desktop, mobile & iframes.
 * ============================================================================ */

class PolarAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this._musicTimer = null;
    this._noteIdx = 0;
  }

  unlock() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (!this.ctx) return null;
    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => { });
      }
      // Classic 1-sample silent buffer unlock for iOS Safari / embedded iframes
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch (_) { }
    return this.ctx;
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

  _tone(freq, dur = 0.12, type = 'sine', vol = 0.14, delay = 0) {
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

  tick() { this._tone(880, 0.04, 'triangle', 0.08); }
  wheelClick() { this._tone(640, 0.03, 'triangle', 0.08); }
  buzz() {
    this._tone(520, 0.08, 'sawtooth', 0.1, 0);
    this._tone(780, 0.14, 'triangle', 0.13, 0.05);
  }
  correct() {
    this._tone(523.25, 0.11, 'triangle', 0.14, 0);
    this._tone(659.25, 0.11, 'triangle', 0.14, 0.08);
    this._tone(783.99, 0.18, 'triangle', 0.16, 0.16);
  }
  wrong() {
    this._tone(240, 0.16, 'sawtooth', 0.1, 0);
    this._tone(180, 0.24, 'sawtooth', 0.1, 0.12);
  }
  giftOpen() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.14, 'sine', 0.13, i * 0.07));
  }
  steal() {
    this._tone(740, 0.09, 'square', 0.09, 0);
    this._tone(554, 0.09, 'square', 0.09, 0.08);
    this._tone(880, 0.16, 'triangle', 0.14, 0.16);
  }
  snowball() {
    this._tone(320, 0.09, 'sine', 0.13, 0);
    this._tone(180, 0.15, 'triangle', 0.11, 0.04);
  }
  grinchAlarm() {
    this._tone(220, 0.18, 'sawtooth', 0.12, 0);
    this._tone(207, 0.18, 'sawtooth', 0.12, 0.2);
    this._tone(196, 0.26, 'sawtooth', 0.13, 0.4);
  }
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.52, 0.65];
    notes.forEach((n, idx) => this._tone(n, 0.22, 'triangle', 0.15, times[idx]));
  }

  toggleSfx() {
    this.unlock();
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  toggleMusic() {
    // Must unlock AudioContext synchronously inside user click gesture!
    this.unlock();
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this._startMusic();
    } else {
      this._stopMusic();
    }
    return this.musicEnabled;
  }

  _playMusicStep(ctx, step) {
    if (!ctx || !this.musicEnabled) return;
    // Jingle Bells + We Wish You a Merry Christmas (frequency, optional bass)
    const melody = [
      [659.25, 261.63], [659.25, 0], [659.25, 261.63], [0, 0],
      [659.25, 261.63], [659.25, 0], [659.25, 261.63], [0, 0],
      [659.25, 261.63], [783.99, 0], [523.25, 196.00], [587.33, 0],
      [659.25, 261.63], [0, 0], [0, 0], [0, 0],
      [698.46, 174.61], [698.46, 0], [698.46, 174.61], [698.46, 0],
      [698.46, 261.63], [659.25, 0], [659.25, 261.63], [659.25, 0],
      [659.25, 196.00], [587.33, 0], [587.33, 196.00], [659.25, 0],
      [587.33, 196.00], [0, 0], [783.99, 196.00], [0, 0],
      // We Wish You a Merry Christmas phrase
      [392.00, 196.00], [523.25, 261.63], [523.25, 0], [587.33, 0], [523.25, 0], [493.88, 0],
      [440.00, 220.00], [440.00, 0], [440.00, 174.61], [587.33, 0], [587.33, 0], [659.25, 0],
      [587.33, 196.00], [523.25, 0], [493.88, 246.94], [392.00, 0],
      [659.25, 261.63], [659.25, 0], [698.46, 0], [659.25, 0], [587.33, 0],
      [523.25, 261.63], [440.00, 0], [392.00, 196.00], [392.00, 0],
      [440.00, 220.00], [587.33, 0], [493.88, 196.00], [523.25, 261.63], [0, 0]
    ];

    const [freq, bass] = melody[step % melody.length];
    const now = ctx.currentTime;

    if (freq) {
      // Main celesta voice
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.15, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);

      // Sparkle octave overtone
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq * 2, now);
      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now);
      chime.stop(now + 0.24);
    }

    if (bass) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bass, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.46);
    }
  }

  _startMusic() {
    this._stopMusic();
    this._noteIdx = 0;
    const ctx = this.unlock();
    // Play note 0 synchronously inside the user click gesture!
    if (ctx) {
      this._playMusicStep(ctx, this._noteIdx++);
    }
    this._musicTimer = setInterval(() => {
      if (!this.musicEnabled) return;
      const c = this._ensureCtx();
      if (!c) return;
      this._playMusicStep(c, this._noteIdx++);
    }, 310);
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
