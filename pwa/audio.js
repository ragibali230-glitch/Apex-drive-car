/* Apex Drive Car — Web Audio API Sound Engine (Engine, Nitro, Mud/Water Splash, SFX) */
(function () {
  "use strict";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineFilter = null;
      this.engineGain = null;
      this.nitroGain = null;
      this.nitroFilter = null;
      this.splashGain = null;
      this.splashFilter = null;
      this.noiseBuffer = null;
      this.running = false;
    }

    isEnabled() {
      return !!(window.GameData && window.GameData.Store.state.soundEnabled);
    }

    isVibeEnabled() {
      return !!(window.GameData && window.GameData.Store.state.vibrationEnabled);
    }

    vibrate(ms) {
      if (!this.isVibeEnabled()) return;
      const duration = typeof ms === "number" ? ms : 80;
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
          window.AndroidBridge.vibrate(duration);
          return;
        }
      } catch (_e) {
        /* ignore */
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(duration);
        } catch (_e) {
          /* ignore */
        }
      }
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isEnabled() ? 0.5 : 0;
        this.masterGain.connect(this.ctx.destination);

        const len = this.ctx.sampleRate * 1.5;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch (_e) {
        this.ctx = null;
      }
      return this.ctx;
    }

    syncMute() {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.isEnabled() ? 0.5 : 0, this.ctx.currentTime, 0.04);
      }
    }

    startEngine() {
      const ctx = this.ensureContext();
      if (!ctx || this.running) return;
      this.syncMute();

      try {
        this.engineOsc1 = ctx.createOscillator();
        this.engineOsc2 = ctx.createOscillator();
        this.engineFilter = ctx.createBiquadFilter();
        this.engineGain = ctx.createGain();

        this.engineOsc1.type = "sawtooth";
        this.engineOsc2.type = "triangle";
        this.engineOsc1.frequency.value = 62;
        this.engineOsc2.frequency.value = 124;

        this.engineFilter.type = "lowpass";
        this.engineFilter.frequency.value = 340;
        this.engineFilter.Q.value = 2.6;

        this.engineGain.gain.value = 0.001;

        this.engineOsc1.connect(this.engineFilter);
        this.engineOsc2.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);

        this.engineOsc1.start();
        this.engineOsc2.start();

        // Nitro whoosh noise bus
        const nitroSrc = ctx.createBufferSource();
        nitroSrc.buffer = this.noiseBuffer;
        nitroSrc.loop = true;
        this.nitroFilter = ctx.createBiquadFilter();
        this.nitroFilter.type = "bandpass";
        this.nitroFilter.frequency.value = 820;
        this.nitroFilter.Q.value = 1.2;
        this.nitroGain = ctx.createGain();
        this.nitroGain.gain.value = 0.0;
        nitroSrc.connect(this.nitroFilter);
        this.nitroFilter.connect(this.nitroGain);
        this.nitroGain.connect(this.masterGain);
        nitroSrc.start();
        this._nitroSrc = nitroSrc;

        // Mud / shallow water continuous tire splash bed
        const splashSrc = ctx.createBufferSource();
        splashSrc.buffer = this.noiseBuffer;
        splashSrc.loop = true;
        this.splashFilter = ctx.createBiquadFilter();
        this.splashFilter.type = "bandpass";
        this.splashFilter.frequency.value = 1400;
        this.splashFilter.Q.value = 0.85;
        this.splashGain = ctx.createGain();
        this.splashGain.gain.value = 0.0;
        splashSrc.connect(this.splashFilter);
        this.splashFilter.connect(this.splashGain);
        this.splashGain.connect(this.masterGain);
        splashSrc.start();
        this._splashSrc = splashSrc;

        this.running = true;
      } catch (_e) {
        this.running = false;
      }
    }

    updateEngine(speedRatio, isNitro, isBraking, surface) {
      if (!this.running || !this.ctx || !this.engineOsc1) return;
      const t = this.ctx.currentTime;
      if (!this.isEnabled()) {
        this.engineGain.gain.setTargetAtTime(0, t, 0.05);
        this.nitroGain.gain.setTargetAtTime(0, t, 0.05);
        if (this.splashGain) this.splashGain.gain.setTargetAtTime(0, t, 0.05);
        return;
      }
      const sr = Math.max(0, Math.min(1.4, speedRatio));
      const gearMod = (sr * 3.2) % 1;
      const baseFreq = 58 + sr * 145 + gearMod * 36 + (isNitro ? 42 : 0) - (isBraking ? 14 : 0);
      this.engineOsc1.frequency.setTargetAtTime(Math.max(48, baseFreq), t, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(Math.max(96, baseFreq * 1.98), t, 0.06);
      this.engineFilter.frequency.setTargetAtTime(280 + sr * 950 + (isNitro ? 650 : 0), t, 0.07);
      this.engineGain.gain.setTargetAtTime(0.08 + sr * 0.14 + (isNitro ? 0.05 : 0), t, 0.08);

      if (this.nitroGain && this.nitroFilter) {
        this.nitroGain.gain.setTargetAtTime(isNitro ? 0.28 : 0.0, t, 0.07);
        this.nitroFilter.frequency.setTargetAtTime(isNitro ? 1150 + sr * 600 : 600, t, 0.08);
      }

      if (this.splashGain && this.splashFilter) {
        if (sr > 0.06 && surface === "river") {
          this.splashFilter.frequency.setTargetAtTime(1650 + sr * 1200, t, 0.09);
          this.splashGain.gain.setTargetAtTime(Math.min(0.24, sr * 0.18), t, 0.09);
        } else if (sr > 0.06 && surface === "mud") {
          this.splashFilter.frequency.setTargetAtTime(420 + sr * 380, t, 0.09);
          this.splashGain.gain.setTargetAtTime(Math.min(0.2, sr * 0.15), t, 0.09);
        } else {
          this.splashGain.gain.setTargetAtTime(0.0, t, 0.08);
        }
      }
    }

    stopEngine() {
      if (!this.running) return;
      try {
        [this.engineOsc1, this.engineOsc2, this._nitroSrc, this._splashSrc].forEach((n) => {
          if (n) {
            n.stop();
            n.disconnect();
          }
        });
      } catch (_e) {
        /* ignore */
      }
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this._nitroSrc = null;
      this._splashSrc = null;
      this.engineGain = null;
      this.nitroGain = null;
      this.splashGain = null;
      this.running = false;
    }

    playClick() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(560, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.05);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.065);
    }

    playCoin() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(1318.5, t + 0.055);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    playNearMiss() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [659.25, 987.77, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t + i * 0.045);
        g.gain.setValueAtTime(0.18, t + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.22);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t + i * 0.045);
        osc.stop(t + i * 0.045 + 0.24);
      });
    }

    playNitroWhoosh() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 2.0;
      filter.frequency.setValueAtTime(320, t);
      filter.frequency.exponentialRampToValueAtTime(2200, t + 0.28);
      filter.frequency.exponentialRampToValueAtTime(600, t + 0.55);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.42, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.56);
    }

    playCrash() {
      this.vibrate(80);
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.34);
      og.gain.setValueAtTime(0.65, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(og);
      og.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.38);

      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1500, t);
        filter.frequency.exponentialRampToValueAtTime(240, t + 0.32);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.45, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.masterGain);
        src.start(t);
        src.stop(t + 0.35);
      }
    }

    playVictory() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const start = t + i * 0.1;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.24, start + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + 0.7);
      });
    }

    playTick() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(780, t);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.035);
    }

    playUpgrade() {
      if (!this.isEnabled()) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t + i * 0.05);
        g.gain.setValueAtTime(0.18, t + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.2);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t + i * 0.05);
        osc.stop(t + i * 0.05 + 0.22);
      });
    }
  }

  window.SoundEngine = new SoundEngine();
})();
