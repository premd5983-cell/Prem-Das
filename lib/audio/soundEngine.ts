import { CombatEvent } from '../combat/types';

/**
 * Zero-dependency Web Audio API procedural sound synthesizer:
 * - Spatialized punch/kick flesh & sub-bass impacts
 * - Cloth whooshes & heavy telegraph sweeps
 * - Forearm guard blocks & resonant metallic Perfect Parry chimes
 * - Wet concrete footsteps & landing thuds
 * - Continuous rain/wind industrial arena ambience
 */
export class CombatSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private ambienceStarted = false;

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambienceStarted) {
      this.startRainAmbience();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  setAmbienceLevel(level: number) {
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.12);
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
    }
    return buf;
  }

  private startRainAmbience() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    this.ambienceStarted = true;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.45;

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.14;

    src.connect(filter);
    filter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.masterGain);
    src.start();
  }

  private createPanner(worldX: number): StereoPannerNode | GainNode {
    if (!this.ctx || !this.masterGain) {
      throw new Error('AudioContext not ready');
    }
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.75, Math.min(0.75, worldX / 6.5));
      panner.connect(this.masterGain);
      return panner;
    }
    const g = this.ctx.createGain();
    g.connect(this.masterGain);
    return g;
  }

  playEvents(events: CombatEvent[]) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    for (const ev of events) {
      this.playEvent(ev);
    }
  }

  private playEvent(ev: CombatEvent) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const out = this.createPanner(ev.x);
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (ev.type === 'hit_light' || ev.type === 'hit_heavy' || ev.type === 'hit_finisher' || ev.type === 'ko' || ev.type === 'grapple') {
      const heavy = ev.type !== 'hit_light';
      const isKo = ev.type === 'ko' || ev.type === 'hit_finisher';

      // Sub-bass kinetic body impact
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((heavy ? 128 : 165) * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(isKo ? 28 : 42, now + (isKo ? 0.36 : 0.15));
      oscGain.gain.setValueAtTime(isKo ? 0.95 : heavy ? 0.72 : 0.45, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isKo ? 0.42 : 0.18));
      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + (isKo ? 0.44 : 0.2));

      // Crisp slap / leather impact transient
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((heavy ? 950 : 1450) * pitchJitter, now);
      filter.Q.value = 1.1;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.85 : 0.48, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.14 : 0.08));
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(now);
      noise.stop(now + 0.16);
    } else if (ev.type === 'parry') {
      // Resonant forged steel ring for Perfect Parry
      for (const freq of [640, 1180, 1920]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * pitchJitter, now);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } else if (ev.type === 'block') {
      // Muted forearm guard thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
      g.gain.setValueAtTime(0.38, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (ev.type === 'whoosh' || ev.type === 'dodge') {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.11);
      filter.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22 * ev.intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter);
      filter.connect(g);
      g.connect(out);
      noise.start(now);
      noise.stop(now + 0.15);
    } else if (ev.type === 'telegraph') {
      // Subtle low tense windup cue for heavy strikes
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (ev.type === 'footstep' || ev.type === 'land') {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = ev.type === 'land' ? 620 : 950;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(ev.type === 'land' ? 0.26 : 0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (ev.type === 'land' ? 0.11 : 0.05));
      noise.connect(filter);
      filter.connect(g);
      g.connect(out);
      noise.start(now);
      noise.stop(now + 0.12);
    } else if (ev.type === 'round_start' || ev.type === 'match_end') {
      // Deep boxing/arena bell resonance
      const baseFreq = ev.type === 'match_end' ? 196 : 310;
      for (const mult of [1, 1.5, 2.38]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * mult, now);
        g.gain.setValueAtTime(0.18 / mult, now);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 1.1);
      }
    }
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
