import type { GraphicsQualityTier } from '@/lib/world/types';

/**
 * 0 = Ultra-Low (thermal / recovery save)
 * 1 = Low (fast mobile)
 * 2 = Medium (balanced Android / entry laptop)
 * 3 = High (sharp desktop PC)
 * 4 = Ultra (max desktop PC)
 */
export type AdaptiveQualityLevel = 0 | 1 | 2 | 3 | 4;

export interface QualityRenderProfile {
  level: AdaptiveQualityLevel;
  label: string;
  pixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapRes: 0 | 512 | 1024 | 2048;
  postProcessingEnabled: boolean;
  cameraFar: number;
  fogDensityScale: number;
  rainRatio: number;
  rippleRatio: number;
  bloodRatio: number;
  lightSkyShader: boolean;
  usePhysicalGround: boolean;
  terrainSegments: number;
}

export interface AdaptiveScalerEvent {
  changed: boolean;
  level: AdaptiveQualityLevel;
  direction: 'up' | 'down' | 'none';
  emaFps: number;
}

export function detectIsTouchPhone(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/android|iphone|ipod|mobile/i.test(ua)) return true;
  const minSide = Math.min(window.innerWidth || 0, window.innerHeight || 0);
  const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  return isCoarse && minSide > 0 && minSide < 620;
}

export function getBaselineQualityLevel(
  tier: GraphicsQualityTier,
  isTouchPhone: boolean,
  isSoftwareGl: boolean,
): AdaptiveQualityLevel {
  if (isSoftwareGl) return 0;
  if (tier === 'low') return 1;
  if (tier === 'medium') return 2;
  if (tier === 'high') return 3;
  if (tier === 'ultra') return 4;
  // Auto prioritizes smooth FPS on Android phones while keeping desktop PCs sharp
  return isTouchPhone ? 2 : 3;
}

export function resolveQualityRenderProfile(
  level: AdaptiveQualityLevel,
  opts: {
    deviceDpr: number;
    isTouchPhone: boolean;
    isSoftwareGl: boolean;
  },
): QualityRenderProfile {
  const safeDpr = Math.max(1, Number.isFinite(opts.deviceDpr) ? opts.deviceDpr : 1);

  if (opts.isSoftwareGl) {
    return {
      level: 0,
      label: 'Software GL',
      pixelRatio: 0.55,
      shadowsEnabled: false,
      shadowMapRes: 0,
      postProcessingEnabled: false,
      cameraFar: 420,
      fogDensityScale: 1.25,
      rainRatio: 0.2,
      rippleRatio: 0.25,
      bloodRatio: 0.25,
      lightSkyShader: true,
      usePhysicalGround: false,
      terrainSegments: 44,
    };
  }

  if (level === 0) {
    return {
      level: 0,
      label: 'Battery Saver',
      pixelRatio: Math.min(safeDpr, opts.isTouchPhone ? 0.85 : 0.95),
      shadowsEnabled: false,
      shadowMapRes: 0,
      postProcessingEnabled: false,
      cameraFar: 380,
      fogDensityScale: 1.32,
      rainRatio: 0.2,
      rippleRatio: 0.22,
      bloodRatio: 0.3,
      lightSkyShader: true,
      usePhysicalGround: false,
      terrainSegments: opts.isTouchPhone ? 56 : 76,
    };
  }

  if (level === 1) {
    return {
      level: 1,
      label: 'Fast',
      pixelRatio: Math.min(safeDpr, opts.isTouchPhone ? 1.0 : 1.1),
      shadowsEnabled: false,
      shadowMapRes: 0,
      postProcessingEnabled: false,
      cameraFar: 460,
      fogDensityScale: 1.18,
      rainRatio: 0.38,
      rippleRatio: 0.4,
      bloodRatio: 0.5,
      lightSkyShader: true,
      usePhysicalGround: false,
      terrainSegments: opts.isTouchPhone ? 64 : 88,
    };
  }

  if (level === 2) {
    return {
      level: 2,
      label: 'Balanced',
      pixelRatio: Math.min(safeDpr, opts.isTouchPhone ? 1.25 : 1.35),
      shadowsEnabled: true,
      shadowMapRes: opts.isTouchPhone ? 512 : 1024,
      postProcessingEnabled: false,
      cameraFar: opts.isTouchPhone ? 560 : 650,
      fogDensityScale: opts.isTouchPhone ? 1.08 : 1.0,
      rainRatio: opts.isTouchPhone ? 0.58 : 0.78,
      rippleRatio: opts.isTouchPhone ? 0.6 : 0.82,
      bloodRatio: opts.isTouchPhone ? 0.7 : 0.88,
      lightSkyShader: opts.isTouchPhone,
      usePhysicalGround: !opts.isTouchPhone,
      terrainSegments: opts.isTouchPhone ? 68 : 104,
    };
  }

  if (level === 3) {
    return {
      level: 3,
      label: 'High',
      pixelRatio: Math.min(safeDpr, opts.isTouchPhone ? 1.35 : 1.75),
      shadowsEnabled: true,
      shadowMapRes: opts.isTouchPhone ? 1024 : 2048,
      postProcessingEnabled: !opts.isTouchPhone,
      cameraFar: opts.isTouchPhone ? 640 : 820,
      fogDensityScale: 1.0,
      rainRatio: opts.isTouchPhone ? 0.78 : 0.95,
      rippleRatio: opts.isTouchPhone ? 0.75 : 1.0,
      bloodRatio: opts.isTouchPhone ? 0.85 : 1.0,
      lightSkyShader: opts.isTouchPhone,
      usePhysicalGround: !opts.isTouchPhone,
      terrainSegments: opts.isTouchPhone ? 72 : 112,
    };
  }

  return {
    level: 4,
    label: 'Ultra',
    pixelRatio: Math.min(safeDpr, opts.isTouchPhone ? 1.5 : 2.0),
    shadowsEnabled: true,
    shadowMapRes: opts.isTouchPhone ? 1024 : 2048,
    postProcessingEnabled: !opts.isTouchPhone,
    cameraFar: opts.isTouchPhone ? 680 : 880,
    fogDensityScale: 0.96,
    rainRatio: 1.0,
    rippleRatio: 1.0,
    bloodRatio: 1.0,
    lightSkyShader: false,
    usePhysicalGround: true,
    terrainSegments: opts.isTouchPhone ? 80 : 112,
  };
}

/**
 * Pure, hysteresis-damped adaptive FPS scaler.
 * Steps down quickly when frame times drag on Android phones and recovers conservatively
 * only after sustained headroom so resolution never oscillates ("pumps").
 */
export class AdaptiveFpsScaler {
  private currentLevel: AdaptiveQualityLevel;
  private minLevel: AdaptiveQualityLevel = 0;
  private maxLevel: AdaptiveQualityLevel;
  private emaFrameMs = 16.7;
  private lowAccumSec = 0;
  private highAccumSec = 0;
  private cooldownSec = 2.0;
  private enabled = true;
  private readonly isTouchPhone: boolean;

  constructor(opts: {
    tier: GraphicsQualityTier;
    isTouchPhone: boolean;
    isSoftwareGl: boolean;
  }) {
    this.isTouchPhone = opts.isTouchPhone;
    const base = getBaselineQualityLevel(opts.tier, opts.isTouchPhone, opts.isSoftwareGl);
    this.currentLevel = base;
    this.maxLevel = opts.tier === 'auto' ? (opts.isTouchPhone ? 3 : 4) : base;
    this.enabled = !opts.isSoftwareGl && opts.tier === 'auto';
  }

  public setTier(tier: GraphicsQualityTier, isSoftwareGl: boolean): AdaptiveQualityLevel {
    const base = getBaselineQualityLevel(tier, this.isTouchPhone, isSoftwareGl);
    this.currentLevel = base;
    this.maxLevel = tier === 'auto' ? (this.isTouchPhone ? 3 : 4) : base;
    this.enabled = !isSoftwareGl && tier === 'auto';
    this.reset();
    return this.currentLevel;
  }

  public getLevel(): AdaptiveQualityLevel {
    return this.currentLevel;
  }

  public getEmaFps(): number {
    return Math.round(1000 / Math.max(4, this.emaFrameMs));
  }

  public reset() {
    this.emaFrameMs = 16.7;
    this.lowAccumSec = 0;
    this.highAccumSec = 0;
    this.cooldownSec = 2.0;
  }

  public sampleFrame(rawDtSec: number): AdaptiveScalerEvent {
    const noChange: AdaptiveScalerEvent = {
      changed: false,
      level: this.currentLevel,
      direction: 'none',
      emaFps: this.getEmaFps(),
    };
    if (!this.enabled) return noChange;
    // Ignore tab-switch spikes and tiny zero-delta frames
    if (!Number.isFinite(rawDtSec) || rawDtSec <= 0.002 || rawDtSec > 0.25) {
      return noChange;
    }

    const frameMs = rawDtSec * 1000;
    const alpha = 1 - Math.exp(-rawDtSec * 2.8);
    this.emaFrameMs += (frameMs - this.emaFrameMs) * alpha;
    const emaFps = 1000 / Math.max(4, this.emaFrameMs);

    if (this.cooldownSec > 0) {
      this.cooldownSec = Math.max(0, this.cooldownSec - rawDtSec);
      return { ...noChange, emaFps: Math.round(emaFps) };
    }

    const downThresholdFps = this.isTouchPhone ? 38 : 44;
    const upThresholdFps = this.isTouchPhone ? 55 : 57;

    if (emaFps < downThresholdFps && this.currentLevel > this.minLevel) {
      this.lowAccumSec += rawDtSec;
      this.highAccumSec = 0;
      if (this.lowAccumSec >= 1.8) {
        this.currentLevel = (this.currentLevel - 1) as AdaptiveQualityLevel;
        this.lowAccumSec = 0;
        this.cooldownSec = 3.0;
        return {
          changed: true,
          level: this.currentLevel,
          direction: 'down',
          emaFps: Math.round(emaFps),
        };
      }
    } else if (emaFps > upThresholdFps && this.currentLevel < this.maxLevel) {
      this.highAccumSec += rawDtSec;
      this.lowAccumSec = 0;
      if (this.highAccumSec >= 6.5) {
        this.currentLevel = (this.currentLevel + 1) as AdaptiveQualityLevel;
        this.highAccumSec = 0;
        this.cooldownSec = 8.0;
        return {
          changed: true,
          level: this.currentLevel,
          direction: 'up',
          emaFps: Math.round(emaFps),
        };
      }
    } else {
      this.lowAccumSec = Math.max(0, this.lowAccumSec - rawDtSec * 0.5);
      this.highAccumSec = Math.max(0, this.highAccumSec - rawDtSec * 0.5);
    }

    return { ...noChange, emaFps: Math.round(emaFps) };
  }
}
