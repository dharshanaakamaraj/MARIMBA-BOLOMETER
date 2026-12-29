(function (MB) {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.musicEnabled = true;
      this._musicTimer = null;
      this._step = 0;
    }

    _ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq = 261.63, duration = 0.22, type = 'sine', gainVal = 0.14) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playMarimba(freq) {
      this.playTone(freq, 0.28, 'triangle', 0.16);
      this.playTone(freq * 2, 0.12, 'sine', 0.05);
    }

    playSuccess() {
      this.playTone(523.25, 0.15, 'triangle', 0.12);
      setTimeout(() => this.playTone(659.25, 0.22, 'triangle', 0.12), 90);
    }

    playFail() {
      this.playTone(164.81, 0.25, 'sawtooth', 0.1);
    }

    startMusic(bpm = 90) {
      this.stopMusic();
      if (!this.enabled || !this.musicEnabled) return;
      const notes = [130.81, 164.81, 196.0, 246.94];
      const intervalMs = Math.round((60 / bpm) * 1000);
      this._musicTimer = setInterval(() => {
        if (!this.enabled || !this.musicEnabled) return;
        const freq = notes[this._step % notes.length];
        this.playTone(freq, 0.18, 'sine', 0.035);
        this._step++;
      }, intervalMs);
    }

    stopMusic() {
      if (this._musicTimer !== null) {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
    }
  }

  MB.AudioEngine = AudioEngine;
})(window.MB = window.MB || {});
