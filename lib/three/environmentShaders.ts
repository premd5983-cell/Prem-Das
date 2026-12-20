import * as THREE from 'three';
import { MAP_THEMES, MapThemeId, TimeOfDayMode } from '@/lib/world/types';

export const CinematicFilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainIntensity: { value: 0.018 },
    uVignette: { value: 0.22 },
    uGradeTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    uniform float uVignette;
    uniform vec3 uGradeTint;
    varying vec2 vUv;
    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      vec3 graded = mix(col.rgb, col.rgb * col.rgb * (3.0 - 2.0 * col.rgb), 0.14) * uGradeTint;
      float grain = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrainIntensity;
      vec2 dist = (vUv - 0.5) * 1.414;
      float vig = clamp(1.0 - dot(dist, dist) * uVignette, 0.55, 1.0);
      col.rgb = max(vec3(0.0), (graded + grain) * vig);
      gl_FragColor = col;
    }
  `,
};

export interface ResolvedLightingProfile {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunElevation: number;
  sunAzimuth: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  rimColor: string;
  rimIntensity: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  hasStars: boolean;
  auroraEnabled: boolean;
  rainIntensity: number;
  envIntensity: number;
}

/**
 * Resolves clean, evenly distributed PBR lighting for every map in BOTH Day Mode and Night Mode.
 */
export function resolveLightingProfile(
  mapThemeId: MapThemeId,
  timeOfDay: TimeOfDayMode,
): ResolvedLightingProfile {
  const theme = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;

  if (timeOfDay === 'day') {
    const dayOverrides: Record<MapThemeId, Partial<ResolvedLightingProfile>> = {
      tokyo: {
        skyTop: '#2c6cb8',
        skyMid: '#6ba8e5',
        skyHorizon: '#cfe6fa',
        fogColor: '#c4ddf4',
        fogDensity: 0.0020,
        sunColor: '#fff6e6',
        sunIntensity: 2.60,
        sunElevation: 0.78,
        sunAzimuth: 0.65,
        fillColor: '#dbeafe',
        fillIntensity: 1.12,
        hemiSky: '#d8ecff',
        hemiGround: '#7a8796',
        hemiIntensity: 1.50,
        ambientColor: '#e8f1fa',
        ambientIntensity: 0.38,
        exposure: 1.10,
        rainIntensity: 0.12,
      },
      cyberpunk: {
        skyTop: '#3162a8',
        skyMid: '#709bd6',
        skyHorizon: '#d4e2f4',
        fogColor: '#c6d6eb',
        fogDensity: 0.0022,
        sunColor: '#fff4e4',
        sunIntensity: 2.52,
        sunElevation: 0.72,
        sunAzimuth: 0.92,
        fillColor: '#dbeafe',
        fillIntensity: 1.14,
        hemiSky: '#d5e6fc',
        hemiGround: '#7a8396',
        hemiIntensity: 1.48,
        ambientColor: '#e6effa',
        ambientIntensity: 0.40,
        exposure: 1.10,
        rainIntensity: 0,
      },
      jungle: {
        skyTop: '#2678b5',
        skyMid: '#6ab8d8',
        skyHorizon: '#d8efe4',
        fogColor: '#c8e4d8',
        fogDensity: 0.0021,
        sunColor: '#fff5dc',
        sunIntensity: 2.64,
        sunElevation: 0.84,
        sunAzimuth: 0.48,
        fillColor: '#e0f5ec',
        fillIntensity: 1.10,
        hemiSky: '#dcf6ec',
        hemiGround: '#72886f',
        hemiIntensity: 1.52,
        ambientColor: '#eaf6f0',
        ambientIntensity: 0.38,
        exposure: 1.09,
        rainIntensity: 0,
      },
      classic: {
        skyTop: '#4a729c',
        skyMid: '#8aa9c4',
        skyHorizon: '#dce4ea',
        fogColor: '#cfd8df',
        fogDensity: 0.0024,
        sunColor: '#fff4e2',
        sunIntensity: 2.48,
        sunElevation: 0.66,
        sunAzimuth: 0.82,
        fillColor: '#e2ebf4',
        fillIntensity: 1.18,
        hemiSky: '#dbe7f2',
        hemiGround: '#86857d',
        hemiIntensity: 1.48,
        ambientColor: '#eef2f5',
        ambientIntensity: 0.40,
        exposure: 1.08,
        rainIntensity: 0,
      },
      indian: {
        skyTop: '#2d72b8',
        skyMid: '#7cb4df',
        skyHorizon: '#f5dfc0',
        fogColor: '#ebd7ba',
        fogDensity: 0.0020,
        sunColor: '#ffeed2',
        sunIntensity: 2.68,
        sunElevation: 0.64,
        sunAzimuth: 0.56,
        fillColor: '#e0ecfa',
        fillIntensity: 1.08,
        hemiSky: '#e8f1fb',
        hemiGround: '#948066',
        hemiIntensity: 1.50,
        ambientColor: '#f7efe3',
        ambientIntensity: 0.38,
        exposure: 1.08,
        rainIntensity: 0,
      },
    };
    const d = dayOverrides[mapThemeId] || dayOverrides.tokyo;
    return {
      skyTop: d.skyTop ?? theme.skyTop,
      skyMid: d.skyMid ?? theme.skyMid,
      skyHorizon: d.skyHorizon ?? theme.skyHorizon,
      fogColor: d.fogColor ?? theme.fogColor,
      fogDensity: d.fogDensity ?? 0.0021,
      sunColor: d.sunColor ?? '#fff5e4',
      sunIntensity: d.sunIntensity ?? 2.60,
      sunElevation: d.sunElevation ?? 0.76,
      sunAzimuth: d.sunAzimuth ?? 0.65,
      fillColor: d.fillColor ?? '#dbeafe',
      fillIntensity: d.fillIntensity ?? 1.12,
      hemiSky: d.hemiSky ?? '#d4e8ff',
      hemiGround: d.hemiGround ?? '#7a8796',
      hemiIntensity: d.hemiIntensity ?? 1.50,
      ambientColor: d.ambientColor ?? '#e2ecf5',
      ambientIntensity: d.ambientIntensity ?? 0.38,
      rimColor: '#e0f2fe',
      rimIntensity: 0.90,
      exposure: d.exposure ?? 1.10,
      bloomStrength: 0.10,
      bloomThreshold: 0.94,
      hasStars: false,
      auroraEnabled: false,
      rainIntensity: d.rainIntensity ?? 0,
      envIntensity: 0.98,
    };
  }

  const nightOverrides: Record<MapThemeId, Partial<ResolvedLightingProfile>> = {
    tokyo: {
      skyTop: '#0d1930',
      skyMid: '#1a3154',
      skyHorizon: '#31507e',
      fogColor: '#1f3659',
      rainIntensity: 0.72,
      rimColor: '#7dd3fc',
    },
    cyberpunk: {
      skyTop: '#101a36',
      skyMid: '#213361',
      skyHorizon: '#385088',
      fogColor: '#243866',
      rainIntensity: 0.30,
      rimColor: '#7dd3fc',
    },
    jungle: {
      skyTop: '#0e2030',
      skyMid: '#1a3952',
      skyHorizon: '#315870',
      fogColor: '#214054',
      rainIntensity: 0.18,
      rimColor: '#6ee7b7',
    },
    classic: {
      skyTop: '#121f32',
      skyMid: '#243a54',
      skyHorizon: '#3e5672',
      fogColor: '#2b3f57',
      rainIntensity: 0,
      rimColor: '#bae6fd',
    },
    indian: {
      skyTop: '#111c36',
      skyMid: '#24395e',
      skyHorizon: '#435880',
      fogColor: '#2d3f61',
      rainIntensity: 0,
      rimColor: '#fde68a',
    },
  };
  const n = nightOverrides[mapThemeId] || nightOverrides.tokyo;
  return {
    skyTop: n.skyTop ?? '#0d1930',
    skyMid: n.skyMid ?? '#1a3154',
    skyHorizon: n.skyHorizon ?? '#31507e',
    fogColor: n.fogColor ?? '#1f3659',
    fogDensity: 0.0022,
    sunColor: '#ffe0b3',
    sunIntensity: 2.05,
    sunElevation: 0.62,
    sunAzimuth: 0.72,
    fillColor: '#9bc4f0',
    fillIntensity: 0.85,
    hemiSky: '#7ab0ea',
    hemiGround: '#425570',
    hemiIntensity: 1.00,
    ambientColor: '#a8c6e8',
    ambientIntensity: 0.28,
    rimColor: n.rimColor ?? '#7dd3fc',
    rimIntensity: 1.70,
    exposure: 1.14,
    bloomStrength: 0.20,
    bloomThreshold: 0.88,
    hasStars: true,
    auroraEnabled: false,
    rainIntensity: n.rainIntensity ?? 0,
    envIntensity: 1.22,
  };
}

/**
 * Sky dome ShaderMaterial with adaptive `uLightMode` uniform so Android phones run a
 * single-octave cloud pass while desktop PCs keep full dual-octave clouds and twinkling stars.
 */
export function createDynamicSkyMaterial(
  profile: ResolvedLightingProfile,
  lightMode = false,
): THREE.ShaderMaterial {
  const elev = profile.sunElevation;
  const azim = profile.sunAzimuth;
  const sunDir = new THREE.Vector3(
    Math.cos(elev) * Math.sin(azim),
    Math.sin(elev),
    -Math.cos(elev) * Math.cos(azim),
  ).normalize();

  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyTop: { value: new THREE.Color(profile.skyTop) },
      uSkyMid: { value: new THREE.Color(profile.skyMid) },
      uSkyHorizon: { value: new THREE.Color(profile.skyHorizon) },
      uFogColor: { value: new THREE.Color(profile.fogColor) },
      uSunColor: { value: new THREE.Color(profile.sunColor) },
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
      uTimeOfDayShift: { value: 0 },
      uHasStars: { value: profile.hasStars ? 1.0 : 0.0 },
      uAurora: { value: profile.auroraEnabled ? 1.0 : 0.0 },
      uLightMode: { value: lightMode ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSkyTop;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uTimeOfDayShift;
      uniform float uHasStars;
      uniform float uLightMode;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        vec3 horizonTint = mix(uSkyHorizon, uSunColor * 0.78, uTimeOfDayShift * 0.14);
        vec3 col = mix(uFogColor, horizonTint, smoothstep(-0.12, 0.08, h));
        col = mix(col, uSkyMid, smoothstep(0.06, 0.38, h));
        col = mix(col, uSkyTop, smoothstep(0.32, 0.88, h));

        vec3 sDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sDir), 0.0);
        float sunHalo = pow(sunDot, 20.0) * 0.18 + pow(sunDot, 128.0) * 0.38;
        float sunDisc = smoothstep(0.9988, 0.9995, sunDot) * 1.15;
        col += uSunColor * (sunHalo + sunDisc) * smoothstep(-0.06, 0.14, h);

        if (h > 0.02) {
          vec2 cloudUv = dir.xz / (h + 0.24) * 1.32 + vec2(uTime * 0.007, uTime * 0.003);
          float c = 0.55 * noise2(cloudUv);
          if (uLightMode < 0.5) {
            c += 0.2475 * noise2(cloudUv * 2.09);
          } else {
            c *= 1.32;
          }
          float cloudMask = smoothstep(0.48, 0.78, c) * smoothstep(0.02, 0.22, h) * smoothstep(0.95, 0.45, h);
          vec3 cloudCol = mix(uSkyMid * 1.18, vec3(0.95, 0.97, 1.0), uHasStars > 0.5 ? 0.15 : 0.65);
          col = mix(col, cloudCol, cloudMask * (uHasStars > 0.5 ? 0.28 : 0.46));
        }

        if (uHasStars > 0.5 && h > 0.08 && uLightMode < 0.5) {
          vec2 starGrid = floor(dir.xz / (h + 0.18) * 95.0);
          float rnd = hash21(starGrid);
          if (rnd > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 90.0);
            col += vec3(0.86, 0.93, 1.0) * twinkle * smoothstep(0.08, 0.42, h) * 0.72;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Fast pre-baked procedural equirectangular sky texture for software WebGL fallback.
 */
export function createSoftwareSkyTexture(profile: ResolvedLightingProfile): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, profile.skyTop);
  grad.addColorStop(0.45, profile.skyMid);
  grad.addColorStop(0.74, profile.skyHorizon);
  grad.addColorStop(1, profile.fogColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = profile.hasStars ? 'rgba(180, 205, 235, 0.12)' : 'rgba(255, 255, 255, 0.36)';
  for (let i = 0; i < 18; i++) {
    const cx = ((i * 79 + 34) % 480) + 16;
    const cy = 58 + ((i * 29) % 72);
    const rx = 28 + (i % 4) * 14;
    const ry = 8 + (i % 3) * 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (profile.hasStars) {
    ctx.fillStyle = 'rgba(225, 240, 255, 0.85)';
    for (let i = 0; i < 110; i++) {
      const sx = (i * 97.3) % 512;
      const sy = (i * 43.1) % 135;
      const r = i % 5 === 0 ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const sunX = 180;
  const sunY = Math.max(40, 168 - profile.sunElevation * 110);
  const sGrad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 36);
  sGrad.addColorStop(0, '#ffffff');
  sGrad.addColorStop(0.28, profile.sunColor);
  sGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
