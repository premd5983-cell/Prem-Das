import { WeaponId, WorldEvent } from '@/lib/world/types';

/**
 * Procedural Web Audio tactical foley & ballistics sound engine.
 * Synthesizes distinct weapon calibers, brass casing pings, metallic reload clicks,
 * wet arterial blood impacts, horror-tinged headshot kill thumps, vehicle engine & metallic crashes,
 * C-130 turboprop hum, parachute canopy deploy, footsteps, and hinged doors.
 */
export class TacticalAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterVolume = 0.45;
  private musicVolume = 0.35;
  private sfxVolume = 0.7;
  private voiceVolume = 0.75;
  private lastCasingTime = 0;
  private engineNodes: {
    oscA: OscillatorNode;
    oscB: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    skidNoise: AudioBufferSourceNode;
    skidFilter: BiquadFilterNode;
    skidGain: GainNode;
  } | null = null;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopVehicleAudio();
  }

  public setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }

  public setChannelVolumes(channels: {
    master?: number;
    music?: number;
    sfx?: number;
    voice?: number;
  }) {
    if (typeof channels.master === 'number') this.masterVolume = Math.max(0, Math.min(1, channels.master));
    if (typeof channels.music === 'number') this.musicVolume = Math.max(0, Math.min(1, channels.music));
    if (typeof channels.sfx === 'number') this.sfxVolume = Math.max(0, Math.min(1, channels.sfx));
    if (typeof channels.voice === 'number') this.voiceVolume = Math.max(0, Math.min(1, channels.voice));
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private gainScale(base: number, channel: 'sfx' | 'music' | 'voice' = 'sfx'): number {
    const ch =
      channel === 'music' ? this.musicVolume : channel === 'voice' ? this.voiceVolume : this.sfxVolume;
    return Math.max(0.0005, base * this.masterVolume * ch);
  }

  private getOutputNode(pan = 0): AudioNode {
    if (!this.ctx) throw new Error('AudioContext not initialized');
    if (Math.abs(pan) > 0.04 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.92, Math.min(0.92, pan));
      panner.connect(this.ctx.destination);
      return panner;
    }
    return this.ctx.destination;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playUiClick(pitch = 680) {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.045);
    gain.gain.setValueAtTime(this.gainScale(0.08), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playGunshot(weaponId: WeaponId = 'm4a1', intensity = 1, pan = 0) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const dest = this.getOutputNode(pan);
    const clampedIntensity = Math.max(0.2, Math.min(1.15, intensity));
    const vol = this.gainScale(Math.min(1, clampedIntensity) * 0.36);
    const isHeavy = weaponId === 'm24' || weaponId === 'm870';
    const isSuppressed = weaponId === 'mp5sd';

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const nGain = this.ctx.createGain();

    if (isSuppressed) {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1480, now);
      filter.Q.value = 1.65;
      nGain.gain.setValueAtTime(vol * 0.46, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (isHeavy) {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(weaponId === 'm24' ? 2850 : 2150, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.42);
      nGain.gain.setValueAtTime(vol * 1.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    } else {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, now);
      filter.frequency.exponentialRampToValueAtTime(410, now + 0.19);
      nGain.gain.setValueAtTime(vol * 0.9, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    }

    noise.connect(filter).connect(nGain).connect(dest);
    noise.start(now);
    noise.stop(now + 0.46);

    // Crisp supersonic crack transient for unsuppressed firearms
    if (!isSuppressed) {
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(isHeavy ? 2600 : 3200, now);
      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(vol * (isHeavy ? 0.56 : 0.42), now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.048 : 0.032));
      crack.connect(hp).connect(cGain).connect(dest);
      crack.start(now);
      crack.stop(now + 0.055);
    }

    // Sub-bass chamber punch
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    const startFreq = weaponId === 'm24' ? 158 : weaponId === 'm870' ? 132 : isSuppressed ? 112 : 192;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isHeavy ? 31 : 38, now + (isHeavy ? 0.19 : 0.14));
    oGain.gain.setValueAtTime(vol * (isSuppressed ? 0.36 : isHeavy ? 1.08 : 0.94), now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.22 : 0.16));
    osc.connect(oGain).connect(dest);
    osc.start(now);
    osc.stop(now + 0.24);

    // Distant canyon/street reflection tail for loud nearby shots
    if (!isSuppressed && clampedIntensity >= 0.65) {
      const echo = this.ctx.createBufferSource();
      echo.buffer = this.noiseBuffer;
      const eFilter = this.ctx.createBiquadFilter();
      eFilter.type = 'bandpass';
      eFilter.frequency.setValueAtTime(isHeavy ? 640 : 820, now + 0.09);
      eFilter.Q.value = 0.9;
      const eGain = this.ctx.createGain();
      eGain.gain.setValueAtTime(0.0005, now + 0.085);
      eGain.gain.linearRampToValueAtTime(vol * (isHeavy ? 0.26 : 0.14), now + 0.115);
      eGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.56 : 0.32));
      echo.connect(eFilter).connect(eGain).connect(this.ctx.destination);
      echo.start(now + 0.085);
      echo.stop(now + (isHeavy ? 0.58 : 0.35));
    }

    // Throttled brass shell casing metallic ping (only for close shots)
    if (clampedIntensity >= 0.72 && now - this.lastCasingTime > 0.125) {
      this.lastCasingTime = now;
      const delay = 0.155 + Math.random() * 0.065;
      const ping = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      ping.type = 'triangle';
      const basePitch = isHeavy ? 2950 : 4150 + Math.random() * 520;
      ping.frequency.setValueAtTime(basePitch, now + delay);
      ping.frequency.exponentialRampToValueAtTime(basePitch * 0.86, now + delay + 0.045);
      pGain.gain.setValueAtTime(this.gainScale(isSuppressed ? 0.025 : 0.042), now + delay);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.052);
      ping.connect(pGain).connect(this.ctx.destination);
      ping.start(now + delay);
      ping.stop(now + delay + 0.058);
    }
  }

  public playReload(stage: 'start' | 'complete') {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const playClack = (offset: number, freq: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + offset + 0.045);
      g.gain.setValueAtTime(this.gainScale(0.09), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    };
    if (stage === 'start') {
      playClack(0, 820);
      playClack(0.12, 420);
    } else {
      playClack(0, 540);
      // Subtle metallic bolt/slide rack scrape
      if (this.noiseBuffer) {
        const scrape = this.ctx.createBufferSource();
        scrape.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(980, now + 0.035);
        bp.frequency.exponentialRampToValueAtTime(2400, now + 0.088);
        bp.Q.value = 2.4;
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(this.gainScale(0.075), now + 0.035);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        scrape.connect(bp).connect(sg).connect(this.ctx.destination);
        scrape.start(now + 0.035);
        scrape.stop(now + 0.1);
      }
      playClack(0.095, 1220);
    }
  }

  public playBloodImpact(headshot = false) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(headshot ? 720 : 580, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(this.gainScale(headshot ? 0.32 : 0.28), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(lp).connect(g).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);

    if (headshot) {
      // Crisp dual-harmonic metallic helmet/headshot dink
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.095);
      og.gain.setValueAtTime(this.gainScale(0.18), now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
      osc.connect(og).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.125);

      const overtone = this.ctx.createOscillator();
      const ovg = this.ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(2640, now);
      overtone.frequency.exponentialRampToValueAtTime(1960, now + 0.068);
      ovg.gain.setValueAtTime(this.gainScale(0.11), now);
      ovg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      overtone.connect(ovg).connect(this.ctx.destination);
      overtone.start(now);
      overtone.stop(now + 0.082);
    }
  }

  public playKillConfirm(headshot = false) {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Deep cinematic sub-bass visceral kill thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(headshot ? 124 : 92, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    g.gain.setValueAtTime(this.gainScale(headshot ? 0.34 : 0.23), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);

    // Crisp tactical confirmation chime layered over the thump
    const notes = headshot ? [587.3, 880] : [493.9];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.048;
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(freq, start);
      chime.frequency.exponentialRampToValueAtTime(freq * 1.04, start + 0.11);
      cg.gain.setValueAtTime(this.gainScale(headshot ? 0.11 : 0.075), start);
      cg.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      chime.connect(cg).connect(this.ctx.destination);
      chime.start(start);
      chime.stop(start + 0.17);
    });
  }

  public playFootstep(
    kind: 'walk' | 'sprint' | 'crouch' | 'enemy' = 'walk',
    pan = 0,
    intensity = 1,
  ) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const dest = this.getOutputNode(pan);
    const scale =
      kind === 'sprint' ? 0.13 : kind === 'crouch' ? 0.045 : kind === 'enemy' ? 0.12 : 0.085;
    const vol = this.gainScale(scale * Math.max(0.25, Math.min(1.2, intensity)));

    // Filtered gravel/asphalt scuff
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(
      kind === 'sprint' ? 920 + Math.random() * 180 : kind === 'enemy' ? 760 + Math.random() * 140 : 620 + Math.random() * 150,
      now,
    );
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'sprint' ? 0.085 : 0.068));
    noise.connect(bp).connect(ng).connect(dest);
    noise.start(now);
    noise.stop(now + 0.095);

    // Subtle boot heel thud
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    const startHz = kind === 'sprint' ? 118 : kind === 'enemy' ? 96 : 82;
    osc.frequency.setValueAtTime(startHz + Math.random() * 14, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.055);
    og.gain.setValueAtTime(vol * 0.72, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(og).connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playKillStreakFanfare(streakCount: number) {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01 || streakCount < 2) return;
    const now = this.ctx.currentTime;
    const chords: number[] =
      streakCount >= 5
        ? [523.25, 659.25, 783.99, 1046.5]
        : streakCount >= 3
          ? [493.88, 659.25, 783.99]
          : [440, 587.33];

    chords.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === chords.length - 1 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, start);
      gain.gain.setValueAtTime(this.gainScale(streakCount >= 5 ? 0.1 : 0.08), start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(lp).connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playVehicleCrash(intensity = 1) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const vol = this.gainScale(Math.min(1.5, intensity) * 0.34);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(140, now + 0.32);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.36);

    const metal = this.ctx.createOscillator();
    const mg = this.ctx.createGain();
    metal.type = 'sawtooth';
    metal.frequency.setValueAtTime(160, now);
    metal.frequency.exponentialRampToValueAtTime(44, now + 0.22);
    mg.gain.setValueAtTime(vol * 0.65, now);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    metal.connect(mg).connect(this.ctx.destination);
    metal.start(now);
    metal.stop(now + 0.26);
  }

  public playParachuteOpen() {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(this.gainScale(0.32), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.65);
  }

  public playVehicleRev() {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(112, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.52);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    g.gain.setValueAtTime(this.gainScale(0.16), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  private ensureVehicleNodes() {
    if (this.engineNodes || !this.ctx || !this.noiseBuffer) return this.engineNodes;
    const oscA = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 46;

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 23;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.0001;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain).connect(this.ctx.destination);

    const skidNoise = this.ctx.createBufferSource();
    skidNoise.buffer = this.noiseBuffer;
    skidNoise.loop = true;

    const skidFilter = this.ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1850;
    skidFilter.Q.value = 4.2;

    const skidGain = this.ctx.createGain();
    skidGain.gain.value = 0.0001;

    skidNoise.connect(skidFilter).connect(skidGain).connect(this.ctx.destination);

    oscA.start();
    oscB.start();
    skidNoise.start();

    this.engineNodes = { oscA, oscB, filter, gain, skidNoise, skidFilter, skidGain };
    return this.engineNodes;
  }

  public updateVehicleAudio(params: {
    active: boolean;
    speed: number;
    maxSpeed: number;
    throttle: number;
    braking: boolean;
    drifting: boolean;
    boosting: boolean;
    isBike: boolean;
  }) {
    if (!params.active || this.muted || !this.ctx || this.ctx.state !== 'running' || this.masterVolume <= 0.01) {
      this.stopVehicleAudio();
      return;
    }
    const nodes = this.ensureVehicleNodes();
    if (!nodes || !this.ctx) return;

    const now = this.ctx.currentTime;
    const speedRatio = Math.max(0, Math.min(1.35, Math.abs(params.speed) / Math.max(10, params.maxSpeed)));
    // Simulated 5-gear RPM sawtooth curve so acceleration climbs smoothly with crisp upshifts
    const gearFloat = Math.min(4.99, speedRatio * 4.2);
    const gearRpm = speedRatio < 0.06 ? 0.14 : 0.32 + (gearFloat - Math.floor(gearFloat)) * 0.68;
    const rpm = Math.min(1.25, Math.max(0.14, gearRpm + (params.boosting ? 0.22 : 0) + (params.drifting ? 0.14 : 0)));

    const baseHz = params.isBike ? 68 : 44;
    const spanHz = params.isBike ? 128 : 82;
    const freq = baseHz + rpm * spanHz + speedRatio * (params.isBike ? 26 : 16);

    nodes.oscA.frequency.setTargetAtTime(freq, now, 0.06);
    nodes.oscB.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
    nodes.filter.frequency.setTargetAtTime(240 + rpm * 680 + (params.boosting ? 280 : 0), now, 0.08);

    const engVol = this.gainScale(0.055 + Math.abs(params.throttle) * 0.055 + (params.boosting ? 0.045 : 0));
    nodes.gain.gain.setTargetAtTime(engVol, now, 0.08);

    const skidActive = params.drifting || (params.braking && Math.abs(params.speed) > 5.5);
    const skidTarget = skidActive
      ? this.gainScale((params.drifting ? 0.095 : 0.055) * Math.min(1, Math.abs(params.speed) / 14))
      : 0.0001;
    nodes.skidFilter.frequency.setTargetAtTime(params.drifting ? 1960 + speedRatio * 340 : 1480, now, 0.07);
    nodes.skidGain.gain.setTargetAtTime(skidTarget, now, 0.06);
  }

  public stopVehicleAudio() {
    if (!this.engineNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineNodes.gain.gain.setTargetAtTime(0.0001, now, 0.05);
    this.engineNodes.skidGain.gain.setTargetAtTime(0.0001, now, 0.04);
  }

  public playDoorToggle() {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(this.gainScale(0.14), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSpecialPulse() {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Deep cinematic shockwave bass drop
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.48);
    og.gain.setValueAtTime(this.gainScale(0.28), now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.5);
    osc.connect(lp).connect(og).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);

    // High-energy whoosh burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.36);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(this.gainScale(0.22), now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(bp).connect(ng).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.4);
  }

  public playExplosion(isEmp = false) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = isEmp ? 'bandpass' : 'lowpass';
    lp.frequency.setValueAtTime(isEmp ? 1800 : 860, now);
    lp.frequency.exponentialRampToValueAtTime(isEmp ? 240 : 95, now + 0.58);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(this.gainScale(0.42), now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    src.connect(lp).connect(ng).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.66);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = isEmp ? 'sawtooth' : 'sine';
    sub.frequency.setValueAtTime(isEmp ? 320 : 120, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    sg.gain.setValueAtTime(this.gainScale(0.36), now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(sg).connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);
  }

  public playMeleeSlash() {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(this.gainScale(0.24), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(bp).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
  }

  public playBoosterStim() {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(this.gainScale(0.18), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(hp).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.28);

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(440, now);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.22);
    cg.gain.setValueAtTime(this.gainScale(0.12), now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    chime.connect(cg).connect(this.ctx.destination);
    chime.start(now);
    chime.stop(now + 0.26);
  }

  public playVehicleHorn() {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    for (const freq of [392, 494]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1200;
      g.gain.setValueAtTime(this.gainScale(0.11), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(lp).connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  }

  public processEvents(events: WorldEvent[]) {
    for (const ev of events) {
      if (ev.type === 'gunshot') {
        this.playGunshot(ev.weaponId || 'm4a1', ev.intensity);
      } else if (ev.type === 'reload_start') {
        this.playReload('start');
      } else if (ev.type === 'reload_complete') {
        this.playReload('complete');
      } else if (ev.type === 'blood_impact' || ev.type === 'player_hit') {
        this.playBloodImpact(Boolean(ev.headshot));
      } else if (ev.type === 'vehicle_crash') {
        this.playVehicleCrash(ev.intensity);
      } else if (ev.type === 'parachute_deploy') {
        this.playParachuteOpen();
      } else if (ev.type === 'vehicle_enter' || ev.type === 'vehicle_exit') {
        this.playVehicleRev();
      } else if (ev.type === 'door_toggle') {
        this.playDoorToggle();
      } else if (ev.type === 'bot_killed') {
        this.playKillConfirm(Boolean(ev.headshot));
      } else if (ev.type === 'special_pulse') {
        this.playSpecialPulse();
      } else if (ev.type === 'grenade_throw') {
        this.playUiClick(520);
      } else if (ev.type === 'grenade_explode') {
        this.playExplosion(ev.grenadeId === 'emp_pulse');
      } else if (ev.type === 'melee_swing') {
        this.playMeleeSlash();
      } else if (ev.type === 'booster_use') {
        this.playBoosterStim();
      } else if (ev.type === 'horn_honk') {
        this.playVehicleHorn();
      } else if (ev.type === 'mission_update') {
        this.playUiClick(880);
      }
    }
  }
}
