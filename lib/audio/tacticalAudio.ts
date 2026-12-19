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

  public playGunshot(weaponId: WeaponId = 'm4a1', intensity = 1) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const vol = this.gainScale(Math.min(1, intensity) * 0.34);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const nGain = this.ctx.createGain();

    if (weaponId === 'mp5sd') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.value = 1.6;
      nGain.gain.setValueAtTime(vol * 0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (weaponId === 'm24' || weaponId === 'm870') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.36);
      nGain.gain.setValueAtTime(vol * 1.15, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    } else {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      nGain.gain.setValueAtTime(vol * 0.85, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    }

    noise.connect(filter).connect(nGain).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.42);

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    const startFreq = weaponId === 'm24' || weaponId === 'm870' ? 145 : weaponId === 'mp5sd' ? 110 : 180;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    oGain.gain.setValueAtTime(vol * (weaponId === 'mp5sd' ? 0.35 : 0.95), now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(oGain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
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
      playClack(0.09, 1180);
    }
  }

  public playBloodImpact(headshot = false) {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(580, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(this.gainScale(0.28), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    noise.connect(lp).connect(g).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);

    if (headshot) {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1680, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.09);
      og.gain.setValueAtTime(this.gainScale(0.16), now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(og).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  public playKillConfirm(headshot = false) {
    if (this.muted || !this.ctx || this.masterVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Deep cinematic sub-bass visceral kill thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(headshot ? 118 : 88, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    g.gain.setValueAtTime(this.gainScale(headshot ? 0.30 : 0.20), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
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
