import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {
  BACKPACKS,
  BackpackId,
  EmoteId,
  EnterableBuilding,
  GRENADES,
  GraphicsQualityTier,
  IMPLANTS,
  ImplantId,
  MAP_THEMES,
  MapThemeId,
  OperatorId,
  OperatorSkinId,
  PetId,
  RemotePlayerRenderState,
  TimeOfDayMode,
  VEHICLES,
  VehicleId,
  VehicleSkinId,
  VisorTintId,
  WEAPONS,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
  WorldEvent,
  WorldObstacle,
  WorldRockCollider,
  WorldSimState,
} from '@/lib/world/types';
import {
  CENTRAL_OVERPASS_BRIDGE,
  buildWorldArchitecture,
  createEnterableBuildings,
  createWorldRocks,
  createWorldTrees,
  groundHeightAt,
  resolveThirdPersonCameraPos,
  walkableFloorHeightAt,
} from '@/lib/world/physics';
import { computeSwapPopScale, type ShowcaseObjectTarget } from '@/lib/world/deviceAndLoadout';
import {
  HumanCharacterRig,
  buildHumanCharacter,
  buildStandaloneBackpack3D,
  clearSkinBundleCache,
} from './humanCharacter';
import { CompanionPetRig3D, buildCompanionPet3D } from './pets3d';
import { VehicleRig3D, buildVehicle3D } from './vehicle3d';
import { WeaponRig3D, buildWeapon3D } from './weapons3d';

// =============================================================================
// SECTION: RENDERER POST-PROCESSING & DYNAMIC SKY SHADER
// =============================================================================
const CinematicFilmShader = {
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
      // Mild cinematic S-curve & per-map color grading (never crushes blacks)
      vec3 graded = mix(col.rgb, col.rgb * col.rgb * (3.0 - 2.0 * col.rgb), 0.14) * uGradeTint;
      float grain = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrainIntensity;
      vec2 dist = (vUv - 0.5) * 1.414;
      float vig = clamp(1.0 - dot(dist, dist) * uVignette, 0.55, 1.0);
      col.rgb = max(vec3(0.0), (graded + grain) * vig);
      gl_FragColor = col;
    }
  `,
};

interface ResolvedLightingProfile {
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
 * Eliminates dark/muddy shadows and harsh colored aura washes while preserving each arena's distinct atmosphere.
 */
function resolveLightingProfile(mapThemeId: MapThemeId, timeOfDay: TimeOfDayMode): ResolvedLightingProfile {
  const theme = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;

  if (timeOfDay === 'day') {
    const dayOverrides: Record<
      MapThemeId,
      Partial<ResolvedLightingProfile>
    > = {
      tokyo: {
        skyTop: '#2c6cb8',
        skyMid: '#6ba8e5',
        skyHorizon: '#cfe6fa',
        fogColor: '#c4ddf4',
        fogDensity: 0.0022,
        sunColor: '#fff6e6',
        sunIntensity: 2.45,
        sunElevation: 0.78,
        sunAzimuth: 0.65,
        fillColor: '#dbeafe',
        fillIntensity: 1.05,
        hemiSky: '#d8ecff',
        hemiGround: '#6c7785',
        hemiIntensity: 1.45,
        ambientColor: '#e8f1fa',
        ambientIntensity: 0.36,
        exposure: 1.08,
        rainIntensity: 0.12,
      },
      cyberpunk: {
        skyTop: '#3162a8',
        skyMid: '#709bd6',
        skyHorizon: '#d4e2f4',
        fogColor: '#c6d6eb',
        fogDensity: 0.0024,
        sunColor: '#fff4e4',
        sunIntensity: 2.38,
        sunElevation: 0.72,
        sunAzimuth: 0.92,
        fillColor: '#dbeafe',
        fillIntensity: 1.08,
        hemiSky: '#d5e6fc',
        hemiGround: '#6d7588',
        hemiIntensity: 1.42,
        ambientColor: '#e6effa',
        ambientIntensity: 0.38,
        exposure: 1.08,
        rainIntensity: 0,
      },
      jungle: {
        skyTop: '#2678b5',
        skyMid: '#6ab8d8',
        skyHorizon: '#d8efe4',
        fogColor: '#c8e4d8',
        fogDensity: 0.0023,
        sunColor: '#fff5dc',
        sunIntensity: 2.52,
        sunElevation: 0.84,
        sunAzimuth: 0.48,
        fillColor: '#e0f5ec',
        fillIntensity: 1.05,
        hemiSky: '#dcf6ec',
        hemiGround: '#677d64',
        hemiIntensity: 1.48,
        ambientColor: '#eaf6f0',
        ambientIntensity: 0.36,
        exposure: 1.07,
        rainIntensity: 0,
      },
      classic: {
        skyTop: '#4a729c',
        skyMid: '#8aa9c4',
        skyHorizon: '#dce4ea',
        fogColor: '#cfd8df',
        fogDensity: 0.0028,
        sunColor: '#fff4e2',
        sunIntensity: 2.32,
        sunElevation: 0.66,
        sunAzimuth: 0.82,
        fillColor: '#e2ebf4',
        fillIntensity: 1.12,
        hemiSky: '#dbe7f2',
        hemiGround: '#7b7a72',
        hemiIntensity: 1.44,
        ambientColor: '#eef2f5',
        ambientIntensity: 0.38,
        exposure: 1.06,
        rainIntensity: 0,
      },
      indian: {
        skyTop: '#2d72b8',
        skyMid: '#7cb4df',
        skyHorizon: '#f5dfc0',
        fogColor: '#ebd7ba',
        fogDensity: 0.0022,
        sunColor: '#ffeed2',
        sunIntensity: 2.58,
        sunElevation: 0.64,
        sunAzimuth: 0.56,
        fillColor: '#e0ecfa',
        fillIntensity: 1.02,
        hemiSky: '#e8f1fb',
        hemiGround: '#8c775c',
        hemiIntensity: 1.45,
        ambientColor: '#f7efe3',
        ambientIntensity: 0.35,
        exposure: 1.06,
        rainIntensity: 0,
      },
    };
    const d = dayOverrides[mapThemeId] || dayOverrides.tokyo;
    return {
      skyTop: d.skyTop ?? theme.skyTop,
      skyMid: d.skyMid ?? theme.skyMid,
      skyHorizon: d.skyHorizon ?? theme.skyHorizon,
      fogColor: d.fogColor ?? theme.fogColor,
      fogDensity: d.fogDensity ?? 0.0023,
      sunColor: d.sunColor ?? '#fff5e4',
      sunIntensity: d.sunIntensity ?? 2.45,
      sunElevation: d.sunElevation ?? 0.76,
      sunAzimuth: d.sunAzimuth ?? 0.65,
      fillColor: d.fillColor ?? '#dbeafe',
      fillIntensity: d.fillIntensity ?? 1.06,
      hemiSky: d.hemiSky ?? '#d8ecff',
      hemiGround: d.hemiGround ?? '#6c7785',
      hemiIntensity: d.hemiIntensity ?? 1.45,
      ambientColor: d.ambientColor ?? '#eaf1f8',
      ambientIntensity: d.ambientIntensity ?? 0.36,
      rimColor: '#e2ecf8',
      rimIntensity: 0.38,
      exposure: d.exposure ?? 1.08,
      bloomStrength: 0.08,
      bloomThreshold: 0.96,
      hasStars: false,
      auroraEnabled: false,
      rainIntensity: d.rainIntensity ?? 0,
      envIntensity: 0.82,
    };
  }

  // Balanced, clearly readable Night Mode — evenly lit moonlit visibility with zero pitch-black shadows or aura glare
  const nightOverrides: Record<MapThemeId, Partial<ResolvedLightingProfile>> = {
    tokyo: {
      skyTop: '#0d182b',
      skyMid: '#1b2e4d',
      skyHorizon: '#31496c',
      fogColor: '#253957',
      rainIntensity: 0.68,
    },
    cyberpunk: {
      skyTop: '#10192f',
      skyMid: '#1e2c4f',
      skyHorizon: '#344770',
      fogColor: '#27375a',
      rainIntensity: 0.15,
    },
    jungle: {
      skyTop: '#0d1c2b',
      skyMid: '#19344a',
      skyHorizon: '#2f5268',
      fogColor: '#244154',
      rainIntensity: 0,
    },
    classic: {
      skyTop: '#131d2c',
      skyMid: '#243448',
      skyHorizon: '#3d4f63',
      fogColor: '#2e3e52',
      rainIntensity: 0,
    },
    indian: {
      skyTop: '#111b30',
      skyMid: '#223352',
      skyHorizon: '#3e4e6e',
      fogColor: '#2f3e59',
      rainIntensity: 0,
    },
  };
  const n = nightOverrides[mapThemeId] || nightOverrides.tokyo;
  return {
    skyTop: n.skyTop ?? '#0f1a2e',
    skyMid: n.skyMid ?? '#1d304e',
    skyHorizon: n.skyHorizon ?? '#334b6d',
    fogColor: n.fogColor ?? '#263a58',
    fogDensity: 0.0028,
    sunColor: '#dcecff',
    sunIntensity: 1.62,
    sunElevation: 0.62,
    sunAzimuth: 0.74,
    fillColor: '#b7cee8',
    fillIntensity: 0.98,
    hemiSky: '#8db4e0',
    hemiGround: '#4a586d',
    hemiIntensity: 1.28,
    ambientColor: '#c8daf0',
    ambientIntensity: 0.44,
    rimColor: '#cfe2f8',
    rimIntensity: 0.42,
    exposure: 1.14,
    bloomStrength: 0.14,
    bloomThreshold: 0.93,
    hasStars: true,
    auroraEnabled: false,
    rainIntensity: n.rainIntensity ?? 0,
    envIntensity: 0.72,
  };
}

function createDynamicSkyMaterial(profile: ResolvedLightingProfile): THREE.ShaderMaterial {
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
      uniform float uAurora;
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

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.55;
        for (int i = 0; i < 2; i++) {
          v += amp * noise2(p);
          p *= 2.09;
          amp *= 0.45;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        vec3 horizonTint = mix(uSkyHorizon, uSunColor * 0.78, uTimeOfDayShift * 0.14);
        vec3 col = mix(uFogColor, horizonTint, smoothstep(-0.12, 0.08, h));
        col = mix(col, uSkyMid, smoothstep(0.06, 0.38, h));
        col = mix(col, uSkyTop, smoothstep(0.32, 0.88, h));

        // Clean natural sun / moon disc without overpowering haze aura
        vec3 sDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sDir), 0.0);
        float sunHalo = pow(sunDot, 20.0) * 0.18 + pow(sunDot, 128.0) * 0.38;
        float sunDisc = smoothstep(0.9988, 0.9995, sunDot) * 1.15;
        col += uSunColor * (sunHalo + sunDisc) * smoothstep(-0.06, 0.14, h);

        // Soft realistic drifting clouds
        if (h > 0.02) {
          vec2 cloudUv = dir.xz / (h + 0.24) * 1.32 + vec2(uTime * 0.007, uTime * 0.003);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.48, 0.78, c) * smoothstep(0.02, 0.22, h) * smoothstep(0.95, 0.45, h);
          vec3 cloudCol = mix(uSkyMid * 1.18, vec3(0.95, 0.97, 1.0), uHasStars > 0.5 ? 0.15 : 0.65);
          col = mix(col, cloudCol, cloudMask * (uHasStars > 0.5 ? 0.28 : 0.46));
        }

        // Crisp twinkling starfield in Night Mode
        if (uHasStars > 0.5 && h > 0.08) {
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
 * Fast pre-baked procedural equirectangular sky texture for software WebGL fallback
 */
function createSoftwareSkyTexture(profile: ResolvedLightingProfile): THREE.CanvasTexture | null {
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

  // Crisp soft daytime/nighttime cumulus clouds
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

  // Twinkling starfield in Night Mode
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

  // Clean sun / moon disc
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

function createProceduralFacadeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#d4d8de';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle architectural concrete/masonry block variation
  const rows = 8;
  const cols = 4;
  const rw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const shade = 204 + (((r * 19 + col * 37) % 19) - 9);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
      const offsetX = (r % 2) * (rw * 0.5);
      ctx.fillRect((col * rw + offsetX) % 256, r * rh, rw - 2, rh - 2);
    }
  }
  // Fine architectural expansion joints
  ctx.strokeStyle = 'rgba(40, 46, 54, 0.24)';
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(256, r * rh);
    ctx.stroke();
  }
  for (let col = 0; col <= cols; col++) {
    ctx.beginPath();
    ctx.moveTo(col * rw, 0);
    ctx.lineTo(col * rw, 256);
    ctx.stroke();
  }
  // Micro weathering speckle
  for (let i = 0; i < 420; i++) {
    const px = (i * 73) % 256;
    const py = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(24,28,34,0.09)';
    ctx.fillRect(px, py, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralRoadTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#c8ccd2';
  ctx.fillRect(0, 0, 256, 256);
  // Realistic asphalt mineral aggregate speckle + subtle tire-track sheen
  for (let i = 0; i < 1600; i++) {
    const px = (i * 97 + 13) % 256;
    const py = (i * 193 + 29) % 256;
    const v = 162 + ((i * 31) % 66);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(46, 0, 38, 256);
  ctx.fillRect(172, 0, 38, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural military aviation fuselage livery texture (panel lines, rivets, stencil markings & airforce stripe)
 */
function createAircraftLiveryTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // Crisp light-tactical USAF air-superiority aluminum grey base
  ctx.fillStyle = '#9aa7b6';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle weathered fuselage panel tonal variation
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x * 13 + y * 7) % 15) - 7;
      ctx.fillStyle = `rgb(${154 + shade}, ${167 + shade}, ${182 + shade})`;
      ctx.fillRect(x + 1, y + 1, 62, 62);
    }
  }

  // Crisp riveted aluminum skin seam lines
  ctx.strokeStyle = 'rgba(42, 52, 66, 0.45)';
  ctx.lineWidth = 1.5;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Rivet dots along seams
  ctx.fillStyle = 'rgba(240, 246, 255, 0.35)';
  for (let y = 6; y < 512; y += 64) {
    for (let x = 8; x < 512; x += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Slate-charcoal tactical belt & rescue stencil band
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 224, 512, 24);
  ctx.fillStyle = '#e5a93c';
  ctx.fillRect(0, 248, 512, 6);

  // Crisp dark-slate air-force hull ID markings
  ctx.fillStyle = '#25303f';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('IR-130J', 42, 206);
  ctx.fillText('IR-130J', 300, 206);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface BloodStreak {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  stained: boolean;
}

interface ShellCasing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  life: number;
}

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ShockwaveVfx {
  mesh: THREE.Mesh;
  dome: THREE.Mesh;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
}

interface PuddleRipple {
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
  maxScale: number;
}

export type ShowcaseKind = 'operator' | 'weapon' | 'implant' | 'vehicle' | 'squad' | 'pet' | 'backpack';

export interface ShowcaseConfig {
  kind: ShowcaseKind;
  previewUniverse?: boolean;
  /** 'combo' renders Character + selected Object together on the Preview stage */
  previewCombo?: boolean;
  operatorId: OperatorId;
  operatorSkinId: OperatorSkinId;
  implantId?: ImplantId;
  visorTintId?: VisorTintId;
  teammateOperatorId: OperatorId;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  weaponAttachments?: WeaponAttachments;
  backpackId?: BackpackId;
  vehicleId: VehicleId;
  vehicleSkinId: VehicleSkinId;
  showLobbyVehicle?: boolean;
  petId?: PetId;
  showPet?: boolean;
  emote: EmoteId;
  orbitYaw: number;
  operatorYaw?: number;
  petYaw?: number;
  vehicleYaw?: number;
  weaponYaw?: number;
  backpackYaw?: number;
  implantYaw?: number;
  orbitPitch?: number;
  zoomFactor?: number;
  autoSpin: boolean;
}

const TERRACE_POS = new THREE.Vector3(0, 7.2, 54);

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const combined = `${baseRenderer} ${unmasked}`;
    if (/SwiftShader|Software|llvmpipe|Mesa|Subzero/i.test(combined)) return true;
    if (typeof navigator !== 'undefined' && navigator.webdriver && !ext) return true;
    return false;
  } catch {
    return false;
  }
}

function createProceduralBloodSplatterTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

  // Irregular organic arterial pool core (NOT a clean circle!)
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 72);
  grad.addColorStop(0, 'rgba(65, 4, 8, 0.96)');
  grad.addColorStop(0.55, 'rgba(115, 8, 14, 0.88)');
  grad.addColorStop(0.85, 'rgba(92, 6, 10, 0.55)');
  grad.addColorStop(1, 'rgba(60, 4, 6, 0)');
  ctx.fillStyle = grad;

  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 46 + Math.sin(a * 3.0) * 14 + Math.cos(a * 5.0 + 1.2) * 11 + Math.sin(a * 7.0) * 7;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Radial satellite arterial spray streaks & fine droplets
  for (let i = 0; i < 42; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const d = 52 + ((i * 19.7) % 62);
    const rx = 3 + ((i * 1.7) % 8);
    const ry = 1.6 + ((i * 0.9) % 3.5);
    ctx.save();
    ctx.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
    ctx.rotate(a);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(90, 5, 10, 0.88)' : 'rgba(138, 10, 18, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralGroundTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = (i * 59.3) % 256;
    const y = (i * 131.7) % 256;
    const v = 120 + ((i * 37) % 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralBulletHoleTexture(surface: 'metal' | 'concrete'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);

  // Outer blast scorch halo
  const halo = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
  halo.addColorStop(0, 'rgba(10, 10, 12, 0.98)');
  halo.addColorStop(0.35, surface === 'metal' ? 'rgba(42, 46, 54, 0.85)' : 'rgba(68, 64, 58, 0.78)');
  halo.addColorStop(0.72, 'rgba(24, 22, 20, 0.35)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  // Radial fracture / bent metal jagged fissures
  ctx.strokeStyle = surface === 'metal' ? 'rgba(210, 220, 232, 0.62)' : 'rgba(30, 28, 25, 0.75)';
  ctx.lineWidth = surface === 'metal' ? 2.2 : 1.8;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.18;
    const len = 26 + ((i * 17) % 24);
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14);
    ctx.lineTo(64 + Math.cos(a + 0.08) * (len * 0.65), 64 + Math.sin(a + 0.08) * (len * 0.65));
    ctx.lineTo(64 + Math.cos(a) * len, 64 + Math.sin(a) * len);
    ctx.stroke();
  }

  // Deep impact cavity core
  ctx.fillStyle = '#050507';
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 14 + Math.sin(a * 5) * 3.5;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class OpenWorldSceneRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private container: HTMLElement;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private worldGroup = new THREE.Group();
  private biomeGroup = new THREE.Group();
  private terraceGroup = new THREE.Group();
  private showcaseGroup = new THREE.Group();
  private showcaseSubject = new THREE.Group();
  private firstFrameFired = false;
  private renderedFrameCount = 0;
  private onFirstFrameCallback: (() => void) | null = null;

  private skyMesh: THREE.Mesh | null = null;
  private skyShaderMat: THREE.ShaderMaterial | null = null;
  private skyTex: THREE.CanvasTexture | null = null;
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  private rimLight!: THREE.DirectionalLight;
  private terraceFillLight!: THREE.PointLight;
  private terraceCoolFillLight: THREE.PointLight | null = null;
  private terraceRimLight: THREE.PointLight | null = null;
  private terraceSpotLight: THREE.SpotLight | null = null;
  private muzzleFlashLight!: THREE.PointLight;
  private muzzleFlashTimer = 0;
  private explosionFlashLight: THREE.PointLight | null = null;
  private explosionFlashTimer = 0;
  private interiorLampLight: THREE.PointLight | null = null;
  private vehicleHeadlightSpot: THREE.SpotLight | null = null;
  private interiorBlend = 0;
  private currentMapThemeId: MapThemeId = 'tokyo';
  private timeOfDay: TimeOfDayMode = 'day';
  private shadowFrustumHalf = 54;
  private shadowMapRes = 1024;
  private flickeringLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number; speed: number }> = [];
  private floatingOrbs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];

  private groundTex: THREE.CanvasTexture | null;
  private wallTex: THREE.CanvasTexture | null;
  private roadTex: THREE.CanvasTexture | null;
  private contactShadowTex: THREE.CanvasTexture | null;
  private bloodSplatterTex: THREE.CanvasTexture | null;
  private bulletHoleMetalTex: THREE.CanvasTexture | null;
  private bulletHoleConcreteTex: THREE.CanvasTexture | null;
  private showcaseContactShadows: THREE.Mesh[] = [];
  private bulletHoleGroup = new THREE.Group();
  private worldBulletHoles: THREE.Mesh[] = [];
  private holoOrbitRings: THREE.Mesh[] = [];
  private skyTrafficMeshes: Array<{ mesh: THREE.Mesh; speed: number; baseZ: number; dir: number }> = [];
  private smokePlumes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];

  // GPU Post-Processing (strictly bypassed on software WebGL)
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private filmPass: ShaderPass | null = null;
  private postProcessingEnabled = false;
  private qualityTier: GraphicsQualityTier = 'auto';

  // 360° Holographic Inspection Pedestal (for Armory Weapons & Cybernetic Implants)
  private holoPedestalGroup = new THREE.Group();
  private holoPedestalRings: THREE.Mesh[] = [];
  private holoParticles: THREE.Points | null = null;
  private holoRimLight: THREE.PointLight | null = null;
  private showcaseImplantGroup: THREE.Group | null = null;

  private playerRig: HumanCharacterRig | null = null;
  private botRigs = new Map<string, HumanCharacterRig>();
  private remoteRigs = new Map<string, HumanCharacterRig>();
  private vehicleRigs = new Map<string, VehicleRig3D>();
  private lootMeshes = new Map<string, THREE.Group>();
  private pingMeshes = new Map<number, THREE.Group>();
  private safeZoneRing: THREE.Mesh | null = null;
  private cameraMode: 'tpp' | 'fpp' = 'tpp';
  private doorPivots = new Map<string, THREE.Group>();
  private buildingsList: EnterableBuilding[] = [];
  private obstaclesList: WorldObstacle[] = [];
  private rocksList: WorldRockCollider[] = [];
  private planeGroup: THREE.Group;
  private planePropellers: THREE.Group[] = [];
  private extractBeacon: THREE.Group;
  private tracerLines = new Map<number, THREE.Mesh>();
  private grenadeMeshes = new Map<number, THREE.Mesh>();

  // Showcase actors
  private showcaseOperator: HumanCharacterRig | null = null;
  private showcaseTeammate: HumanCharacterRig | null = null;
  private showcaseWeapon: WeaponRig3D | null = null;
  private showcaseVehicle: VehicleRig3D | null = null;
  private showcasePet: CompanionPetRig3D | null = null;
  private showcaseBackpack: { root: THREE.Group; dispose: () => void } | null = null;
  private previewUniverseActive = false;
  private worldPetRig: CompanionPetRig3D | null = null;
  private activePetId: PetId = 'dragon';
  private worldPetPos = new THREE.Vector3();
  private worldPetInit = false;
  private showcaseKey = '';
  private smoothOrbitYaw = 0;
  private smoothOpYaw = 0;
  private smoothPetYaw = 0.28;
  private smoothVehYaw = Math.PI * 0.24;
  private smoothWeaponYaw = Math.PI * 0.42;
  private smoothBackpackYaw = Math.PI;
  private smoothImplantYaw = 0;
  private smoothOrbitPitch = 0.08;
  private smoothZoom = 1.0;
  private autoSpinAccum = 0;
  private lastShowcaseAssetIds = {
    operator: '',
    pet: '',
    vehicle: '',
    weapon: '',
    backpack: '',
    implant: '',
  };
  private swapAnimProgress: Record<ShowcaseObjectTarget, number> = {
    operator: 1,
    pet: 1,
    vehicle: 1,
    weapon: 1,
    backpack: 1,
    implant: 1,
  };
  private swapBaseVehScale = 1;
  private swapPulseRings: Array<{ mesh: THREE.Mesh; age: number; maxAge: number; maxScale: number }> = [];
  private raycaster = new THREE.Raycaster();
  private pickNdc = new THREE.Vector2();

  // Interactive 3D Rain & Water Puddle Ripples
  private rainMesh: THREE.InstancedMesh;
  private rainDrops: RainDrop[] = [];
  private rippleMesh: THREE.InstancedMesh;
  private ripples: PuddleRipple[] = [];
  private currentRainIntensity = 1.0;

  // Volumetric Blood Spray, Blood Splatter Pools, Brass Casings, Sparks & Special Shockwaves
  private bloodStreaks: BloodStreak[] = [];
  private bloodMesh: THREE.InstancedMesh;
  private bloodPoolGroup = new THREE.Group();
  private bloodPools: THREE.Mesh[] = [];
  private shellCasings: ShellCasing[] = [];
  private shellMesh: THREE.InstancedMesh;
  private sparks: SparkParticle[] = [];
  private sparkMesh: THREE.InstancedMesh;
  private shockwaves: ShockwaveVfx[] = [];
  private bloodIntensity = 1.35;
  private fovBase = 60;

  // Gameplay camera smoothing
  private camPos = new THREE.Vector3(0, 8, 60);
  private camLook = new THREE.Vector3(0, 8, 54);
  private tmpCamTarget = new THREE.Vector3();
  private tmpMatrix = new THREE.Matrix4();
  private tmpPos = new THREE.Vector3();
  private tmpQuat = new THREE.Quaternion();
  private tmpScale = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpDir = new THREE.Vector3();
  private tmpColor = new THREE.Color();

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    const isTouchPhone =
      typeof window !== 'undefined' &&
      (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '') ||
        (window.matchMedia?.('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 620));
    const maxDpr = this.isSoftwareGl ? 0.55 : isTouchPhone ? 1.4 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.setClearColor('#131b2b', 1);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.fovBase,
      (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720),
      0.15,
      820,
    );

    try {
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.82;
    } catch {
      // Fallback safely if PMREM is unavailable on a constrained driver
    }

    this.groundTex = createProceduralGroundTexture();
    this.wallTex = createProceduralFacadeTexture();
    this.roadTex = createProceduralRoadTexture();
    this.contactShadowTex = createContactShadowTexture();
    this.bloodSplatterTex = createProceduralBloodSplatterTexture();
    this.bulletHoleMetalTex = createProceduralBulletHoleTexture('metal');
    this.bulletHoleConcreteTex = createProceduralBulletHoleTexture('concrete');

    this.setupLights();
    this.scene.add(this.worldGroup);
    this.worldGroup.add(this.biomeGroup);
    this.worldGroup.add(this.bloodPoolGroup);
    this.worldGroup.add(this.bulletHoleGroup);

    this.buildOpenStageTerrace();
    this.buildHoloInspectionPedestal();
    this.scene.add(this.terraceGroup);
    this.scene.add(this.showcaseGroup);
    this.showcaseGroup.position.copy(TERRACE_POS);
    this.showcaseGroup.add(this.holoPedestalGroup);
    this.showcaseGroup.add(this.showcaseSubject);

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.36, 0.45, 0.86);
      this.composer.addPass(this.bloomPass);
      this.filmPass = new ShaderPass(CinematicFilmShader);
      this.composer.addPass(this.filmPass);
      this.postProcessingEnabled = true;
    }

    this.planeGroup = this.buildC130Transport();
    this.worldGroup.add(this.planeGroup);

    this.extractBeacon = this.buildExtractionBeacon();
    this.worldGroup.add(this.extractBeacon);

    // Instanced Volumetric Blood Streaks (elongated arterial sprays)
    const maxBlood = this.isSoftwareGl ? 64 : 280;
    const bloodGeo = new THREE.BoxGeometry(0.032, 0.032, 0.24);
    const bloodMat = new THREE.MeshPhysicalMaterial({
      color: '#7a060e',
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.85,
    });
    this.bloodMesh = new THREE.InstancedMesh(bloodGeo, bloodMat, maxBlood);
    this.bloodMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bloodMesh.frustumCulled = false;
    this.scene.add(this.bloodMesh);
    for (let i = 0; i < maxBlood; i++) {
      this.bloodStreaks.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        stained: false,
      });
      this.hideInstance(this.bloodMesh, i);
    }

    // Instanced Brass Shell Casings
    const shellGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.048, 6);
    const shellMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.28, metalness: 0.88 });
    this.shellMesh = new THREE.InstancedMesh(shellGeo, shellMat, 80);
    this.shellMesh.frustumCulled = false;
    this.scene.add(this.shellMesh);
    for (let i = 0; i < 80; i++) {
      this.shellCasings.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        life: 0,
      });
      this.hideInstance(this.shellMesh, i);
    }

    // Instanced Impact Sparks
    const sparkGeo = new THREE.BoxGeometry(0.024, 0.024, 0.22);
    const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffd166' });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, 96);
    this.sparkMesh.frustumCulled = false;
    this.scene.add(this.sparkMesh);
    for (let i = 0; i < 96; i++) {
      this.sparks.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
      this.hideInstance(this.sparkMesh, i);
    }

    // Instanced 3D Falling Rain Streaks
    const rainCount = this.isSoftwareGl ? 110 : 620;
    const rainGeo = new THREE.CylinderGeometry(0.008, 0.004, 1.35, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#cfe4ff',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainMesh.frustumCulled = false;
    this.scene.add(this.rainMesh);
    for (let i = 0; i < rainCount; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 46,
        y: Math.random() * 28,
        z: (Math.random() - 0.5) * 46,
        speed: 22 + Math.random() * 12,
      });
      this.hideInstance(this.rainMesh, i);
    }

    // Instanced Expanding Concentric Water Puddle Ripples!
    const rippleCount = this.isSoftwareGl ? 36 : 96;
    const rippleGeo = new THREE.RingGeometry(0.76, 1.0, 18);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: '#b8dcff',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, rippleCount);
    this.rippleMesh.frustumCulled = false;
    this.scene.add(this.rippleMesh);
    for (let i = 0; i < rippleCount; i++) {
      this.ripples.push({
        x: (Math.random() - 0.5) * 34,
        y: 0.05,
        z: (Math.random() - 0.5) * 34,
        age: Math.random() * 1.1,
        maxAge: 0.75 + Math.random() * 0.55,
        maxScale: 0.45 + Math.random() * 0.65,
      });
      this.hideInstance(this.rippleMesh, i);
    }

    this.setMapTheme('tokyo');
  }

  private hideInstance(mesh: THREE.InstancedMesh, index: number) {
    this.tmpMatrix.makeScale(0, 0, 0);
    mesh.setMatrixAt(index, this.tmpMatrix);
  }

  // ===========================================================================
  // SECTION: LIGHTING RIGS (OUTDOOR SUN + STUDIO 3-POINT + POOLED COMBAT + INTERIOR)
  // ===========================================================================
  private setupLights() {
    this.sunLight = new THREE.DirectionalLight('#fff5e4', 2.45);
    this.sunLight.position.set(85, 118, 62);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.shadowMapRes = 1024;
      this.sunLight.shadow.mapSize.set(this.shadowMapRes, this.shadowMapRes);
      this.sunLight.shadow.camera.near = 6;
      this.sunLight.shadow.camera.far = 220;
      const d = this.shadowFrustumHalf;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Balanced opposing directional bounce fill so shaded surfaces stay evenly readable in Day & Night
    this.fillLight = new THREE.DirectionalLight('#dbeafe', 1.05);
    this.fillLight.position.set(-72, 64, -58);
    this.scene.add(this.fillLight);

    this.hemiLight = new THREE.HemisphereLight('#d8ecff', '#6c7785', 1.45);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight('#eaf1f8', 0.36);
    this.scene.add(this.ambientLight);

    // Subtle neutral separation rim (zero magenta/neon aura tint!)
    this.rimLight = new THREE.DirectionalLight('#e2ecf8', 0.38);
    this.rimLight.position.set(-55, 42, -68);
    this.scene.add(this.rimLight);

    // Clean neutral studio 3-point fill rig for Lobby / 360° Universe Showcase (enabled on all tiers, zero colored aura cones)
    this.terraceFillLight = new THREE.PointLight('#fffaf2', 26, 28, 1.15);
    this.terraceFillLight.position.set(TERRACE_POS.x + 2.8, TERRACE_POS.y + 3.1, TERRACE_POS.z + 5.2);
    this.scene.add(this.terraceFillLight);

    this.terraceCoolFillLight = new THREE.PointLight('#eef6ff', 18, 24, 1.2);
    this.terraceCoolFillLight.position.set(TERRACE_POS.x - 3.6, TERRACE_POS.y + 2.5, TERRACE_POS.z + 4.4);
    this.scene.add(this.terraceCoolFillLight);

    this.terraceRimLight = new THREE.PointLight('#f8fafc', 16, 22, 1.25);
    this.terraceRimLight.position.set(TERRACE_POS.x - 0.8, TERRACE_POS.y + 3.8, TERRACE_POS.z - 3.6);
    this.scene.add(this.terraceRimLight);

    // Pooled Dynamic Muzzle Flash Light (always active, zero runtime allocations)
    this.muzzleFlashLight = new THREE.PointLight('#ffcf72', 0, 16, 1.8);
    this.scene.add(this.muzzleFlashLight);

    if (!this.isSoftwareGl) {
      this.terraceSpotLight = new THREE.SpotLight('#ffffff', 16, 20, Math.PI * 0.28, 0.65, 1.2);
      this.terraceSpotLight.position.set(TERRACE_POS.x, TERRACE_POS.y + 7.2, TERRACE_POS.z + 0.6);
      this.terraceSpotLight.target.position.set(TERRACE_POS.x, TERRACE_POS.y + 0.9, TERRACE_POS.z);
      this.scene.add(this.terraceSpotLight, this.terraceSpotLight.target);

      this.explosionFlashLight = new THREE.PointLight('#ff7b29', 0, 38, 1.5);
      this.scene.add(this.explosionFlashLight);

      this.interiorLampLight = new THREE.PointLight('#ffdfad', 0, 24, 1.4);
      this.scene.add(this.interiorLampLight);

      // Single pooled vehicle headlight SpotLight (dynamically follows driven vehicle)
      this.vehicleHeadlightSpot = new THREE.SpotLight('#e8f3ff', 0, 46, Math.PI * 0.24, 0.56, 1.4);
      this.scene.add(this.vehicleHeadlightSpot, this.vehicleHeadlightSpot.target);
    }
  }

  /**
   * Generates a lightweight neutral per-map/time-of-day PMREM reflection environment
   * so aircraft aluminum, cars, weapons, and armor reflect clean sky & horizon light with zero neon cast.
   */
  private rebuildMapEnvironment(profile: ResolvedLightingProfile) {
    if (!this.pmremGenerator) return;
    try {
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(profile.skyMid);

      const domeGeo = new THREE.SphereGeometry(24, 12, 8);
      const domeMat = new THREE.MeshBasicMaterial({ color: profile.skyTop, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(domeGeo, domeMat));

      const keyCardGeo = new THREE.PlaneGeometry(18, 9);
      const keyCardMat = new THREE.MeshBasicMaterial({ color: profile.sunColor, side: THREE.DoubleSide });
      const keyCard = new THREE.Mesh(keyCardGeo, keyCardMat);
      keyCard.position.set(10, 11, 8);
      keyCard.lookAt(0, 0, 0);
      envScene.add(keyCard);

      const fillCardGeo = new THREE.PlaneGeometry(16, 8);
      const fillCardMat = new THREE.MeshBasicMaterial({ color: profile.fillColor, side: THREE.DoubleSide });
      const fillCard = new THREE.Mesh(fillCardGeo, fillCardMat);
      fillCard.position.set(-11, 7, -9);
      fillCard.lookAt(0, 0, 0);
      envScene.add(fillCard);

      const groundCardGeo = new THREE.PlaneGeometry(24, 24);
      const groundCardMat = new THREE.MeshBasicMaterial({ color: profile.hemiGround, side: THREE.DoubleSide });
      const groundCard = new THREE.Mesh(groundCardGeo, groundCardMat);
      groundCard.rotation.x = -Math.PI / 2;
      groundCard.position.y = -8;
      envScene.add(groundCard);

      const nextRT = this.pmremGenerator.fromScene(envScene, 0.04);
      this.envRT?.dispose();
      this.envRT = nextRT;
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = profile.envIntensity;

      domeGeo.dispose();
      domeMat.dispose();
      keyCardGeo.dispose();
      keyCardMat.dispose();
      fillCardGeo.dispose();
      fillCardMat.dispose();
      groundCardGeo.dispose();
      groundCardMat.dispose();
    } catch {
      // Keep existing RoomEnvironment fallback if PMREM generation fails on constrained driver
    }
  }

  /**
   * Keeps the directional shadow frustum tightly centered on the player and snapped
   * to shadow-texel increments so shadows stay crisp with ZERO shimmer or edge cutoff.
   */
  private updatePlayerShadowFrustum(focusX: number, focusZ: number, timeSec: number) {
    const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
    const todShift = Math.sin(timeSec * 0.015) * 0.05;
    const elev = Math.max(0.26, Math.min(1.18, profile.sunElevation + todShift));
    const azim = profile.sunAzimuth + timeSec * 0.002;

    const dirX = Math.cos(elev) * Math.sin(azim);
    const dirY = Math.sin(elev);
    const dirZ = -Math.cos(elev) * Math.cos(azim);

    if (this.skyShaderMat) {
      this.skyShaderMat.uniforms.uSunDir.value.set(dirX, dirY, dirZ).normalize();
      this.skyShaderMat.uniforms.uTime.value = timeSec;
      this.skyShaderMat.uniforms.uTimeOfDayShift.value = 0.5 + 0.5 * Math.sin(timeSec * 0.015);
    }

    const texelSize = (this.shadowFrustumHalf * 2) / Math.max(256, this.shadowMapRes);
    const snapX = Math.round(focusX / texelSize) * texelSize;
    const snapZ = Math.round(focusZ / texelSize) * texelSize;

    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.position.set(snapX + dirX * 95, Math.max(28, dirY * 95), snapZ + dirZ * 95);
    this.sunLight.target.updateMatrixWorld();

    // Keep opposing fill directional light aimed from opposite azimuth for even lighting everywhere
    this.fillLight.position.set(snapX - dirX * 70, 56, snapZ - dirZ * 70);
  }

  /**
   * Smoothly damps outdoor vs. warm interior lighting when entering or leaving buildings.
   */
  private stepInteriorLighting(px: number, py: number, pz: number, dt: number) {
    const theme = MAP_THEMES[this.currentMapThemeId] || MAP_THEMES.tokyo;
    const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
    let activeBuilding: EnterableBuilding | null = null;
    for (const b of this.buildingsList) {
      if (
        px >= b.x - b.width * 0.48 &&
        px <= b.x + b.width * 0.48 &&
        pz >= b.z - b.depth * 0.48 &&
        pz <= b.z + b.depth * 0.48 &&
        py >= b.floorY - 0.5 &&
        py < b.floorY + b.height - 0.25
      ) {
        activeBuilding = b;
        break;
      }
    }

    const targetBlend = activeBuilding ? 1 : 0;
    const damp = 1 - Math.exp(-Math.min(0.1, dt) * 5.2);
    this.interiorBlend += (targetBlend - this.interiorBlend) * damp;

    // Keep interiors comfortably lit and readable in both Day & Night modes
    this.sunLight.intensity = profile.sunIntensity * (1 - this.interiorBlend * 0.45);
    this.fillLight.intensity = profile.fillIntensity * (1 - this.interiorBlend * 0.15);
    this.hemiLight.intensity = profile.hemiIntensity * (1 - this.interiorBlend * 0.18);
    this.ambientLight.intensity = profile.ambientIntensity + this.interiorBlend * 0.16;
    this.renderer.toneMappingExposure = profile.exposure * (1 - this.interiorBlend * 0.04);

    if (activeBuilding && this.interiorLampLight) {
      this.interiorLampLight.color.set(theme.interiorLampHex);
      const floorLevel = py > activeBuilding.floorY + activeBuilding.floorHeight - 0.5 ? 1 : 0;
      const lampY = activeBuilding.floorY + floorLevel * activeBuilding.floorHeight + activeBuilding.floorHeight - 0.55;
      this.interiorLampLight.position.set(activeBuilding.x, lampY, activeBuilding.z);
    }
    if (this.interiorLampLight) {
      this.interiorLampLight.intensity = this.interiorBlend * 16;
    }
  }

  /**
   * Toggles clean, evenly balanced neutral studio fill lights for the Lobby & Full-Screen Universe Turntables.
   */
  private setShowcaseStudioMode(enabled: boolean, _timeSec: number) {
    const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
    const isNight = this.timeOfDay === 'night';
    this.terraceFillLight.intensity = enabled ? (isNight ? 36 : 28) : 0;
    this.terraceFillLight.color.set('#fff6e8');
    if (this.terraceCoolFillLight) {
      this.terraceCoolFillLight.intensity = enabled ? (isNight ? 24 : 18) : 0;
      this.terraceCoolFillLight.color.set('#dbeeff');
    }
    if (this.terraceRimLight) {
      this.terraceRimLight.intensity = enabled ? (isNight ? 26 : 22) : 0;
      this.terraceRimLight.color.set('#f8fafc');
    }
    if (this.terraceSpotLight) this.terraceSpotLight.intensity = enabled ? (isNight ? 22 : 16) : 0;
    if (this.vehicleHeadlightSpot && enabled) this.vehicleHeadlightSpot.intensity = 0;
    if (enabled) {
      this.interiorBlend = 0;
      if (this.interiorLampLight) this.interiorLampLight.intensity = 0;
      this.sunLight.intensity = profile.sunIntensity * 1.08;
      this.fillLight.intensity = profile.fillIntensity * 1.12;
      this.hemiLight.intensity = profile.hemiIntensity * 1.08;
      this.ambientLight.intensity = Math.max(0.42, profile.ambientIntensity);
      this.renderer.toneMappingExposure = Math.max(1.08, profile.exposure);
    }
  }

  /**
   * Builds the elevated Open-Stage Lookout Terrace overlooking Central Plaza and the live biome horizon.
   */
  private buildOpenStageTerrace() {
    this.terraceGroup.position.copy(TERRACE_POS);

    const deckMat = new THREE.MeshPhysicalMaterial({
      color: '#343d4b',
      roughness: 0.34,
      metalness: 0.36,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#c99b3b',
      roughness: 0.32,
      metalness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#29303b', roughness: 0.66, metalness: 0.42 });

    // Clean hexagonal tactical helipad / lookout stone deck
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 0.7, 12), deckMat);
    deck.position.y = -0.35;
    deck.receiveShadow = true;
    this.terraceGroup.add(deck);

    // Subtle grounded contact-shadow disc beneath hero (no additive aura ring!)
    const contactMat = new THREE.MeshBasicMaterial({
      color: '#0b1018',
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const contactDisc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32), contactMat);
    contactDisc.rotation.x = -Math.PI / 2;
    contactDisc.position.y = 0.012;
    this.terraceGroup.add(contactDisc);

    // Brushed metallic emblem rings inlaid on the deck (non-glowing real metal)
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.92, 40), rimMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.terraceGroup.add(ring);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(6.75, 6.94, 40), rimMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.02;
    this.terraceGroup.add(outerRing);

    // Supporting concrete cliff foundation extending cleanly into terrain
    const foundation = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 11.5, 9.5, 10), pillarMat);
    foundation.position.y = -5.4;
    this.terraceGroup.add(foundation);

    // Low corner tactical bollards framing the vista without blocking the panorama
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.45), pillarMat);
      bollard.position.set(Math.cos(a) * 6.5, 0.32, Math.sin(a) * 6.5);
      this.terraceGroup.add(bollard);
    }
  }

  /**
   * Photorealistic Multi-Part Heavy Tactical Military Transport Aircraft (C-130J / C-17 Hybrid).
   * Oriented strictly with NOSE toward +Z, TAIL toward -Z, WINGS along ±X so it matches sim.plane.yaw!
   */
  private buildC130Transport(): THREE.Group {
    const g = new THREE.Group();
    this.planePropellers = [];

    const liveryTex = createAircraftLiveryTexture();
    const hullMat = new THREE.MeshStandardMaterial({
      color: '#bac6d4',
      map: liveryTex,
      roughness: 0.42,
      metalness: 0.34,
    });
    const darkHullMat = new THREE.MeshStandardMaterial({
      color: '#525e6e',
      roughness: 0.48,
      metalness: 0.42,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#a8b5c4',
      roughness: 0.40,
      metalness: 0.38,
    });
    const metalEngineMat = new THREE.MeshStandardMaterial({
      color: '#637182',
      roughness: 0.30,
      metalness: 0.72,
    });
    const exhaustMat = new THREE.MeshStandardMaterial({
      color: '#232830',
      roughness: 0.42,
      metalness: 0.88,
    });
    const radomeMat = new THREE.MeshStandardMaterial({
      color: '#2c333d',
      roughness: 0.38,
      metalness: 0.25,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#111d2c',
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
    });
    const propBladeMat = new THREE.MeshStandardMaterial({
      color: '#1c2128',
      roughness: 0.34,
      metalness: 0.55,
    });
    const propTipMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.4,
      metalness: 0.2,
    });
    const cargoBayMat = new THREE.MeshStandardMaterial({
      color: '#2b323b',
      roughness: 0.72,
      metalness: 0.35,
      side: THREE.DoubleSide,
    });

    // 1. SCULPTED AERODYNAMIC FUSELAGE (LatheGeometry rotated so +Y maps to +Z nose)
    // Lathe profile: x = radius, y = longitudinal z (-11.5 tail tip to +11.2 nose tip)
    const fuselagePts: THREE.Vector2[] = [
      new THREE.Vector2(0.02, -11.4),
      new THREE.Vector2(0.55, -10.8),
      new THREE.Vector2(1.05, -9.2),
      new THREE.Vector2(1.58, -6.8),
      new THREE.Vector2(1.98, -4.4),
      new THREE.Vector2(2.12, -1.5),
      new THREE.Vector2(2.15, 2.8),
      new THREE.Vector2(2.04, 5.4),
      new THREE.Vector2(1.72, 7.6),
      new THREE.Vector2(1.22, 9.4),
      new THREE.Vector2(0.72, 10.55),
      new THREE.Vector2(0.32, 11.1),
      new THREE.Vector2(0.02, 11.35),
    ];
    const fuselageGeo = new THREE.LatheGeometry(fuselagePts, 24);
    fuselageGeo.rotateX(Math.PI / 2);
    const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
    fuselage.scale.set(0.96, 1.04, 1.0);
    g.add(fuselage);

    // Matte black weather-radar nose cone (radome)
    const radomeGeo = new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    radomeGeo.rotateX(Math.PI / 2);
    const radome = new THREE.Mesh(radomeGeo, radomeMat);
    radome.scale.set(0.96, 1.0, 1.48);
    radome.position.set(0, -0.05, 10.42);
    g.add(radome);

    // Upper dorsal avionics & wing-box fairing spine along top of fuselage
    const wingBox = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.05, 6.8), hullMat);
    wingBox.position.set(0, 1.88, 1.2);
    g.add(wingBox);

    const dorsalSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 9.4, 10), darkHullMat);
    dorsalSpine.rotation.x = Math.PI / 2;
    dorsalSpine.position.set(0, 2.18, -3.5);
    g.add(dorsalSpine);

    // 2. RECESSED ARMORED COCKPIT WINDSCREEN + WINDOW MULLIONS
    const cockpitCanopy = new THREE.Mesh(new THREE.SphereGeometry(1.48, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
    cockpitCanopy.rotation.x = Math.PI * 0.44;
    cockpitCanopy.scale.set(0.98, 0.82, 0.78);
    cockpitCanopy.position.set(0, 0.92, 7.85);
    g.add(cockpitCanopy);

    // Cockpit structural metallic windshield mullions / dividers
    for (const mx of [-0.62, 0, 0.62]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.18), darkHullMat);
      mullion.position.set(mx, 1.12, 8.78 - Math.abs(mx) * 0.25);
      mullion.rotation.x = -0.58;
      mullion.rotation.y = mx * 0.45;
      g.add(mullion);
    }

    // Side cockpit eyebrow windows & fuselage troop portholes
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const porthole = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), glassMat);
        porthole.position.set(side * 2.04, 0.55, 4.8 - i * 1.45);
        porthole.rotation.y = side * (Math.PI / 2);
        g.add(porthole);
      }
    }

    // 3. LOWER LANDING-GEAR FUSELAGE SPONSONS (distinctive C-130 / C-17 cheek pods)
    for (const side of [-1, 1]) {
      const sponson = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 5.4, 8, 14), darkHullMat);
      sponson.rotation.x = Math.PI / 2;
      sponson.scale.set(0.75, 1.0, 0.82);
      sponson.position.set(side * 2.08, -1.05, 0.4);
      g.add(sponson);

      // Subtle paratroop jump door frame on aft flank
      const jumpDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 1.05), darkHullMat);
      jumpDoor.position.set(side * 1.98, -0.1, -4.6);
      g.add(jumpDoor);
    }

    // 4. OPEN REAR CARGO RAMP + TACTICAL CARGO HOLD BAY (visible from drop chase camera!)
    const cargoBay = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 3.6), cargoBayMat);
    cargoBay.position.set(0, -0.58, -7.2);
    g.add(cargoBay);

    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 3.2), darkHullMat);
    ramp.position.set(0, -1.65, -8.8);
    ramp.rotation.x = 0.24;
    g.add(ramp);

    // Subtle interior amber jump-ready strip inside cargo hold
    const holdStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.08, 0.25),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
    );
    holdStrip.position.set(0, 0.12, -8.2);
    g.add(holdStrip);

    // 5. HIGH-MOUNTED SWEPT AIRFOIL WINGS + UPTURNED WINGLETS + FLAP-TRACK FAIRINGS
    const wingShape = new THREE.Shape();
    // 2D planform for starboard (+X) wing: x = span (0..15.2), y = chord Z (+2.6 leading edge to -1.9 trailing)
    wingShape.moveTo(0, 2.8);
    wingShape.lineTo(15.2, -0.35);
    wingShape.lineTo(15.2, -1.75);
    wingShape.lineTo(6.2, -1.85);
    wingShape.lineTo(0, -1.75);
    wingShape.closePath();

    const wingExtrudeGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    // Rotate so planform lies in XZ with +Y thickness
    wingExtrudeGeo.rotateX(Math.PI / 2);

    for (const side of [1, -1]) {
      const wingHolder = new THREE.Group();
      wingHolder.position.set(0, 1.78, 1.35);
      // Slight realistic anhedral/dihedral contour
      wingHolder.rotation.z = side * -0.025;

      const wingMesh = new THREE.Mesh(wingExtrudeGeo, wingMat);
      wingMesh.scale.set(side, 1, 1);
      wingHolder.add(wingMesh);

      // Swept aerodynamic upturned winglet at wingtip
      const wingletShape = new THREE.Shape();
      wingletShape.moveTo(0, 0);
      wingletShape.lineTo(1.4, 0);
      wingletShape.lineTo(2.05, 1.85);
      wingletShape.lineTo(1.25, 1.85);
      wingletShape.closePath();
      const wingletGeo = new THREE.ExtrudeGeometry(wingletShape, { depth: 0.1, bevelEnabled: false });
      wingletGeo.rotateY(Math.PI / 2);
      const winglet = new THREE.Mesh(wingletGeo, darkHullMat);
      winglet.position.set(side * 15.1, -0.1, -0.35);
      winglet.rotation.z = side * -0.18;
      wingHolder.add(winglet);

      // Wingtip navigation light (port = red, starboard = green)
      const navLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshBasicMaterial({ color: side === -1 ? '#ef4444' : '#22c55e' }),
      );
      navLight.position.set(side * 15.25, 0.02, -0.35);
      wingHolder.add(navLight);

      // Underwing flap-track canoe fairings (3 per wing)
      for (const fx of [4.2, 8.2, 11.8]) {
        const canoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 1.55, 6, 8), darkHullMat);
        canoe.rotation.x = Math.PI / 2;
        canoe.position.set(side * fx, -0.42, -1.65 - fx * 0.04);
        wingHolder.add(canoe);
      }

      // 6. TWIN UNDERWING TURBOPROP ENGINE NACELLES PER WING (4 ENGINES TOTAL!) + ANIMATED 6-BLADE PROPELLERS
      for (const ex of [5.0, 9.6]) {
        const engZ = 1.65 - ex * 0.14;
        const engGroup = new THREE.Group();
        engGroup.position.set(side * ex, -0.68, engZ);

        // Swept engine mounting pylon
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 2.2), darkHullMat);
        pylon.position.set(0, 0.42, -0.35);
        engGroup.add(pylon);

        // Sculpted nacelle cowling
        const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 3.6, 16), metalEngineMat);
        nacelle.rotation.x = Math.PI / 2;
        engGroup.add(nacelle);

        // Intake lip scoop underneath cowling
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 1.45), darkHullMat);
        scoop.position.set(0, -0.52, 0.72);
        engGroup.add(scoop);

        // Exhaust jet pipe at rear of nacelle
        const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.95, 12), exhaustMat);
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(0, 0.05, -2.05);
        engGroup.add(exhaust);

        // Animated 6-blade scimitar propeller hub + spinner cone
        const propHub = new THREE.Group();
        propHub.position.set(0, 0, 1.98);

        const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.82, 14), darkHullMat);
        spinner.rotation.x = Math.PI / 2;
        spinner.position.z = 0.25;
        propHub.add(spinner);

        for (let b = 0; b < 6; b++) {
          const angle = (b / 6) * Math.PI * 2;
          const bladePivot = new THREE.Group();
          bladePivot.rotation.z = angle;

          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.75, 0.04), propBladeMat);
          blade.position.y = 0.98;
          blade.rotation.y = 0.28;
          bladePivot.add(blade);

          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.24, 0.045), propTipMat);
          tip.position.y = 1.78;
          tip.rotation.y = 0.28;
          bladePivot.add(tip);

          propHub.add(bladePivot);
        }

        // Subtle translucent spinning prop blur disc
        const blurDisc = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 1.85, 24),
          new THREE.MeshBasicMaterial({
            color: '#cbd5e1',
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        propHub.add(blurDisc);

        engGroup.add(propHub);
        this.planePropellers.push(propHub);
        wingHolder.add(engGroup);
      }

      g.add(wingHolder);
    }

    // 7. SWEPT T-TAIL VERTICAL STABILIZER + HIGH HORIZONTAL TAILPLANE
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(5.6, 0);
    finShape.lineTo(3.8, 5.6);
    finShape.lineTo(1.3, 5.6);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    finGeo.rotateY(Math.PI / 2);
    const verticalFin = new THREE.Mesh(finGeo, hullMat);
    verticalFin.position.set(-0.17, 1.15, -6.2);
    g.add(verticalFin);

    // Dark accent stripe near top of vertical tail fin
    const finStripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 2.7), darkHullMat);
    finStripe.position.set(0, 5.85, -8.8);
    g.add(finStripe);

    // Swept horizontal T-tail elevators
    const hTailShape = new THREE.Shape();
    hTailShape.moveTo(0, 1.25);
    hTailShape.lineTo(5.4, -0.55);
    hTailShape.lineTo(5.4, -1.55);
    hTailShape.lineTo(0, -1.15);
    hTailShape.closePath();
    const hTailGeo = new THREE.ExtrudeGeometry(hTailShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    hTailGeo.rotateX(Math.PI / 2);
    for (const side of [1, -1]) {
      const hStab = new THREE.Mesh(hTailGeo, wingMat);
      hStab.scale.set(side, 1, 1);
      hStab.position.set(0, 6.55, -8.85);
      g.add(hStab);
    }

    // White tail strobe light
    const tailStrobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#f8fafc' }),
    );
    tailStrobe.position.set(0, 6.62, -10.35);
    g.add(tailStrobe);

    g.visible = false;
    return g;
  }

  private buildExtractionBeacon(): THREE.Group {
    const g = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#f5b841',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 70, 16, 1, true), beamMat);
    beam.position.y = 35;
    g.add(beam);
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.6, 28),
      new THREE.MeshBasicMaterial({ color: '#f5b841', side: THREE.DoubleSide }),
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.12;
    g.add(pad);
    g.visible = false;
    return g;
  }

  /**
   * Builds a clean, sharp 360° Holographic Inspection Turntable for Armory Weapons & Cybernetic Implants
   * (crisp titanium plinth + refined thin rotating rings, zero washed-out aura cones).
   */
  private buildHoloInspectionPedestal() {
    this.holoPedestalGroup.visible = false;
    this.holoPedestalRings = [];

    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#242c38',
      roughness: 0.28,
      metalness: 0.84,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#344152',
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.76,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      roughness: 0.28,
      metalness: 0.85,
    });

    // Beveled octagonal titanium base plinth
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.36, 0.24, 8), plinthMat);
    basePlinth.position.y = 0.12;
    this.holoPedestalGroup.add(basePlinth);

    const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.12, 0.14, 16), plinthMat);
    upperDeck.position.y = 0.30;
    this.holoPedestalGroup.add(upperDeck);

    // Refined metallic lens ring
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.05, 24), trimMat);
    emitter.position.y = 0.38;
    this.holoPedestalGroup.add(emitter);

    // Subtle crisp rotating turntable indicator rings
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.012, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55 }),
    );
    ringA.rotation.x = Math.PI / 2;
    ringA.position.y = 0.415;
    this.holoPedestalGroup.add(ringA);
    this.holoPedestalRings.push(ringA);

    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.01, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#e2b14a', transparent: true, opacity: 0.56 }),
    );
    ringB.rotation.x = Math.PI / 2;
    ringB.position.y = 0.425;
    this.holoPedestalGroup.add(ringB);
    this.holoPedestalRings.push(ringB);

    const ringC = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.01, 8, 48), goldMat);
    ringC.rotation.x = Math.PI / 2;
    ringC.position.y = 0.26;
    this.holoPedestalGroup.add(ringC);
    this.holoPedestalRings.push(ringC);

    // Subtle neutral turntable accent light (no blinding cyan aura!)
    this.holoRimLight = new THREE.PointLight('#e0f2fe', 6, 8, 1.5);
    this.holoRimLight.position.set(0, 1.15, 0);
    this.holoPedestalGroup.add(this.holoRimLight);
  }

  private buildImplant3DModel(implantId: ImplantId): THREE.Group {
    const spec = IMPLANTS[implantId] || IMPLANTS.neural_reflex;
    const g = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({
      color: '#2d3748',
      roughness: 0.22,
      metalness: 0.92,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: spec.glowHex,
      emissive: new THREE.Color(spec.glowHex),
      emissiveIntensity: 2.2,
      roughness: 0.18,
      metalness: 0.4,
    });

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), accentMat);
    g.add(core);

    const chassis = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 8), metalMat);
    g.add(chassis);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 10, 32), metalMat);
    ring1.rotation.x = Math.PI * 0.35;
    g.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.012, 8, 32), accentMat);
    ring2.rotation.y = Math.PI * 0.4;
    g.add(ring2);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.04), metalMat);
      fin.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      fin.rotation.y = -a;
      g.add(fin);
    }
    return g;
  }

  public setVisualSettings(opts: {
    bloodIntensity?: number;
    fovBase?: number;
    graphicsQuality?: GraphicsQualityTier;
    cameraMode?: 'tpp' | 'fpp';
    timeOfDay?: TimeOfDayMode;
  }) {
    if (typeof opts.bloodIntensity === 'number') this.bloodIntensity = opts.bloodIntensity;
    if (typeof opts.fovBase === 'number') this.fovBase = opts.fovBase;
    if (opts.graphicsQuality) this.setGraphicsQuality(opts.graphicsQuality);
    if (opts.cameraMode) this.cameraMode = opts.cameraMode;
    if (opts.timeOfDay && opts.timeOfDay !== this.timeOfDay) {
      this.setTimeOfDay(opts.timeOfDay);
    }
  }

  public setTimeOfDay(mode: TimeOfDayMode) {
    if (this.timeOfDay === mode && this.skyMesh) return;
    this.timeOfDay = mode;
    this.applyLightingAndSky();
  }

  public setGraphicsQuality(tier: GraphicsQualityTier) {
    this.qualityTier = tier;
    if (this.isSoftwareGl) {
      this.postProcessingEnabled = false;
      this.renderer.shadowMap.enabled = false;
      this.renderer.setPixelRatio(0.55);
      return;
    }

    const isMobile = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600;
    const effective = tier === 'auto' ? (isMobile ? 'medium' : 'high') : tier;
    const dpr = window.devicePixelRatio || 1;
    const theme = MAP_THEMES[this.currentMapThemeId] || MAP_THEMES.tokyo;

    if (effective === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      this.postProcessingEnabled = false;
      this.camera.far = 480;
    } else if (effective === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.35));
      this.renderer.shadowMap.enabled = true;
      this.shadowMapRes = 1024;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.postProcessingEnabled = false;
      this.camera.far = 650;
    } else if (effective === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.shadowMapRes = 2048;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.postProcessingEnabled = Boolean(this.composer);
      this.camera.far = 820;
      if (this.bloomPass) {
        this.bloomPass.strength = theme.bloomStrength ?? 0.36;
        this.bloomPass.threshold = theme.bloomThreshold ?? 0.85;
      }
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.shadowMapRes = 2048;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.postProcessingEnabled = Boolean(this.composer);
      this.camera.far = 880;
      if (this.bloomPass) {
        this.bloomPass.strength = (theme.bloomStrength ?? 0.38) * 1.15;
        this.bloomPass.threshold = Math.max(0.74, (theme.bloomThreshold ?? 0.84) - 0.04);
      }
    }
    this.resize();
  }

  /**
   * Exposes live WebGL render stats for the optional Debug Overlay in Settings.
   */
  public getRenderStats() {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      qualityTier: this.qualityTier,
      isSoftwareGl: this.isSoftwareGl,
    };
  }

  /**
   * Software-WebGL-safe frame pacing using WebGL2 fenceSync so SwiftShader never starves the UI/event loop.
   */
  public afterDraw(cb: () => void) {
    if (!this.isSoftwareGl) {
      requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      setTimeout(cb, 16);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      setTimeout(cb, 16);
      return;
    }
    gl.flush();
    const poll = () => {
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) {
        setTimeout(poll, 8);
      } else {
        gl.deleteSync(sync);
        cb();
      }
    };
    setTimeout(poll, 8);
  }

  public setOnFirstFrame(cb: (() => void) | null) {
    this.onFirstFrameCallback = cb;
    if (this.firstFrameFired && cb) {
      cb();
    }
  }

  private renderCurrentFrame(timeSec: number) {
    if (!this.isSoftwareGl && this.postProcessingEnabled && this.composer) {
      if (this.filmPass) {
        this.filmPass.uniforms.uTime.value = timeSec;
      }
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.renderedFrameCount += 1;
    if (!this.firstFrameFired && this.renderedFrameCount >= 2) {
      this.firstFrameFired = true;
      this.onFirstFrameCallback?.();
    }
  }

  private spawnSwapPulseRing(x: number, y: number, z: number, colorHex: string, maxScale: number) {
    const geo = new THREE.RingGeometry(0.32, 0.42, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y + 0.04, z);
    this.showcaseSubject.add(mesh);
    this.swapPulseRings.push({ mesh, age: 0, maxAge: 0.52, maxScale });
  }

  /**
   * Raycasts against showcase objects (Character, Pet, Vehicle, Weapon, Backpack, Implant)
   * so dragging rotates ONLY the object the player grabbed on its own local Y axis.
   */
  public pickShowcaseObject(clientX: number, clientY: number): ShowcaseObjectTarget | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pickNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pickNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pickNdc, this.camera);

    const candidates: Array<{ target: ShowcaseObjectTarget; obj: THREE.Object3D }> = [];
    if (this.showcasePet) candidates.push({ target: 'pet', obj: this.showcasePet.root });
    if (this.showcaseOperator) candidates.push({ target: 'operator', obj: this.showcaseOperator.root });
    if (this.showcaseVehicle) candidates.push({ target: 'vehicle', obj: this.showcaseVehicle.root });
    if (this.showcaseWeapon) candidates.push({ target: 'weapon', obj: this.showcaseWeapon.root });
    if (this.showcaseBackpack) candidates.push({ target: 'backpack', obj: this.showcaseBackpack.root });
    if (this.showcaseImplantGroup) candidates.push({ target: 'implant', obj: this.showcaseImplantGroup });

    let bestDist = Infinity;
    let bestTarget: ShowcaseObjectTarget | null = null;
    for (const c of candidates) {
      const hits = this.raycaster.intersectObject(c.obj, true);
      if (hits.length > 0 && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        bestTarget = c.target;
      }
    }
    return bestTarget;
  }

  private applyLightingAndSky() {
    const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
    this.currentRainIntensity = profile.rainIntensity;

    // Rebuild clean Day / Night sky dome
    if (this.skyTex) {
      this.skyTex.dispose();
      this.skyTex = null;
    }
    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh.geometry.dispose();
      (this.skyMesh.material as THREE.Material).dispose();
      this.skyMesh = null;
      this.skyShaderMat = null;
    }
    if (this.isSoftwareGl) {
      this.skyTex = createSoftwareSkyTexture(profile);
      const swSkyMat = new THREE.MeshBasicMaterial({
        map: this.skyTex,
        color: this.skyTex ? '#ffffff' : profile.skyMid,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      });
      this.skyShaderMat = null;
      this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(620, 20, 12), swSkyMat);
    } else {
      this.skyShaderMat = createDynamicSkyMaterial(profile);
      this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(620, 28, 18), this.skyShaderMat);
    }
    this.scene.add(this.skyMesh);

    // Rebuild neutral PMREM environment reflections & evenly distributed Day/Night lighting rig
    this.rebuildMapEnvironment(profile);
    this.renderer.toneMappingExposure = profile.exposure;

    if (this.bloomPass) {
      this.bloomPass.strength = profile.bloomStrength;
      this.bloomPass.threshold = profile.bloomThreshold;
    }
    if (this.filmPass) {
      this.filmPass.uniforms.uGradeTint.value.set(1.0, 1.0, 1.0);
      this.filmPass.uniforms.uVignette.value = this.timeOfDay === 'day' ? 0.10 : 0.16;
      this.filmPass.uniforms.uGrainIntensity.value = 0.008;
    }

    this.scene.fog = new THREE.FogExp2(profile.fogColor, profile.fogDensity);
    this.sunLight.color.set(profile.sunColor);
    this.sunLight.intensity = profile.sunIntensity;
    this.fillLight.color.set(profile.fillColor);
    this.fillLight.intensity = profile.fillIntensity;
    this.hemiLight.color.set(profile.hemiSky);
    this.hemiLight.groundColor.set(profile.hemiGround);
    this.hemiLight.intensity = profile.hemiIntensity;
    this.ambientLight.color.set(profile.ambientColor);
    this.ambientLight.intensity = profile.ambientIntensity;
    this.rimLight.color.set(profile.rimColor);
    this.rimLight.intensity = profile.rimIntensity;
    this.updatePlayerShadowFrustum(TERRACE_POS.x, TERRACE_POS.z, 0);
  }

  public setMapTheme(mapThemeId: MapThemeId) {
    if (this.currentMapThemeId === mapThemeId && this.biomeGroup.children.length > 0) {
      return;
    }
    this.currentMapThemeId = mapThemeId;
    this.applyLightingAndSky();
    this.rebuildBiomeWorld(mapThemeId);
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
  }

  /**
   * Rebuilds the entire 640m x 640m photorealistic open world:
   * - Terrain + wet/dry asphalt expressways
   * - 6 multi-story enterable buildings with hinged doors & staircases
   * - Procedural multi-limb branching trees (ZERO low-poly cone trees!)
   * - 1:1 multi-tier climbable boulders (`WorldRockCollider[]`)
   * - Dramatic biome-specific landmarks visible right from the AAA Open-Stage Lobby!
   */
  private rebuildBiomeWorld(mapThemeId: MapThemeId) {
    this.clearGroup(this.biomeGroup);
    this.clearGroup(this.bulletHoleGroup);
    this.worldBulletHoles = [];
    this.holoOrbitRings = [];
    this.skyTrafficMeshes = [];
    this.smokePlumes = [];
    this.flickeringLights = [];
    this.floatingOrbs = [];
    this.doorPivots.clear();

    const theme = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;
    const buildings = createEnterableBuildings(mapThemeId);
    const { obstacles, doors } = buildWorldArchitecture(buildings);
    const trees = createWorldTrees(mapThemeId);
    const rocks = createWorldRocks(mapThemeId);

    this.buildingsList = buildings;
    this.obstaclesList = obstacles;
    this.rocksList = rocks;

    // 1. Sculpted 640m Terrain Mesh
    const segs = this.isSoftwareGl ? 44 : 112;
    const terrainGeo = new THREE.PlaneGeometry(660, 660, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeightAt(x, z));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshPhysicalMaterial({
      color: theme.terrainTint,
      map: this.groundTex,
      roughness: Math.max(0.24, 0.90 - theme.wetness * 0.60),
      metalness: theme.wetness * 0.16,
      clearcoat: theme.wetness * 0.52,
      clearcoatRoughness: 0.18,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.biomeGroup.add(terrain);

    // 2. Wet Reflective Cross-City Highways + Curbs + Crosswalks + Lane Markings
    const roadMat = new THREE.MeshPhysicalMaterial({
      color: theme.roadHex,
      map: this.roadTex,
      roughness: Math.max(0.12, 0.72 - theme.wetness * 0.54),
      metalness: 0.16 + theme.wetness * 0.10,
      clearcoat: theme.wetness * 0.88,
      clearcoatRoughness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: theme.trimHex,
      map: this.wallTex,
      roughness: 0.84,
      metalness: 0.08,
    });
    const dashMat = new THREE.MeshStandardMaterial({
      color: theme.roadDashHex,
      emissive:
        mapThemeId === 'cyberpunk' || mapThemeId === 'jungle'
          ? new THREE.Color(theme.roadDashHex)
          : new THREE.Color('#000000'),
      emissiveIntensity: mapThemeId === 'cyberpunk' ? 1.35 : mapThemeId === 'jungle' ? 0.75 : 0,
      roughness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 480), roadMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.y = 0.045;
    nsRoad.receiveShadow = true;
    this.biomeGroup.add(nsRoad);

    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(480, 14), roadMat);
    ewRoad.rotation.x = -Math.PI / 2;
    ewRoad.position.y = 0.075;
    ewRoad.receiveShadow = true;
    this.biomeGroup.add(ewRoad);

    // Raised concrete sidewalk curbs framing the central boulevard segments
    const curbSegGeoNS = new THREE.BoxGeometry(0.65, 0.2, 224);
    const curbSegGeoEW = new THREE.BoxGeometry(224, 0.2, 0.65);
    for (const side of [-1, 1]) {
      for (const half of [-1, 1]) {
        const nsCurb = new THREE.Mesh(curbSegGeoNS, curbMat);
        nsCurb.position.set(side * 8.35, 0.11, half * 121);
        nsCurb.receiveShadow = true;
        this.biomeGroup.add(nsCurb);

        const ewCurb = new THREE.Mesh(curbSegGeoEW, curbMat);
        ewCurb.position.set(half * 122, 0.11, side * 7.35);
        ewCurb.receiveShadow = true;
        this.biomeGroup.add(ewCurb);
      }
    }

    // Crisp intersection crosswalk stripes around Central Plaza (0, 0)
    const zebraGeo = new THREE.PlaneGeometry(0.95, 3.2);
    for (let s = -5; s <= 5; s += 2) {
      for (const zSign of [-1, 1]) {
        const zStripe = new THREE.Mesh(zebraGeo, dashMat);
        zStripe.rotation.x = -Math.PI / 2;
        zStripe.position.set(s * 1.15, 0.112, zSign * 9.5);
        this.biomeGroup.add(zStripe);
      }
      for (const xSign of [-1, 1]) {
        const xStripe = new THREE.Mesh(zebraGeo, dashMat);
        xStripe.rotation.x = -Math.PI / 2;
        xStripe.rotation.z = Math.PI / 2;
        xStripe.position.set(xSign * 10.5, 0.112, s * 1.05);
        this.biomeGroup.add(xStripe);
      }
    }

    for (let z = -210; z <= 210; z += 14) {
      if (Math.abs(z) < 12) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 5.5), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.105, z);
      this.biomeGroup.add(dash);
    }

    // 3. Multi-Story Enterable Buildings (Textured PBR Walls, Rooftops, Exterior Staircases, Framed Windows, Doors)
    const wallMatCache = new Map<string, THREE.MeshStandardMaterial>();
    const getWallMat = (hex: string) => {
      let m = wallMatCache.get(hex);
      if (!m) {
        m = new THREE.MeshStandardMaterial({
          color: hex,
          map: this.wallTex,
          roughness: 0.78,
          metalness: 0.12,
        });
        wallMatCache.set(hex, m);
      }
      return m;
    };

    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: theme.accentHex,
      emissive: new THREE.Color(theme.accentHex),
      emissiveIntensity: mapThemeId === 'tokyo' || mapThemeId === 'cyberpunk' ? 1.55 : 0.4,
      roughness: 0.25,
    });

    const windowFrameMat = new THREE.MeshStandardMaterial({
      color: '#1b222c',
      roughness: 0.55,
      metalness: 0.58,
    });

    const windowMat = new THREE.MeshStandardMaterial({
      color: mapThemeId === 'tokyo' || mapThemeId === 'cyberpunk' ? '#ffd89b' : '#32485f',
      emissive: new THREE.Color(
        mapThemeId === 'tokyo' ? '#ffb36b' : mapThemeId === 'cyberpunk' ? '#22e3ff' : '#243547',
      ),
      emissiveIntensity: mapThemeId === 'tokyo' || mapThemeId === 'cyberpunk' ? 0.85 : 0.18,
      roughness: 0.16,
      metalness: 0.72,
    });

    // Building floor slabs, rooftops, stair flights, and accent trim
    for (const b of buildings) {
      const floorSlab = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, 0.22, b.depth),
        getWallMat(b.trimHex),
      );
      floorSlab.position.set(b.x, b.floorY + 0.05, b.z);
      floorSlab.receiveShadow = true;
      this.biomeGroup.add(floorSlab);

      const roofSlab = new THREE.Mesh(
        new THREE.BoxGeometry(b.width + 0.45, 0.34, b.depth + 0.45),
        getWallMat(b.roofHex),
      );
      roofSlab.position.set(b.x, b.floorY + b.height + 0.1, b.z);
      roofSlab.receiveShadow = true;
      roofSlab.castShadow = !this.isSoftwareGl;
      this.biomeGroup.add(roofSlab);

      // Architectural cornice / neon roof strip
      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(b.width + 0.55, 0.16, b.depth + 0.55),
        mapThemeId === 'tokyo' || mapThemeId === 'cyberpunk' ? accentGlowMat : getWallMat(b.trimHex),
      );
      cornice.position.set(b.x, b.floorY + b.height + 0.28, b.z);
      this.biomeGroup.add(cornice);

      // Exterior walkable stair ramps & solid rooftop entry bridges (fixed alignment, side rails & grounded support pillars)
      for (const ramp of b.stairRamps) {
        const w = Math.max(0.45, ramp.maxX - ramp.minX);
        const d = Math.max(0.45, ramp.maxZ - ramp.minZ);
        const rise = ramp.toY - ramp.fromY;
        const isFlatBridge = Math.abs(rise) < 0.15;
        const deckMat = getWallMat(b.trimHex);
        const railMat = windowFrameMat;

        if (isFlatBridge) {
          const cx = (ramp.minX + ramp.maxX) * 0.5;
          const cz = (ramp.minZ + ramp.maxZ) * 0.5;
          const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.28, d + 0.25), deckMat);
          bridgeDeck.position.set(cx, ramp.toY - 0.14, cz);
          bridgeDeck.castShadow = true;
          bridgeDeck.receiveShadow = true;
          this.biomeGroup.add(bridgeDeck);

          // Twin side guardrails along the bridge span
          const alongZ = ramp.ascendAxis === 'z+' || ramp.ascendAxis === 'z-';
          for (const side of [-1, 1]) {
            const rail = new THREE.Mesh(
              new THREE.BoxGeometry(alongZ ? 0.1 : w, 0.92, alongZ ? d : 0.1),
              railMat,
            );
            rail.position.set(
              alongZ ? cx + side * (w * 0.5 - 0.06) : cx,
              ramp.toY + 0.46,
              alongZ ? cz : cz + side * (d * 0.5 - 0.06),
            );
            this.biomeGroup.add(rail);
          }

          // Grounded support columns beneath the rooftop bridge
          const gUnder = groundHeightAt(cx, cz);
          const colH = Math.max(0.6, ramp.toY - gUnder);
          for (const side of [-1, 1]) {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, colH, 0.28), railMat);
            col.position.set(
              alongZ ? cx + side * (w * 0.42) : cx,
              gUnder + colH * 0.5,
              alongZ ? cz : cz + side * (d * 0.42),
            );
            this.biomeGroup.add(col);
          }
        } else {
          const steps = Math.max(4, Math.round(Math.abs(rise) * 3.0));
          for (let s = 0; s < steps; s++) {
            const frac = (s + 0.5) / steps;
            let sx = ramp.minX + w * 0.5;
            let sz = ramp.minZ + d * 0.5;
            let stepW = w;
            let stepD = d;
            if (ramp.ascendAxis === 'x+') {
              sx = ramp.minX + w * frac;
              stepW = w / steps + 0.1;
            } else if (ramp.ascendAxis === 'x-') {
              sx = ramp.maxX - w * frac;
              stepW = w / steps + 0.1;
            } else if (ramp.ascendAxis === 'z+') {
              sz = ramp.minZ + d * frac;
              stepD = d / steps + 0.1;
            } else {
              sz = ramp.maxZ - d * frac;
              stepD = d / steps + 0.1;
            }
            const sy = ramp.fromY + rise * frac;
            const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stepW, 0.26, stepD), deckMat);
            stepMesh.position.set(sx, sy - 0.12, sz);
            stepMesh.receiveShadow = true;
            this.biomeGroup.add(stepMesh);
          }
        }
      }

      // Framed 3D exterior windows on front, back, and side facades
      const winCount = Math.max(2, Math.floor(b.width / 4));
      const frameGeoZ = new THREE.BoxGeometry(1.66, 1.54, 0.12);
      const paneGeoZ = new THREE.PlaneGeometry(1.42, 1.3);
      const frameGeoX = new THREE.BoxGeometry(0.12, 1.54, 1.66);
      const paneGeoX = new THREE.PlaneGeometry(1.42, 1.3);
      for (let f = 0; f < b.floors; f++) {
        const wy = b.floorY + f * b.floorHeight + 1.95;
        for (let wIdx = 0; wIdx < winCount; wIdx++) {
          const wx = b.x - b.width * 0.32 + (wIdx / Math.max(1, winCount - 1)) * (b.width * 0.64);
          // Front (+Z)
          const frameF = new THREE.Mesh(frameGeoZ, windowFrameMat);
          frameF.position.set(wx, wy, b.z + b.depth / 2 + 0.04);
          this.biomeGroup.add(frameF);
          const winF = new THREE.Mesh(paneGeoZ, windowMat);
          winF.position.set(wx, wy, b.z + b.depth / 2 + 0.11);
          this.biomeGroup.add(winF);

          // Back (-Z)
          const frameB = new THREE.Mesh(frameGeoZ, windowFrameMat);
          frameB.position.set(wx, wy, b.z - b.depth / 2 - 0.04);
          this.biomeGroup.add(frameB);
          const winB = new THREE.Mesh(paneGeoZ, windowMat);
          winB.rotation.y = Math.PI;
          winB.position.set(wx, wy, b.z - b.depth / 2 - 0.11);
          this.biomeGroup.add(winB);
        }
        // Side facade windows (+X and -X)
        const sideWinCount = Math.max(1, Math.floor(b.depth / 5));
        for (let sIdx = 0; sIdx < sideWinCount; sIdx++) {
          const wz =
            sideWinCount === 1
              ? b.z
              : b.z - b.depth * 0.28 + (sIdx / Math.max(1, sideWinCount - 1)) * (b.depth * 0.56);
          for (const xSign of [-1, 1]) {
            const frameS = new THREE.Mesh(frameGeoX, windowFrameMat);
            frameS.position.set(b.x + xSign * (b.width / 2 + 0.04), wy, wz);
            this.biomeGroup.add(frameS);
            const winS = new THREE.Mesh(paneGeoX, windowMat);
            winS.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
            winS.position.set(b.x + xSign * (b.width / 2 + 0.11), wy, wz);
            this.biomeGroup.add(winS);
          }
        }
      }

      // Clean interior ceiling lamp bulb (removed glowing AdditiveBlending light-shaft planes)
      const lampCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 8),
        new THREE.MeshStandardMaterial({
          color: theme.interiorLampHex,
          emissive: new THREE.Color(theme.interiorLampHex),
          emissiveIntensity: 0.45,
          roughness: 0.4,
        }),
      );
      lampCore.position.set(b.x, b.floorY + b.floorHeight - 0.38, b.z);
      this.biomeGroup.add(lampCore);
    }

    // 3b. Central Tactical Overpass Bridge (1:1 visual + collision match with CENTRAL_OVERPASS_BRIDGE)
    {
      const ov = CENTRAL_OVERPASS_BRIDGE;
      const centerZ = (ov.minZ + ov.maxZ) * 0.5;
      const bridgeD = ov.maxZ - ov.minZ;
      const spanW = ov.eastRampMinX - ov.westRampMaxX;
      const baseY = Math.max(
        groundHeightAt(ov.westRampMinX, centerZ),
        groundHeightAt(ov.eastRampMaxX, centerZ),
        groundHeightAt(0, centerZ),
      );
      const deckY = baseY + ov.deckHeight;
      const deckThick = 0.36;

      const bridgeDeckMat = new THREE.MeshStandardMaterial({
        color: mapThemeId === 'indian' ? '#8c7258' : mapThemeId === 'cyberpunk' ? '#1e293b' : '#374151',
        map: this.roadTex,
        roughness: 0.62,
        metalness: 0.35,
      });
      const bridgeSteelMat = new THREE.MeshStandardMaterial({
        color: mapThemeId === 'indian' ? '#6b533b' : '#1f2937',
        roughness: 0.45,
        metalness: 0.68,
      });

      // Elevated horizontal main deck
      const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.3, deckThick, bridgeD), bridgeDeckMat);
      mainDeck.position.set(0, deckY - deckThick * 0.5, centerZ);
      mainDeck.castShadow = !this.isSoftwareGl;
      mainDeck.receiveShadow = true;
      this.biomeGroup.add(mainDeck);

      // Side guardrails + emissive/trim strips along main span
      for (const zSign of [-1, 1]) {
        const railZ = centerZ + zSign * (bridgeD * 0.5 - 0.14);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.2, 1.02, 0.2), bridgeSteelMat);
        rail.position.set(0, deckY + 0.51, railZ);
        rail.castShadow = !this.isSoftwareGl;
        this.biomeGroup.add(rail);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(spanW + 0.1, 0.12, 0.24),
          mapThemeId === 'cyberpunk' || mapThemeId === 'tokyo' ? accentGlowMat : bridgeSteelMat,
        );
        trim.position.set(0, deckY + 0.96, railZ);
        this.biomeGroup.add(trim);
      }

      // Grounded twin support piers flanking the highway lanes
      for (const px of [ov.westRampMaxX + 0.85, ov.eastRampMinX - 0.85]) {
        for (const zSign of [-1, 1]) {
          const pz = centerZ + zSign * (bridgeD * 0.5 - 0.42);
          const pierH = Math.max(1.2, deckY - groundHeightAt(px, pz));
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, pierH, 0.75), bridgeSteelMat);
          pier.position.set(px, deckY - pierH * 0.5 - deckThick * 0.5, pz);
          pier.castShadow = !this.isSoftwareGl;
          pier.receiveShadow = true;
          this.biomeGroup.add(pier);
        }
      }

      // Walkable sloped West & East approach ramps (top surface aligned to overpassBridgeSurfaceAt)
      const rampSpecs = [
        { minX: ov.westRampMinX, maxX: ov.westRampMaxX, dir: 1 },
        { minX: ov.eastRampMinX, maxX: ov.eastRampMaxX, dir: -1 },
      ];
      for (const rs of rampSpecs) {
        const run = rs.maxX - rs.minX;
        const rise = ov.deckHeight;
        const slopeLen = Math.hypot(run, rise);
        const slopeAngle = Math.atan2(rise, run) * rs.dir;
        const midX = (rs.minX + rs.maxX) * 0.5;
        const midY = baseY + rise * 0.5;

        const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.15, deckThick, bridgeD), bridgeDeckMat);
        rampMesh.position.set(midX, midY - deckThick * 0.48, centerZ);
        rampMesh.rotation.z = slopeAngle;
        rampMesh.castShadow = !this.isSoftwareGl;
        rampMesh.receiveShadow = true;
        this.biomeGroup.add(rampMesh);

        for (const zSign of [-1, 1]) {
          const railZ = centerZ + zSign * (bridgeD * 0.5 - 0.14);
          const rampRail = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.92, 0.18), bridgeSteelMat);
          rampRail.position.set(midX, midY + 0.46, railZ);
          rampRail.rotation.z = slopeAngle;
          this.biomeGroup.add(rampRail);
        }
      }
    }

    // Solid Obstacles (Walls, Shipping Containers, Towers, Barriers)
    const containerMat = new THREE.MeshStandardMaterial({ color: '#35495e', roughness: 0.58, metalness: 0.45 });
    const barrierMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.85, metalness: 0.1 });
    for (const obs of obstacles) {
      const baseY = obs.baseY !== undefined ? obs.baseY : groundHeightAt(obs.x, obs.z);
      const mat =
        obs.kind === 'container'
          ? containerMat
          : obs.kind === 'barrier'
            ? barrierMat
            : obs.kind === 'tower'
              ? getWallMat(theme.trimHex)
              : getWallMat(theme.buildingPalette[0]);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(obs.halfW * 2, obs.height, obs.halfD * 2),
        mat,
      );
      mesh.position.set(obs.x, baseY + obs.height / 2, obs.z);
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = true;
      this.biomeGroup.add(mesh);
    }

    // Interactive Hinged Doors
    const doorMat = new THREE.MeshStandardMaterial({ color: '#5c412d', roughness: 0.62, metalness: 0.25 });
    for (const d of doors) {
      const pivot = new THREE.Group();
      pivot.position.set(d.hingeX, d.baseY, d.hingeZ);
      pivot.rotation.y = d.currentYaw;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, d.height, d.thickness), doorMat);
      leaf.position.set(d.width / 2, d.height / 2, 0);
      pivot.add(leaf);
      this.biomeGroup.add(pivot);
      this.doorPivots.set(d.id, pivot);
    }

    // 4. PROCEDURAL MULTI-LIMB BRANCHING TREES (ZERO LOW-POLY CONE TREES!)
    const trunkMat = new THREE.MeshStandardMaterial({ color: theme.treeTrunkHex, roughness: 0.92 });
    const leafMatA = new THREE.MeshStandardMaterial({
      color: theme.treeFoliageA,
      roughness: 0.78,
    });
    const leafMatB = new THREE.MeshStandardMaterial({
      color: theme.treeFoliageB,
      roughness: 0.74,
    });
    const vineMat = new THREE.MeshStandardMaterial({ color: '#265c2c', roughness: 0.85 });

    const trunkGeo = new THREE.CylinderGeometry(0.26, 0.50, 4.4, 7);
    const branchGeo = new THREE.CylinderGeometry(0.09, 0.22, 2.7, 6);
    const canopyGeo = new THREE.IcosahedronGeometry(1.55, 1);

    const maxRenderTrees = this.isSoftwareGl ? Math.min(trees.length, 48) : trees.length;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, maxRenderTrees);
    const branchInst = new THREE.InstancedMesh(branchGeo, trunkMat, maxRenderTrees * 4);
    const foliageAInst = new THREE.InstancedMesh(canopyGeo, leafMatA, maxRenderTrees * 3);
    const foliageBInst = new THREE.InstancedMesh(canopyGeo, leafMatB, maxRenderTrees * 2);

    let bIdx = 0;
    let fAIdx = 0;
    let fBIdx = 0;

    for (let i = 0; i < maxRenderTrees; i++) {
      const tr = trees[i];
      const gy = groundHeightAt(tr.x, tr.z);
      const s = tr.scale;

      // Main tapered bark trunk
      this.tmpPos.set(tr.x, gy + 2.1 * s, tr.z);
      this.tmpQuat.setFromEuler(new THREE.Euler(0, tr.angle, 0));
      this.tmpScale.set(s, s, s);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      trunkInst.setMatrixAt(i, this.tmpMatrix);

      // 4 diverging wooden limbs + irregular organic leaf clusters (ZERO cones!)
      for (let b = 0; b < 4; b++) {
        const ang = tr.angle + (b / 4) * Math.PI * 2 + (i % 3) * 0.22;
        const tilt = 0.56 + (b % 2) * 0.16;
        const bx = tr.x + Math.cos(ang) * 0.95 * s;
        const bz = tr.z + Math.sin(ang) * 0.95 * s;
        const by = gy + (3.65 + (b % 2) * 0.55) * s;

        this.tmpPos.set(bx, by, bz);
        this.tmpQuat.setFromEuler(new THREE.Euler(Math.sin(ang) * tilt, ang, -Math.cos(ang) * tilt));
        this.tmpScale.set(s, s, s);
        this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        branchInst.setMatrixAt(bIdx++, this.tmpMatrix);

        // Organic layered canopy cluster anchored at tip of each wooden limb
        const cx = tr.x + Math.cos(ang) * 1.85 * s;
        const cz = tr.z + Math.sin(ang) * 1.85 * s;
        const cy = gy + (5.25 + (b % 2) * 0.85) * s;
        this.tmpPos.set(cx, cy, cz);
        this.tmpQuat.setFromEuler(new THREE.Euler(b * 0.6, ang, i * 0.3));
        this.tmpScale.set(s * (1.15 + (b % 2) * 0.25), s * 0.82, s * (1.05 + ((b + 1) % 2) * 0.2));
        this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);

        if (b < 2) {
          foliageAInst.setMatrixAt(fAIdx, this.tmpMatrix);
          const shade = 0.88 + ((i * 13 + b * 7) % 25) * 0.01;
          this.tmpColor.setRGB(shade, Math.min(1.12, shade + 0.05), shade * 0.94);
          foliageAInst.setColorAt(fAIdx, this.tmpColor);
          fAIdx++;
        } else {
          foliageBInst.setMatrixAt(fBIdx, this.tmpMatrix);
          const shade = 0.86 + ((i * 17 + b * 11) % 26) * 0.01;
          this.tmpColor.setRGB(shade, Math.min(1.12, shade + 0.04), shade * 0.96);
          foliageBInst.setColorAt(fBIdx, this.tmpColor);
          fBIdx++;
        }
      }

      // Crown upper cluster
      this.tmpPos.set(tr.x, gy + 6.45 * s, tr.z);
      this.tmpQuat.setFromEuler(new THREE.Euler(0.2, tr.angle, 0.15));
      this.tmpScale.set(s * 1.38, s * 0.92, s * 1.32);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      foliageAInst.setMatrixAt(fAIdx, this.tmpMatrix);
      const crownShade = 0.94 + ((i * 19) % 20) * 0.01;
      this.tmpColor.setRGB(crownShade, Math.min(1.14, crownShade + 0.06), crownShade * 0.95);
      foliageAInst.setColorAt(fAIdx, this.tmpColor);
      fAIdx++;

      // Hanging jungle vines on Dense Jungle map
      if (mapThemeId === 'jungle' && i < 36) {
        const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 3.8 * s, 5), vineMat);
        vine.position.set(tr.x + Math.cos(tr.angle) * 1.4 * s, gy + 3.2 * s, tr.z + Math.sin(tr.angle) * 1.4 * s);
        this.biomeGroup.add(vine);
      }
    }

    trunkInst.instanceMatrix.needsUpdate = true;
    branchInst.instanceMatrix.needsUpdate = true;
    foliageAInst.instanceMatrix.needsUpdate = true;
    foliageBInst.instanceMatrix.needsUpdate = true;
    if (foliageAInst.instanceColor) foliageAInst.instanceColor.needsUpdate = true;
    if (foliageBInst.instanceColor) foliageBInst.instanceColor.needsUpdate = true;
    this.biomeGroup.add(trunkInst, branchInst, foliageAInst, foliageBInst);

    // 5. 1:1 MULTI-TIER CLIMBABLE BOULDERS (`WorldRockCollider[]`)
    const rockMat = new THREE.MeshStandardMaterial({
      color: theme.rockHex,
      roughness: 0.86,
      metalness: 0.08,
      flatShading: true,
    });
    const mossCapMat = new THREE.MeshStandardMaterial({
      color: mapThemeId === 'jungle' ? '#2e5c2c' : mapThemeId === 'indian' ? '#b07e54' : theme.rockHex,
      roughness: 0.9,
      flatShading: true,
    });

    for (const rock of rocks) {
      const rGroup = new THREE.Group();
      rGroup.position.set(rock.x, rock.baseY, rock.z);

      // Tier 1: Wide climbable base shelf (matches physics norm 0.74..1.0 -> height * 0.32)
      const baseSlab = new THREE.Mesh(
        new THREE.CylinderGeometry(rock.radius * 0.86, rock.radius * 1.04, rock.height * 0.38, 8),
        rockMat,
      );
      baseSlab.position.y = rock.height * 0.16;
      baseSlab.rotation.y = rock.seed;
      rGroup.add(baseSlab);

      // Tier 2: Mid-tier stepped ledge (matches physics norm 0.46..0.74 -> height * 0.64)
      const midSlab = new THREE.Mesh(
        new THREE.CylinderGeometry(rock.radius * 0.58, rock.radius * 0.78, rock.height * 0.36, 7),
        rockMat,
      );
      midSlab.position.set(Math.cos(rock.seed) * 0.18, rock.height * 0.48, Math.sin(rock.seed) * 0.18);
      midSlab.rotation.y = rock.seed * 1.7;
      rGroup.add(midSlab);

      // Tier 3: Summit lookout flat boulder top (matches physics norm <= 0.46 -> height)
      const summit = new THREE.Mesh(
        new THREE.CylinderGeometry(rock.radius * 0.36, rock.radius * 0.50, rock.height * 0.38, 7),
        mossCapMat,
      );
      summit.position.y = rock.height * 0.81;
      summit.rotation.y = rock.seed * 2.3;
      rGroup.add(summit);

      this.biomeGroup.add(rGroup);
    }

    // 6. DRAMATIC BIOME HORIZON LANDMARKS (Directly visible behind hero in Open-Stage Lobby!)
    this.buildBiomeLandmarks(mapThemeId);
  }

  private buildBiomeLandmarks(mapThemeId: MapThemeId) {
    if (mapThemeId === 'tokyo') {
      // TOKYO SHINJUKU: Modern steel-and-glass skyscrapers, refined city signboards, crimson Torii gate & paper lanterns
      const towerMat = new THREE.MeshStandardMaterial({
        color: '#3c495e',
        roughness: 0.36,
        metalness: 0.56,
      });
      const signAccentA = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.35,
        metalness: 0.45,
      });
      const signAccentB = new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        emissive: new THREE.Color('#2563eb'),
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.48,
      });

      const skyline: Array<[number, number, number, number, number]> = [
        [-84, -138, 18, 86, 18],
        [-52, -155, 22, 118, 20],
        [-14, -168, 24, 144, 22],
        [26, -162, 22, 132, 20],
        [66, -148, 20, 104, 18],
        [106, -130, 18, 82, 18],
      ];

      skyline.forEach(([x, z, w, h, d], idx) => {
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
        bldg.position.set(x, h / 2 - 2, z);
        this.biomeGroup.add(bldg);

        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, h * 0.52, 1.1),
          idx % 2 === 0 ? signAccentA : signAccentB,
        );
        blade.position.set(x + (idx % 2 === 0 ? w * 0.54 : -w * 0.54), h * 0.56, z + d * 0.35);
        this.biomeGroup.add(blade);

        const rooftopCrown = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.7, 1.0, d + 0.7),
          idx % 2 === 0 ? signAccentB : signAccentA,
        );
        rooftopCrown.position.set(x, h - 2.2, z);
        this.biomeGroup.add(rooftopCrown);
      });

      // Signature Vermilion Torii Gate framing Central Avenue
      const toriiMat = new THREE.MeshStandardMaterial({ color: '#c81e1e', roughness: 0.42 });
      const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.70, 13.5, 10), toriiMat);
      leftP.position.set(-10.5, 6.75, -36);
      const rightP = leftP.clone();
      rightP.position.x = 10.5;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(26.5, 1.45, 1.85), toriiMat);
      lintel.position.set(0, 13.1, -36);
      const subBar = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.85, 1.1), toriiMat);
      subBar.position.set(0, 10.4, -36);
      this.biomeGroup.add(leftP, rightP, lintel, subBar);

      // Hanging izakaya paper lanterns lining Central Avenue (clean physical materials, zero neon floor puddles/aura)
      for (const lz of [-28, -46, -64]) {
        for (const side of [-1, 1]) {
          const lantern = new THREE.Mesh(
            new THREE.SphereGeometry(0.54, 10, 10),
            new THREE.MeshStandardMaterial({
              color: '#dc2626',
              emissive: new THREE.Color('#b91c1c'),
              emissiveIntensity: 0.45,
              roughness: 0.45,
            }),
          );
          lantern.scale.set(0.85, 1.25, 0.85);
          lantern.position.set(side * 9.5, 6.8, lz);
          this.biomeGroup.add(lantern);
        }
      }
    } else if (mapThemeId === 'cyberpunk') {
      // CYBERPUNK 2099: God-Level PBR Megacity — glowing window-grid skyscrapers, holographic neon billboards,
      // rain-slicked reflective boulevard, cable-stayed neon sky-bridges & mag-lev traffic
      const buildCyberWindowTex = (accentA: string, accentB: string): THREE.CanvasTexture | null => {
        if (typeof document === 'undefined') return null;
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 512;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#0c1324';
        ctx.fillRect(0, 0, 256, 512);
        for (let y = 10; y < 502; y += 16) {
          for (let x = 10; x < 246; x += 22) {
            const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
            const r = hash - Math.floor(hash);
            if (r > 0.34) {
              ctx.fillStyle = r > 0.84 ? accentB : r > 0.58 ? accentA : '#a5f3fc';
              ctx.globalAlpha = 0.45 + (r - 0.34) * 0.85;
              ctx.fillRect(x, y, 14, 8);
            }
          }
        }
        ctx.globalAlpha = 1;
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
      };

      const buildNeonBillboardTex = (title: string, sub: string, colA: string, colB: string): THREE.CanvasTexture | null => {
        if (typeof document === 'undefined') return null;
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const grad = ctx.createLinearGradient(0, 0, 512, 256);
        grad.addColorStop(0, '#070b18');
        grad.addColorStop(0.55, '#111a33');
        grad.addColorStop(1, '#1c1030');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = colA;
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 492, 236);
        ctx.fillStyle = colA;
        ctx.font = 'bold 62px monospace';
        ctx.fillText(title, 34, 120);
        ctx.fillStyle = colB;
        ctx.font = 'bold 30px monospace';
        ctx.fillText(sub, 36, 178);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 512, 2);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      const winTexCyan = buildCyberWindowTex('#22d3ee', '#f472b6');
      const winTexGold = buildCyberWindowTex('#38bdf8', '#f59e0b');
      const arcologyMatA = new THREE.MeshStandardMaterial({
        color: '#1b2438',
        map: winTexCyan,
        emissive: new THREE.Color('#22d3ee'),
        emissiveMap: winTexCyan,
        emissiveIntensity: 0.72,
        roughness: 0.26,
        metalness: 0.78,
      });
      const arcologyMatB = new THREE.MeshStandardMaterial({
        color: '#20263b',
        map: winTexGold,
        emissive: new THREE.Color('#f472b6'),
        emissiveMap: winTexGold,
        emissiveIntensity: 0.62,
        roughness: 0.28,
        metalness: 0.76,
      });
      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: '#232c42',
        roughness: 0.3,
        metalness: 0.84,
      });
      const cyanTrim = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: new THREE.Color('#00e5ff'),
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.55,
      });
      const magentaTrim = new THREE.MeshStandardMaterial({
        color: '#f472b6',
        emissive: new THREE.Color('#ec4899'),
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.55,
      });
      const amberTrim = new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.1,
        roughness: 0.24,
        metalness: 0.6,
      });

      // Rain-slicked clearcoat central cyber boulevard strip
      const wetRoadMat = new THREE.MeshPhysicalMaterial({
        color: '#121826',
        roughness: 0.14,
        metalness: 0.35,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      });
      const wetBoulevard = new THREE.Mesh(new THREE.PlaneGeometry(18, 220), wetRoadMat);
      wetBoulevard.rotation.x = -Math.PI / 2;
      wetBoulevard.position.set(0, groundHeightAt(0, -10) + 0.04, -10);
      wetBoulevard.receiveShadow = true;
      this.biomeGroup.add(wetBoulevard);

      // Stepped Megacity Arcology Towers with glowing spire beacons
      const arcologies: Array<[number, number, number, number, boolean]> = [
        [0, -172, 64, 156, true],
        [-94, -142, 46, 118, false],
        [94, -142, 46, 118, true],
        [-48, -160, 32, 134, false],
        [48, -160, 32, 134, true],
        [-128, -96, 36, 98, true],
        [128, -96, 36, 98, false],
      ];
      for (const [ax, az, baseW, totalH, useCyan] of arcologies) {
        const steps = 4;
        for (let s = 0; s < steps; s++) {
          const frac = 1 - s * 0.2;
          const h = totalH / steps;
          const tier = new THREE.Mesh(
            new THREE.BoxGeometry(baseW * frac, h, baseW * frac * 0.78),
            useCyan ? arcologyMatA : arcologyMatB,
          );
          tier.position.set(ax, s * h + h / 2 - 2, az);
          this.biomeGroup.add(tier);

          const archBand = new THREE.Mesh(
            new THREE.BoxGeometry(baseW * frac + 1.2, 1.0, baseW * frac * 0.78 + 1.2),
            s % 2 === 0 ? (useCyan ? cyanTrim : magentaTrim) : darkSteelMat,
          );
          archBand.position.set(ax, (s + 1) * h - 2.4, az);
          this.biomeGroup.add(archBand);
        }
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.4, 24, 8), darkSteelMat);
        spire.position.set(ax, totalH + 9, az);
        this.biomeGroup.add(spire);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), useCyan ? cyanTrim : magentaTrim);
        beacon.position.set(ax, totalH + 21, az);
        this.biomeGroup.add(beacon);
      }

      // Holographic Megacity Billboards
      const billboards: Array<[number, number, number, string, string, string, string]> = [
        [-32, 22, -62, 'NEO-KINETIC', 'SECTOR 09 · ONLINE', '#22d3ee', '#f472b6'],
        [32, 24, -76, 'HYPER-GRID', 'IRON REGIME 2099', '#f472b6', '#fbbf24'],
        [0, 34, -124, 'APEX CORE', 'CYBERNETIC ARENA', '#38bdf8', '#e2e8f0'],
      ];
      for (const [bx, by, bz, t1, t2, c1, c2] of billboards) {
        const bTex = buildNeonBillboardTex(t1, t2, c1, c2);
        const bMat = new THREE.MeshBasicMaterial({
          map: bTex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), bMat);
        screen.position.set(bx, by, bz);
        this.biomeGroup.add(screen);
      }

      // Elevated cable-stayed neon sky-bridges
      for (const bz of [-46, -96]) {
        const deckY = bz === -46 ? 16.5 : 23.0;
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(66, 2.4, 6.2), darkSteelMat);
        bridge.position.set(0, deckY, bz);
        this.biomeGroup.add(bridge);

        const railTrim = new THREE.Mesh(
          new THREE.BoxGeometry(66.5, 0.42, 6.5),
          bz === -46 ? cyanTrim : magentaTrim,
        );
        railTrim.position.set(0, deckY + 1.4, bz);
        this.biomeGroup.add(railTrim);

        for (const px of [-26, 26]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.2, deckY + 10, 5.0), darkSteelMat);
          pylon.position.set(px, (deckY + 10) * 0.5 - 1, bz);
          this.biomeGroup.add(pylon);
        }
      }

      // Cyber streetlamps lining the wet boulevard
      for (const lz of [-55, -35, -5, 18]) {
        for (const lx of [-11.5, 11.5]) {
          const gy = groundHeightAt(lx, lz);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.4, 8), darkSteelMat);
          pole.position.set(lx, gy + 3.2, lz);
          this.biomeGroup.add(pole);
          const lampBar = new THREE.Mesh(
            new THREE.BoxGeometry(1.6, 0.18, 0.32),
            lx < 0 ? cyanTrim : magentaTrim,
          );
          lampBar.position.set(lx + (lx < 0 ? 0.7 : -0.7), gy + 6.3, lz);
          this.biomeGroup.add(lampBar);
        }
      }

      // 16 Mag-Lev Sky-Traffic Shuttles
      for (let t = 0; t < 16; t++) {
        const dir = t % 2 === 0 ? 1 : -1;
        const laneY = 28 + (t % 4) * 11;
        const laneZ = -42 - (t % 6) * 22;
        const carStreak = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, 0.55, 1.2),
          t % 3 === 0 ? cyanTrim : t % 3 === 1 ? magentaTrim : amberTrim,
        );
        carStreak.position.set(-165 + ((t * 24) % 330), laneY, laneZ);
        this.biomeGroup.add(carStreak);
        this.skyTrafficMeshes.push({ mesh: carStreak, speed: 24 + (t % 4) * 9, baseZ: laneZ, dir });
      }
    } else if (mapThemeId === 'jungle') {
      // DENSE JUNGLE: Ancient Stepped Stone Ziggurat & Mossy Megalith Ruins (zero floating aura orbs or neon crystals!)
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#6b776e', roughness: 0.84, flatShading: true });
      const mossTrimMat = new THREE.MeshStandardMaterial({ color: '#456b48', roughness: 0.88 });
      const tiers = [
        [46, 8, 46, 4],
        [34, 8, 34, 12],
        [22, 8, 22, 20],
        [12, 7, 12, 27.5],
      ];
      for (const [w, h, d, y] of tiers) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
        tier.position.set(0, y, -155);
        this.biomeGroup.add(tier);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.55, d + 0.65), mossTrimMat);
        cap.position.set(0, y + h / 2, -155);
        this.biomeGroup.add(cap);
      }

      // Grounded mossy carved stone obelisks scattered through the jungle basin
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = 22 + (i % 4) * 16;
        const cx = Math.cos(ang) * rad;
        const cz = Math.sin(ang) * rad - 18;
        const cy = groundHeightAt(cx, cz);
        const monolith = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.72, 2.6 + (i % 3) * 0.7, 6),
          i % 2 === 0 ? stoneMat : mossTrimMat,
        );
        monolith.position.set(cx, cy + 1.25, cz);
        monolith.rotation.y = ang;
        this.biomeGroup.add(monolith);
      }
    } else if (mapThemeId === 'indian') {
      // INDIAN HERITAGE: Grand Sandstone Palace, Golden Chhatri Domes, Warm Courtyard Lanterns & Diyas!
      const sandstone = new THREE.MeshStandardMaterial({ color: '#c87f5a', roughness: 0.72 });
      const goldDome = new THREE.MeshStandardMaterial({ color: '#e5a93c', roughness: 0.26, metalness: 0.85 });
      const diyaMat = new THREE.MeshBasicMaterial({ color: '#ffbb55' });
      const palace = new THREE.Mesh(new THREE.BoxGeometry(74, 28, 22), sandstone);
      palace.position.set(0, 14, -155);
      this.biomeGroup.add(palace);
      for (const dx of [-28, 0, 28]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 8, 12), sandstone);
        drum.position.set(dx, 32, -155);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), goldDome);
        dome.position.set(dx, 35.5, -155);
        this.biomeGroup.add(drum, dome);
      }

      // Warm courtyard diyas & hanging brass lanterns around heritage plaza
      for (const [lx, lz] of [[-12, -16], [12, -16], [-14, -44], [14, -44], [-18, 12], [18, 12]]) {
        const ly = groundHeightAt(lx, lz);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 8), sandstone);
        stand.position.set(lx, ly + 0.67, lz);
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), diyaMat);
        flame.position.set(lx, ly + 1.5, lz);
        this.biomeGroup.add(stand, flame);
      }
      if (!this.isSoftwareGl) {
        const diyaLightA = new THREE.PointLight('#ffaa3b', 28, 28, 1.4);
        diyaLightA.position.set(-12, groundHeightAt(-12, -16) + 2.2, -16);
        const diyaLightB = new THREE.PointLight('#ff9a2e', 28, 28, 1.4);
        diyaLightB.position.set(12, groundHeightAt(12, -16) + 2.2, -16);
        this.biomeGroup.add(diyaLightA, diyaLightB);
        this.flickeringLights.push(
          { light: diyaLightA, baseIntensity: 28, phase: 0.4, speed: 5.2 },
          { light: diyaLightB, baseIntensity: 28, phase: 2.1, speed: 4.8 },
        );
      }
    } else {
      // WORLD WAR CLASSIC (Scrandall): Overcast Dawn, Bunkers, Sandbag Trenches, Smoke Plumes & Flickering Burning Fires!
      const ridgeMat = new THREE.MeshStandardMaterial({ color: '#4d524e', roughness: 0.92, flatShading: true });
      const bunkerMat = new THREE.MeshStandardMaterial({ color: '#75736c', roughness: 0.86 });
      const sandbagMat = new THREE.MeshStandardMaterial({ color: '#8f846c', roughness: 0.95 });
      const fireCoreMat = new THREE.MeshBasicMaterial({ color: '#ff7b24' });
      const smokeMat = new THREE.MeshBasicMaterial({
        color: '#888b86',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });

      const peaks: Array<[number, number, number, number]> = [
        [-92, -175, 58, 72],
        [-12, -195, 74, 96],
        [82, -172, 62, 82],
      ];
      for (const [x, z, r, h] of peaks) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), ridgeMat);
        peak.position.set(x, h * 0.42, z);
        this.biomeGroup.add(peak);
      }

      // Ruined Frontline Citadel & Concrete Pillbox Bunkers
      const citadel = new THREE.Mesh(new THREE.BoxGeometry(44, 22, 18), bunkerMat);
      citadel.position.set(0, 11, -148);
      this.biomeGroup.add(citadel);

      const fireCoords: Array<[number, number]> = [[-26, -38], [26, -38], [-34, -82], [34, -82]];
      fireCoords.forEach(([bx, bz], idx) => {
        const gy = groundHeightAt(bx, bz);
        const bunker = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.8, 6.5), bunkerMat);
        bunker.position.set(bx, gy + 1.9, bz);
        this.biomeGroup.add(bunker);

        // Sandbag trench berm in front of each bunker
        const berm = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 11.5, 8), sandbagMat);
        berm.rotation.z = Math.PI / 2;
        berm.position.set(bx, gy + 0.55, bz + 4.8);
        this.biomeGroup.add(berm);

        // Burning battlefield brazier / wreckage fire with flickering PointLight
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 8), bunkerMat);
        barrel.position.set(bx + 5.6, gy + 0.48, bz + 3.2);
        const ember = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 7), fireCoreMat);
        ember.position.set(bx + 5.6, gy + 1.18, bz + 3.2);
        this.biomeGroup.add(barrel, ember);

        if (!this.isSoftwareGl && idx < 2) {
          const fireLight = new THREE.PointLight('#ff6e1f', 36, 30, 1.45);
          fireLight.position.set(bx + 5.6, gy + 1.9, bz + 3.2);
          this.biomeGroup.add(fireLight);
          this.flickeringLights.push({ light: fireLight, baseIntensity: 36, phase: idx * 2.3, speed: 8.5 });
        }
      });

      // Drifting artillery smoke plumes rising over the distant horizon
      for (let s = 0; s < 6; s++) {
        const sx = -85 + s * 34;
        const sz = -115 - (s % 2) * 28;
        const plume = new THREE.Mesh(new THREE.SphereGeometry(9 + (s % 3) * 3, 10, 8), smokeMat);
        plume.position.set(sx, 14 + (s % 3) * 6, sz);
        this.biomeGroup.add(plume);
        this.smokePlumes.push({ mesh: plume, baseY: 14 + (s % 3) * 6, phase: s * 1.1 });
      }
    }
  }

  private spawnBloodSplatterPool(x: number, y: number, z: number, scale: number) {
    if (!this.bloodSplatterTex) return;
    const mat = new THREE.MeshPhysicalMaterial({
      map: this.bloodSplatterTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), mat);
    pool.rotation.x = -Math.PI / 2;
    pool.rotation.z = Math.random() * Math.PI * 2;
    pool.position.set(x, y + 0.035, z);
    this.bloodPoolGroup.add(pool);
    this.bloodPools.push(pool);

    const maxPools = this.isSoftwareGl ? 24 : 72;
    if (this.bloodPools.length > maxPools) {
      const oldest = this.bloodPools.shift();
      if (oldest) {
        this.bloodPoolGroup.remove(oldest);
        oldest.geometry.dispose();
        (oldest.material as THREE.Material).dispose();
      }
    }
  }

  private spawnShockwave(x: number, y: number, z: number, colorHex: string, maxRadius: number) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 10, 36), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);

    const domeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), domeMat);
    dome.position.set(x, y, z);

    this.scene.add(ring, dome);
    this.shockwaves.push({ mesh: ring, dome, age: 0, maxAge: 0.72, maxRadius });
  }

  public ingestEvents(events: WorldEvent[]) {
    for (const ev of events) {
      if (ev.type === 'blood_impact') {
        if (this.bloodIntensity <= 0.02) continue;
        const count = Math.min(34, Math.round(14 * ev.intensity * this.bloodIntensity));
        let spawned = 0;
        for (const p of this.bloodStreaks) {
          if (p.active) continue;
          const spread = 2.6;
          p.active = true;
          p.x = ev.x;
          p.y = ev.y;
          p.z = ev.z;
          p.vx = (ev.dirX || 0) * (3.8 + Math.random() * 5.2) + (Math.random() - 0.5) * spread;
          p.vy = (ev.dirY || 0.35) * 4.5 + Math.random() * 3.8;
          p.vz = (ev.dirZ || 0) * (3.8 + Math.random() * 5.2) + (Math.random() - 0.5) * spread;
          p.life = 0;
          p.maxLife = 0.55 + Math.random() * 0.45;
          p.scale = (0.75 + Math.random() * 0.95) * Math.min(1.5, ev.intensity);
          p.stained = false;
          spawned++;
          if (spawned >= count) break;
        }
        // Immediate arterial pool beneath hit target
        const gy = walkableFloorHeightAt(ev.x, ev.z, ev.y, this.buildingsList, this.rocksList);
        this.spawnBloodSplatterPool(
          ev.x + (Math.random() - 0.5) * 0.5,
          gy,
          ev.z + (Math.random() - 0.5) * 0.5,
          (ev.headshot ? 1.55 : 1.05) * Math.min(1.4, this.bloodIntensity),
        );
      } else if (ev.type === 'shell_eject') {
        for (const sc of this.shellCasings) {
          if (sc.active) continue;
          sc.active = true;
          sc.x = ev.x;
          sc.y = ev.y;
          sc.z = ev.z;
          sc.vx = (ev.dirX || 1) * (2.2 + Math.random() * 1.4);
          sc.vy = 2.2 + Math.random() * 1.2;
          sc.vz = (ev.dirZ || 0) * (2.2 + Math.random() * 1.4);
          sc.rx = Math.random() * 6;
          sc.ry = Math.random() * 6;
          sc.rz = Math.random() * 6;
          sc.vrx = 12 + Math.random() * 14;
          sc.vry = 10 + Math.random() * 14;
          sc.life = 0;
          break;
        }
      } else if (ev.type === 'spark_impact') {
        let spawned = 0;
        for (const sp of this.sparks) {
          if (sp.active) continue;
          sp.active = true;
          sp.x = ev.x;
          sp.y = ev.y;
          sp.z = ev.z;
          sp.vx = (ev.dirX || 0) * 5.5 + (Math.random() - 0.5) * 6;
          sp.vy = 2.5 + Math.random() * 4.5;
          sp.vz = (ev.dirZ || 0) * 5.5 + (Math.random() - 0.5) * 6;
          sp.life = 0;
          sp.maxLife = 0.25 + Math.random() * 0.2;
          spawned++;
          if (spawned >= 10) break;
        }
      } else if (ev.type === 'bullet_hole') {
        this.spawnBulletHoleDecal(
          ev.x,
          ev.y,
          ev.z,
          ev.normalX ?? 0,
          ev.normalY ?? 0,
          ev.normalZ ?? 1,
          ev.holeScale ?? 0.24,
          ev.surfaceKind ?? 'concrete',
          ev.vehicleId,
        );
      } else if (ev.type === 'gunshot') {
        // Pooled short-duration dynamic muzzle-flash PointLight
        this.muzzleFlashLight.position.set(ev.x, ev.y, ev.z);
        this.muzzleFlashLight.intensity = 24 * Math.min(1.5, ev.intensity);
        this.muzzleFlashTimer = 0.065;
      } else if (ev.type === 'grenade_explode' || ev.type === 'vehicle_crash') {
        // Pooled dynamic explosion / crash flash light
        const targetLight = this.explosionFlashLight || this.muzzleFlashLight;
        targetLight.position.set(ev.x, ev.y + 0.8, ev.z);
        targetLight.color.set(ev.colorHex || '#ff7a29');
        targetLight.intensity = ev.type === 'grenade_explode' ? 88 : 34;
        if (this.explosionFlashLight) {
          this.explosionFlashTimer = ev.type === 'grenade_explode' ? 0.38 : 0.16;
        } else {
          this.muzzleFlashTimer = 0.24;
        }
      } else if (ev.type === 'special_pulse') {
        this.spawnShockwave(ev.x, ev.y, ev.z, ev.colorHex || '#38bdf8', ev.radius || 15);
      }
    }
  }

  private spawnBulletHoleDecal(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    scale: number,
    surface: 'metal' | 'concrete' | 'wood',
    vehicleId?: string,
  ) {
    const tex = surface === 'metal' ? this.bulletHoleMetalTex : this.bulletHoleConcreteTex;
    if (!tex) return;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      side: THREE.DoubleSide,
    });
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale), mat);
    const nVec = new THREE.Vector3(nx, ny, nz).normalize();
    if (nVec.lengthSq() < 0.01) nVec.set(0, 0, 1);

    if (vehicleId) {
      const vRig = this.vehicleRigs.get(vehicleId);
      if (vRig) {
        vRig.chassisGroup.updateMatrixWorld(true);
        const invMat = new THREE.Matrix4().copy(vRig.chassisGroup.matrixWorld).invert();
        const localPos = new THREE.Vector3(x, y, z).addScaledVector(nVec, 0.03).applyMatrix4(invMat);
        const localNorm = nVec.clone().transformDirection(invMat).normalize();
        hole.position.copy(localPos);
        hole.lookAt(localPos.clone().add(localNorm));
        hole.rotateZ(Math.random() * Math.PI * 2);
        vRig.chassisGroup.add(hole);
        return;
      }
    }

    hole.position.set(x + nVec.x * 0.025, y + nVec.y * 0.025, z + nVec.z * 0.025);
    hole.lookAt(x + nVec.x * 1.2, y + nVec.y * 1.2, z + nVec.z * 1.2);
    hole.rotateZ(Math.random() * Math.PI * 2);
    this.bulletHoleGroup.add(hole);
    this.worldBulletHoles.push(hole);

    const maxHoles = this.isSoftwareGl ? 36 : 96;
    if (this.worldBulletHoles.length > maxHoles) {
      const oldest = this.worldBulletHoles.shift();
      if (oldest) {
        this.bulletHoleGroup.remove(oldest);
        oldest.geometry.dispose();
        (oldest.material as THREE.Material).dispose();
      }
    }
  }

  private stepRainAndRipples(anchorX: number, anchorY: number, anchorZ: number, dt: number) {
    const intensity = this.currentRainIntensity;
    if (intensity <= 0.04) {
      this.rainMesh.visible = false;
      this.rippleMesh.visible = false;
      return;
    }

    this.rainMesh.visible = true;
    this.rippleMesh.visible = true;

    const activeRain = Math.floor(this.rainDrops.length * Math.min(1, intensity));
    const slantQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, 0, 0.06));

    for (let i = 0; i < this.rainDrops.length; i++) {
      if (i >= activeRain) {
        this.hideInstance(this.rainMesh, i);
        continue;
      }
      const d = this.rainDrops[i];
      d.y -= d.speed * dt;
      d.x -= 1.6 * dt;
      if (d.y < -1) {
        d.y = 22 + Math.random() * 8;
        d.x = (Math.random() - 0.5) * 44;
        d.z = (Math.random() - 0.5) * 44;
      }
      this.tmpPos.set(anchorX + d.x, Math.max(anchorY - 2, anchorY + d.y - 4), anchorZ + d.z);
      this.tmpScale.set(1, 0.85 + intensity * 0.45, 1);
      this.tmpMatrix.compose(this.tmpPos, slantQuat, this.tmpScale);
      this.rainMesh.setMatrixAt(i, this.tmpMatrix);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;

    const activeRipples = Math.floor(this.ripples.length * Math.min(1, intensity));
    for (let i = 0; i < this.ripples.length; i++) {
      if (i >= activeRipples) {
        this.hideInstance(this.rippleMesh, i);
        continue;
      }
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.age = 0;
        r.x = anchorX + (Math.random() - 0.5) * 28;
        r.z = anchorZ + (Math.random() - 0.5) * 28;
        // Snap ripple cleanly to terrace deck when in lobby or walkable surface in gameplay
        const distTerrace = Math.hypot(r.x - TERRACE_POS.x, r.z - TERRACE_POS.z);
        if (this.showcaseGroup.visible && distTerrace < 6.8) {
          r.y = TERRACE_POS.y + 0.03;
        } else {
          r.y = groundHeightAt(r.x, r.z) + 0.07;
        }
      }
      const progress = r.age / r.maxAge;
      const sc = Math.max(0.02, r.maxScale * progress);
      this.tmpPos.set(r.x, r.y, r.z);
      this.tmpQuat.identity();
      this.tmpScale.set(sc, 1, sc);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.rippleMesh.setMatrixAt(i, this.tmpMatrix);
    }
    this.rippleMesh.instanceMatrix.needsUpdate = true;
  }

  private stepParticles(dt: number) {
    // 1. Velocity-Aligned Volumetric Blood Streaks with Floor Collision & Staining
    for (let i = 0; i < this.bloodStreaks.length; i++) {
      const p = this.bloodStreaks[i];
      if (!p.active) {
        this.hideInstance(this.bloodMesh, i);
        continue;
      }
      p.life += dt;
      p.vy -= 21.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const gy = walkableFloorHeightAt(p.x, p.z, p.y, this.buildingsList, this.rocksList);
      if (p.y <= gy + 0.03) {
        if (!p.stained && i % 3 === 0) {
          p.stained = true;
          this.spawnBloodSplatterPool(p.x, gy, p.z, 0.55 + Math.random() * 0.65);
        }
        p.active = false;
        this.hideInstance(this.bloodMesh, i);
        continue;
      }
      if (p.life >= p.maxLife) {
        p.active = false;
        this.hideInstance(this.bloodMesh, i);
        continue;
      }

      this.tmpPos.set(p.x, p.y, p.z);
      const speed = Math.hypot(p.vx, p.vy, p.vz);
      this.tmpDir.set(p.vx, p.vy, p.vz).normalize();
      this.tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.tmpDir);
      const fade = 1 - p.life / p.maxLife;
      this.tmpScale.set(p.scale * fade, p.scale * fade, p.scale * Math.min(2.6, 0.7 + speed * 0.16));
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.bloodMesh.setMatrixAt(i, this.tmpMatrix);
    }
    this.bloodMesh.instanceMatrix.needsUpdate = true;

    // 2. Spinning Brass Shell Casings
    for (let i = 0; i < this.shellCasings.length; i++) {
      const sc = this.shellCasings[i];
      if (!sc.active) {
        this.hideInstance(this.shellMesh, i);
        continue;
      }
      sc.life += dt;
      sc.vy -= 18 * dt;
      sc.x += sc.vx * dt;
      sc.y += sc.vy * dt;
      sc.z += sc.vz * dt;
      sc.rx += sc.vrx * dt;
      sc.ry += sc.vry * dt;
      const gy = groundHeightAt(sc.x, sc.z);
      if (sc.y < gy + 0.02) {
        sc.y = gy + 0.02;
        sc.vy = -sc.vy * 0.35;
        sc.vx *= 0.6;
        sc.vz *= 0.6;
      }
      if (sc.life > 1.35) {
        sc.active = false;
        this.hideInstance(this.shellMesh, i);
        continue;
      }
      this.tmpPos.set(sc.x, sc.y, sc.z);
      this.tmpQuat.setFromEuler(new THREE.Euler(sc.rx, sc.ry, sc.rz));
      this.tmpScale.set(1, 1, 1);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.shellMesh.setMatrixAt(i, this.tmpMatrix);
    }
    this.shellMesh.instanceMatrix.needsUpdate = true;

    // 3. Sparks
    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      if (!sp.active) {
        this.hideInstance(this.sparkMesh, i);
        continue;
      }
      sp.life += dt;
      sp.vy -= 18 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        this.hideInstance(this.sparkMesh, i);
        continue;
      }
      this.tmpPos.set(sp.x, sp.y, sp.z);
      this.tmpDir.set(sp.vx, sp.vy, sp.vz).normalize();
      this.tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.tmpDir);
      const f = 1 - sp.life / sp.maxLife;
      this.tmpScale.set(f, f, f * 1.6);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.sparkMesh.setMatrixAt(i, this.tmpMatrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    // 4. Special Move Shockwave Rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const frac = Math.min(1, sw.age / sw.maxAge);
      const r = 0.6 + sw.maxRadius * (1 - Math.pow(1 - frac, 3));
      sw.mesh.scale.set(r, r, 1);
      sw.dome.scale.set(r * 0.72, r * 0.42, r * 0.72);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - frac) * 0.92;
      (sw.dome.material as THREE.MeshBasicMaterial).opacity = (1 - frac) * 0.22;
      if (sw.age >= sw.maxAge) {
        this.scene.remove(sw.mesh, sw.dome);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        sw.dome.geometry.dispose();
        (sw.dome.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }

  public setActivePet(petId: PetId) {
    this.activePetId = petId;
  }

  private ensureShowcaseActors(config: ShowcaseConfig) {
    const attKey = JSON.stringify(config.weaponAttachments ?? {});
    const petKey = config.petId ?? 'dragon';
    const backpackKey = config.backpackId ?? 'tactical_pack';
    const showPetFlag = config.showPet !== false ? '1' : '0';
    const showLobbyVehFlag = config.showLobbyVehicle ? '1' : '0';
    const comboFlag = config.previewCombo ? '1' : '0';
    const key = `${config.kind}|${comboFlag}|${showPetFlag}|${showLobbyVehFlag}|${backpackKey}|${config.operatorId}|${config.operatorSkinId}|${config.implantId ?? 'neural_reflex'}|${config.visorTintId ?? 'ice_cyan'}|${config.teammateOperatorId}|${config.weaponId}|${config.weaponSkinId}|${attKey}|${config.vehicleId}|${config.vehicleSkinId}|${petKey}`;
    if (key === this.showcaseKey) return;
    this.showcaseKey = key;

    // Detect exactly which item changed to trigger a crisp materialize pop + ring burst ONLY for it
    const sigOp = `${config.operatorId}|${config.operatorSkinId}`;
    const sigPet = `${petKey}`;
    const sigVeh = `${config.vehicleId}|${config.vehicleSkinId}`;
    const sigWep = `${config.weaponId}|${config.weaponSkinId}|${attKey}`;
    const sigPack = `${backpackKey}`;
    const sigImp = `${config.implantId ?? 'neural_reflex'}`;
    const hadPrior = this.lastShowcaseAssetIds.operator.length > 0;
    const changedOp = hadPrior && sigOp !== this.lastShowcaseAssetIds.operator;
    const changedPet = hadPrior && sigPet !== this.lastShowcaseAssetIds.pet && petKey !== 'none';
    const changedVeh = hadPrior && sigVeh !== this.lastShowcaseAssetIds.vehicle;
    const changedWep = hadPrior && sigWep !== this.lastShowcaseAssetIds.weapon;
    const changedPack = hadPrior && sigPack !== this.lastShowcaseAssetIds.backpack;
    const changedImp = hadPrior && sigImp !== this.lastShowcaseAssetIds.implant;
    this.lastShowcaseAssetIds = {
      operator: sigOp,
      pet: sigPet,
      vehicle: sigVeh,
      weapon: sigWep,
      backpack: sigPack,
      implant: sigImp,
    };

    // Dispose prior showcase actors cleanly
    for (const shadowMesh of this.showcaseContactShadows) {
      this.showcaseSubject.remove(shadowMesh);
      shadowMesh.geometry.dispose();
      (shadowMesh.material as THREE.Material).dispose();
    }
    this.showcaseContactShadows = [];

    if (this.showcaseOperator) {
      this.showcaseSubject.remove(this.showcaseOperator.root);
      this.showcaseOperator.dispose();
      this.showcaseOperator = null;
    }
    if (this.showcaseTeammate) {
      this.showcaseSubject.remove(this.showcaseTeammate.root);
      this.showcaseTeammate.dispose();
      this.showcaseTeammate = null;
    }
    if (this.showcaseWeapon) {
      this.showcaseSubject.remove(this.showcaseWeapon.root);
      this.showcaseWeapon.dispose();
      this.showcaseWeapon = null;
    }
    if (this.showcaseImplantGroup) {
      this.showcaseSubject.remove(this.showcaseImplantGroup);
      this.showcaseImplantGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry.dispose();
          const m = (o as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m.dispose();
        }
      });
      this.showcaseImplantGroup = null;
    }
    if (this.showcaseVehicle) {
      this.showcaseSubject.remove(this.showcaseVehicle.root);
      this.showcaseVehicle.dispose();
      this.showcaseVehicle = null;
    }
    if (this.showcasePet) {
      this.showcaseSubject.remove(this.showcasePet.root);
      this.showcasePet.dispose();
      this.showcasePet = null;
    }
    if (this.showcaseBackpack) {
      this.showcaseSubject.remove(this.showcaseBackpack.root);
      this.showcaseBackpack.dispose();
      this.showcaseBackpack = null;
    }

    const addContactShadow = (x: number, z: number, radius: number) => {
      if (!this.contactShadowTex) return;
      const mat = new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      });
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(x, 0.015, z);
      this.showcaseSubject.add(disc);
      this.showcaseContactShadows.push(disc);
    };

    const addOperatorActor = (opX: number, opZ: number, rotY = 0) => {
      this.showcaseOperator = buildHumanCharacter({
        operatorId: config.operatorId,
        skinId: config.operatorSkinId,
        implantId: config.implantId,
        visorTintId: config.visorTintId,
        weaponId: config.weaponId,
        weaponSkinId: config.weaponSkinId,
        weaponAttachments: config.weaponAttachments,
        backpackId: backpackKey,
      });
      this.showcaseOperator.root.position.set(opX, 0, opZ);
      this.showcaseOperator.root.rotation.y = rotY;
      this.showcaseSubject.add(this.showcaseOperator.root);
      addContactShadow(opX, opZ, 0.8);
    };

    if (config.previewCombo && config.kind !== 'operator' && config.kind !== 'squad') {
      // Preview Only -> Character + Selected Object mode
      if (config.kind === 'vehicle') {
        addOperatorActor(-1.55, 0.85, 0.35);
        this.showcaseVehicle = buildVehicle3D(config.vehicleId, config.vehicleSkinId);
        const isBike = config.vehicleId === 'phantom_bike';
        this.showcaseVehicle.root.scale.setScalar(isBike ? 0.96 : 0.84);
        this.showcaseVehicle.root.position.set(isBike ? 0.85 : 1.05, 0, isBike ? -0.35 : -0.7);
        this.showcaseVehicle.root.rotation.y = isBike ? -Math.PI * 0.68 : Math.PI * 0.24;
        this.showcaseSubject.add(this.showcaseVehicle.root);
        addContactShadow(isBike ? 0.85 : 1.05, isBike ? -0.35 : -0.7, isBike ? 1.25 : 2.1);
      } else if (config.kind === 'pet') {
        addOperatorActor(0.28, -0.05, -0.08);
        const inspectPet = petKey !== 'none' ? petKey : 'dragon';
        this.showcasePet = buildCompanionPet3D(inspectPet);
        this.showcasePet.root.position.set(-0.62, 0, 0.42);
        this.showcasePet.root.rotation.y = 0.26;
        this.showcaseSubject.add(this.showcasePet.root);
        addContactShadow(-0.62, 0.42, 0.48);
      } else if (config.kind === 'backpack') {
        // Show character turned to showcase backpack nicely + operator wearing it
        addOperatorActor(0, 0, Math.PI * 0.82);
      } else if (config.kind === 'implant') {
        addOperatorActor(-0.42, 0, 0.14);
        this.showcaseImplantGroup = this.buildImplant3DModel(config.implantId || 'neural_reflex');
        this.showcaseImplantGroup.position.set(0.86, 1.28, 0.2);
        this.showcaseImplantGroup.scale.setScalar(0.82);
        this.showcaseSubject.add(this.showcaseImplantGroup);
      } else {
        // Weapon combo: character holding weapon at ready pose
        addOperatorActor(0, 0, 0.12);
      }
    } else if (config.kind === 'operator' || config.kind === 'squad') {
      const opX = config.kind === 'squad' ? -0.78 : 0;
      addOperatorActor(opX, 0, 0);

      // Small faithful companion pet standing right beside the operator's feet on the Live Lobby stage
      if (config.showPet !== false && petKey !== 'none') {
        this.showcasePet = buildCompanionPet3D(petKey);
        const petX = config.kind === 'squad' ? -1.48 : -0.78;
        this.showcasePet.root.position.set(petX, 0, 0.36);
        this.showcasePet.root.rotation.y = 0.28;
        this.showcaseSubject.add(this.showcasePet.root);
        addContactShadow(petX, 0.36, 0.44);
      }

      // Parked equipped vehicle staged behind-right of the operator in Live Lobby
      if (config.showLobbyVehicle) {
        this.showcaseVehicle = buildVehicle3D(config.vehicleId, config.vehicleSkinId);
        const isBike = config.vehicleId === 'phantom_bike';
        this.showcaseVehicle.root.scale.setScalar(isBike ? 0.92 : 0.78);
        this.showcaseVehicle.root.position.set(isBike ? 1.85 : 2.35, 0, isBike ? -1.45 : -2.25);
        this.showcaseVehicle.root.rotation.y = isBike ? -Math.PI * 0.62 : Math.PI * 0.24;
        this.showcaseSubject.add(this.showcaseVehicle.root);
        addContactShadow(isBike ? 1.85 : 2.35, isBike ? -1.45 : -2.25, isBike ? 1.25 : 2.05);
      }

      if (config.kind === 'squad') {
        this.showcaseTeammate = buildHumanCharacter({
          operatorId: config.teammateOperatorId,
          skinId: 'urban_ghost',
          implantId: 'optical_core',
          visorTintId: 'amber_gold',
          weaponId: 'mp5sd',
          weaponSkinId: config.weaponSkinId,
          backpackId: 'med_rig',
        });
        this.showcaseTeammate.root.position.set(0.86, 0, -0.35);
        this.showcaseTeammate.root.rotation.y = -0.22;
        this.showcaseSubject.add(this.showcaseTeammate.root);
        addContactShadow(0.86, -0.35, 0.74);
      }
    } else if (config.kind === 'pet') {
      const inspectPet = petKey !== 'none' ? petKey : 'dragon';
      this.showcasePet = buildCompanionPet3D(inspectPet);
      this.showcasePet.root.position.set(0, 0, 0);
      this.showcasePet.root.rotation.y = 0.35;
      this.showcaseSubject.add(this.showcasePet.root);
      addContactShadow(0, 0, 0.56);
    } else if (config.kind === 'weapon') {
      this.showcaseWeapon = buildWeapon3D(config.weaponId, config.weaponSkinId, config.weaponAttachments);
      this.showcaseWeapon.root.scale.setScalar(2.65);
      this.showcaseWeapon.root.position.set(0, 1.38, 0);
      this.showcaseWeapon.root.rotation.y = Math.PI * 0.42;
      this.showcaseSubject.add(this.showcaseWeapon.root);
    } else if (config.kind === 'implant') {
      this.showcaseImplantGroup = this.buildImplant3DModel(config.implantId || 'neural_reflex');
      this.showcaseImplantGroup.position.set(0, 1.36, 0);
      this.showcaseSubject.add(this.showcaseImplantGroup);
    } else if (config.kind === 'backpack') {
      this.showcaseBackpack = buildStandaloneBackpack3D(backpackKey);
      this.showcaseBackpack.root.position.set(0, 1.24, 0);
      this.showcaseSubject.add(this.showcaseBackpack.root);
    } else if (config.kind === 'vehicle') {
      this.showcaseVehicle = buildVehicle3D(config.vehicleId, config.vehicleSkinId);
      this.showcaseVehicle.root.position.set(0, 0, 0);
      this.showcaseVehicle.root.rotation.y = config.vehicleId === 'phantom_bike' ? -Math.PI * 0.72 : Math.PI * 0.28;
      this.showcaseSubject.add(this.showcaseVehicle.root);
      addContactShadow(0, 0, 2.35);
    }

    if (this.showcaseVehicle) {
      this.swapBaseVehScale = this.showcaseVehicle.root.scale.x || 1;
    } else {
      this.swapBaseVehScale = 1;
    }

    if (changedOp && this.showcaseOperator) {
      this.swapAnimProgress.operator = 0;
      const p = this.showcaseOperator.root.position;
      this.spawnSwapPulseRing(p.x, p.y, p.z, '#fde68a', 2.4);
    }
    if (changedPet && this.showcasePet) {
      this.swapAnimProgress.pet = 0;
      const p = this.showcasePet.root.position;
      this.spawnSwapPulseRing(p.x, p.y, p.z, '#38bdf8', 1.6);
    }
    if (changedVeh && this.showcaseVehicle) {
      this.swapAnimProgress.vehicle = 0;
      const p = this.showcaseVehicle.root.position;
      this.spawnSwapPulseRing(p.x, p.y, p.z, '#fde68a', 4.6);
    }
    if (changedWep && this.showcaseWeapon) {
      this.swapAnimProgress.weapon = 0;
      this.spawnSwapPulseRing(0, 0.02, 0, '#38bdf8', 2.0);
    }
    if (changedPack && this.showcaseBackpack) {
      this.swapAnimProgress.backpack = 0;
      this.spawnSwapPulseRing(0, 0.02, 0, '#38bdf8', 1.9);
    }
    if (changedImp && this.showcaseImplantGroup) {
      this.swapAnimProgress.implant = 0;
      const p = this.showcaseImplantGroup.position;
      this.spawnSwapPulseRing(p.x, 0.02, p.z, '#22d3ee', 1.8);
    }
  }

  private stepBiomeAmbient(timeSec: number, dt: number) {
    this.holoOrbitRings.forEach((ring, idx) => {
      ring.rotation.z = timeSec * (idx === 0 ? 0.28 : -0.45);
    });
    for (const st of this.skyTrafficMeshes) {
      st.mesh.position.x += st.speed * st.dir * dt;
      if (st.mesh.position.x > 180) st.mesh.position.x = -180;
      if (st.mesh.position.x < -180) st.mesh.position.x = 180;
    }
    for (const sp of this.smokePlumes) {
      sp.mesh.position.y = sp.baseY + Math.sin(timeSec * 0.45 + sp.phase) * 3.2;
      const sc = 1.0 + Math.sin(timeSec * 0.35 + sp.phase) * 0.14;
      sp.mesh.scale.setScalar(sc);
    }
    // Smooth natural flicker on World War burning fires & Indian Heritage diyas (never strobing)
    for (const fl of this.flickeringLights) {
      const wave =
        Math.sin(timeSec * fl.speed + fl.phase) * 0.14 +
        Math.sin(timeSec * fl.speed * 1.9 + fl.phase * 2.1) * 0.08;
      fl.light.intensity = fl.baseIntensity * (0.96 + wave);
    }
    // Serene drifting floating orbs on Magic World
    for (const orb of this.floatingOrbs) {
      orb.mesh.position.y = orb.baseY + Math.sin(timeSec * 1.35 + orb.phase) * 0.72;
      orb.mesh.position.x = orb.baseX + Math.cos(timeSec * 0.55 + orb.phase) * 0.55;
    }
    // Decay pooled dynamic combat lights smoothly
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      this.muzzleFlashLight.intensity = (this.muzzleFlashTimer / 0.065) * 24;
    }
    if (this.explosionFlashTimer > 0 && this.explosionFlashLight) {
      this.explosionFlashTimer = Math.max(0, this.explosionFlashTimer - dt);
      this.explosionFlashLight.intensity = (this.explosionFlashTimer / 0.38) * 78;
    }
  }

  /**
   * Renders the AAA Open-Stage Lobby & 360° Holographic Inspection Pedestal
   * using the dedicated 3-point studio lighting + overhead spotlight rig.
   */
  public renderShowcase(config: ShowcaseConfig, timeSec: number, dt: number) {
    const isUniversePreview = Boolean(config.previewUniverse);
    this.worldGroup.visible = !isUniversePreview;
    this.terraceGroup.visible = !isUniversePreview;
    this.showcaseGroup.visible = true;
    this.planeGroup.visible = false;
    this.extractBeacon.visible = false;
    if (this.playerRig) this.playerRig.root.visible = false;
    this.botRigs.forEach((r) => (r.root.visible = false));
    this.vehicleRigs.forEach((v) => (v.root.visible = false));

    if (this.skyMesh) this.skyMesh.visible = !isUniversePreview;
    this.rainMesh.visible = !isUniversePreview;
    this.rippleMesh.visible = !isUniversePreview;

    if (isUniversePreview !== this.previewUniverseActive) {
      this.previewUniverseActive = isUniversePreview;
      if (isUniversePreview) {
        this.scene.background = new THREE.Color('#060b16');
        this.scene.fog = new THREE.FogExp2('#060b16', 0.018);
      } else {
        const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
        this.scene.background = new THREE.Color(profile.fogColor);
        this.scene.fog = new THREE.FogExp2(profile.fogColor, profile.fogDensity);
      }
    }

    this.setShowcaseStudioMode(true, timeSec);
    this.updatePlayerShadowFrustum(TERRACE_POS.x, TERRACE_POS.z, timeSec);
    this.ensureShowcaseActors(config);

    // Dedicated 360° Holographic Inspection Pedestal in Preview Only Universe & for Weapons/Implants/Backpacks
    const showHoloPedestal =
      isUniversePreview || config.kind === 'weapon' || config.kind === 'implant' || config.kind === 'backpack';
    this.holoPedestalGroup.visible = showHoloPedestal;
    const subjectLift = showHoloPedestal ? 0.405 : 0;
    this.showcaseSubject.position.y = subjectLift;
    if (showHoloPedestal) {
      const pedestalScaleXZ = config.kind === 'vehicle' ? 2.15 : config.previewCombo ? 1.28 : 1.05;
      this.holoPedestalGroup.scale.set(pedestalScaleXZ, 1, pedestalScaleXZ);
      this.holoPedestalRings.forEach((r, i) => {
        r.rotation.z = timeSec * (i % 2 === 0 ? 0.65 : -0.92);
      });
      if (this.holoParticles) {
        this.holoParticles.rotation.y = timeSec * 0.38;
        this.holoParticles.position.y = Math.sin(timeSec * 1.4) * 0.08;
      }
      if (this.holoRimLight) {
        const tintColor =
          config.kind === 'implant'
            ? (IMPLANTS[config.implantId || 'neural_reflex']?.glowHex ?? '#38bdf8')
            : config.kind === 'backpack'
              ? (BACKPACKS[config.backpackId || 'tactical_pack']?.accentHex ?? '#38bdf8')
              : '#38bdf8';
        this.holoRimLight.color.set(tintColor);
      }
    }

    if (config.autoSpin) {
      this.autoSpinAccum += dt * 0.32;
    }

    const targetYaw = config.orbitYaw + this.autoSpinAccum;
    const targetPitch = Math.max(-0.34, Math.min(0.62, config.orbitPitch ?? 0.08));
    const targetZoom = Math.max(0.55, Math.min(1.65, config.zoomFactor ?? 1.0));
    const damp = Math.min(1, dt * 11);
    this.smoothOrbitYaw += (targetYaw - this.smoothOrbitYaw) * damp;
    this.smoothOpYaw += ((config.operatorYaw ?? targetYaw) - this.smoothOpYaw) * damp;
    this.smoothPetYaw += ((config.petYaw ?? 0.28) - this.smoothPetYaw) * damp;
    this.smoothVehYaw += ((config.vehicleYaw ?? Math.PI * 0.24) - this.smoothVehYaw) * damp;
    this.smoothWeaponYaw += ((config.weaponYaw ?? Math.PI * 0.42) - this.smoothWeaponYaw) * damp;
    this.smoothBackpackYaw += ((config.backpackYaw ?? Math.PI) - this.smoothBackpackYaw) * damp;
    this.smoothImplantYaw += ((config.implantYaw ?? 0) - this.smoothImplantYaw) * damp;
    this.smoothOrbitPitch += (targetPitch - this.smoothOrbitPitch) * damp;
    this.smoothZoom += (targetZoom - this.smoothZoom) * damp;

    // Step elastic pop-in scale springs on swap
    const swapKeys: ShowcaseObjectTarget[] = ['operator', 'pet', 'vehicle', 'weapon', 'backpack', 'implant'];
    for (const sk of swapKeys) {
      if (this.swapAnimProgress[sk] < 1) {
        this.swapAnimProgress[sk] = Math.min(1, this.swapAnimProgress[sk] + dt * 2.75);
      }
    }

    // Animate expanding ring burst particles
    for (let i = this.swapPulseRings.length - 1; i >= 0; i--) {
      const pr = this.swapPulseRings[i];
      pr.age += dt;
      const t = Math.min(1, pr.age / pr.maxAge);
      const sc = 0.7 + t * pr.maxScale;
      pr.mesh.scale.set(sc, sc, 1);
      (pr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      if (pr.age >= pr.maxAge) {
        this.showcaseSubject.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        (pr.mesh.material as THREE.Material).dispose();
        this.swapPulseRings.splice(i, 1);
      }
    }

    // Animate showcase hero & teammate
    const poseBase = {
      time: timeSec,
      phase: 'showcase' as const,
      speed: 0,
      grounded: true,
      vy: 0,
      crouching: false,
      ads: false,
      pitch: 0,
      recoil: 0,
      reloadProgress: 0,
      parachuteOpen: 0,
      parachuteSway: 0,
      alive: true,
      deathTimer: 0,
      hitFlash: 0,
      muzzleFlash: false,
      emote: config.emote,
    };

    // Keep the parent stage stationary so each 3D object rotates ONLY on its OWN independent Y axis!
    this.showcaseSubject.rotation.y = 0;

    if (this.showcaseOperator) {
      this.showcaseOperator.updatePose(poseBase);
      this.showcaseOperator.root.rotation.y = this.smoothOpYaw;
      this.showcaseOperator.root.scale.setScalar(computeSwapPopScale(this.swapAnimProgress.operator));
    }
    if (this.showcaseTeammate) {
      this.showcaseTeammate.updatePose({ ...poseBase, time: timeSec + 0.7, emote: 'none' });
    }
    if (this.showcasePet) {
      this.showcasePet.update(timeSec, 0, config.emote !== 'none' || config.kind === 'pet');
      this.showcasePet.root.rotation.y = this.smoothPetYaw;
      this.showcasePet.root.scale.setScalar(computeSwapPopScale(this.swapAnimProgress.pet));
    }
    if (this.showcaseVehicle) {
      this.showcaseVehicle.root.rotation.y = this.smoothVehYaw;
      this.showcaseVehicle.root.scale.setScalar(
        this.swapBaseVehScale * computeSwapPopScale(this.swapAnimProgress.vehicle),
      );
    }
    if (this.showcaseWeapon && !config.previewCombo) {
      this.showcaseWeapon.root.position.y = 1.38 + Math.sin(timeSec * 2.0) * 0.04;
      this.showcaseWeapon.root.rotation.y = this.smoothWeaponYaw;
      this.showcaseWeapon.root.scale.setScalar(2.65 * computeSwapPopScale(this.swapAnimProgress.weapon));
    }
    if (this.showcaseImplantGroup) {
      this.showcaseImplantGroup.position.y =
        (config.previewCombo ? 1.28 : 1.36) + Math.sin(timeSec * 2.4) * 0.06;
      this.showcaseImplantGroup.rotation.y = this.smoothImplantYaw + timeSec * 0.35;
      const baseImpScale = config.previewCombo ? 0.82 : 1.0;
      this.showcaseImplantGroup.scale.setScalar(
        baseImpScale * computeSwapPopScale(this.swapAnimProgress.implant),
      );
    }
    if (this.showcaseBackpack && !config.previewCombo) {
      this.showcaseBackpack.root.position.y = 1.24 + Math.sin(timeSec * 2.1) * 0.045;
      this.showcaseBackpack.root.rotation.y = this.smoothBackpackYaw;
      this.showcaseBackpack.root.scale.setScalar(computeSwapPopScale(this.swapAnimProgress.backpack));
    }

    const baseRadius = config.previewCombo
      ? config.kind === 'vehicle'
        ? 6.3
        : config.kind === 'pet'
          ? 3.85
          : 4.15
      : config.kind === 'vehicle'
        ? 6.8
        : config.kind === 'pet'
          ? 2.15
          : config.kind === 'backpack'
            ? 2.65
            : config.kind === 'implant'
              ? 3.05
              : config.kind === 'weapon'
                ? 3.15
                : config.kind === 'squad'
                  ? 4.75
                  : 4.05;
    const radius = baseRadius * this.smoothZoom;
    const lookHeight = config.previewCombo
      ? config.kind === 'vehicle'
        ? 0.96
        : 0.92
      : config.kind === 'vehicle'
        ? 0.92
        : config.kind === 'pet'
          ? 0.24
          : config.kind === 'backpack'
            ? 1.18
            : config.kind === 'weapon' || config.kind === 'implant'
              ? 1.24
              : 0.96;
    const focusX = TERRACE_POS.x;
    const focusY = TERRACE_POS.y + subjectLift + lookHeight;
    const focusZ = TERRACE_POS.z;

    // Camera stays fixed facing the front of the terrace — only zoom & gentle vertical pitch adjust!
    const cosP = Math.cos(this.smoothOrbitPitch);
    const camX = focusX;
    const camY = Math.max(TERRACE_POS.y + subjectLift + 0.34, focusY + Math.sin(this.smoothOrbitPitch) * radius);
    const camZ = focusZ + cosP * radius;

    this.camera.fov = 44;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(focusX, focusY, focusZ);

    if (!isUniversePreview) {
      this.stepRainAndRipples(TERRACE_POS.x, TERRACE_POS.y, TERRACE_POS.z, dt);
      this.stepBiomeAmbient(timeSec, dt);
    }
    this.renderCurrentFrame(timeSec);
  }

  /**
   * Synchronizes and renders the full 3D open-world combat simulation, vehicles, bots,
   * enterable doors, progressive bullet holes, volumetric blood, rain & ripples, and spherical camera.
   */
  public syncAndRenderWorld(sim: WorldSimState, remotePlayers: RemotePlayerRenderState[], dt: number) {
    if (this.previewUniverseActive) {
      this.previewUniverseActive = false;
      const profile = resolveLightingProfile(this.currentMapThemeId, this.timeOfDay);
      this.scene.background = new THREE.Color(profile.fogColor);
      this.scene.fog = new THREE.FogExp2(profile.fogColor, profile.fogDensity);
    }
    if (this.skyMesh) this.skyMesh.visible = true;
    this.rainMesh.visible = true;
    this.rippleMesh.visible = true;
    this.worldGroup.visible = true;
    this.terraceGroup.visible = false;
    this.showcaseGroup.visible = false;

    const p = sim.player;
    this.setShowcaseStudioMode(false, sim.elapsedTime);
    this.updatePlayerShadowFrustum(p.x, p.z, sim.elapsedTime);
    this.stepInteriorLighting(p.x, p.y, p.z, dt);
    const drivenVehicle = p.inVehicleId ? sim.vehicles.find((v) => v.id === p.inVehicleId) : undefined;
    const isDrivingCar = Boolean(p.phase === 'driving' && drivenVehicle && VEHICLES[drivenVehicle.specId].kind === 'car');
    const isRidingBike = Boolean(p.phase === 'driving' && drivenVehicle && VEHICLES[drivenVehicle.specId].kind === 'bike');

    // 1. Player Character Rig (ZERO skeleton overlap inside closed cars!)
    if (
      !this.playerRig ||
      this.playerRig.operatorId !== sim.operatorId ||
      this.playerRig.skinId !== sim.operatorSkinId ||
      this.playerRig.implantId !== sim.implantId ||
      this.playerRig.visorTintId !== sim.visorTintId
    ) {
      if (this.playerRig) {
        this.worldGroup.remove(this.playerRig.root);
        this.playerRig.dispose();
      }
      this.playerRig = buildHumanCharacter({
        operatorId: sim.operatorId,
        skinId: sim.operatorSkinId,
        implantId: sim.implantId,
        visorTintId: sim.visorTintId,
        weaponId: p.weaponId,
        weaponSkinId: sim.weaponSkinId,
        weaponAttachments: sim.weaponAttachments,
      });
      this.worldGroup.add(this.playerRig.root);
    }
    this.playerRig.setWeapon(p.weaponId, sim.weaponSkinId, sim.weaponAttachments);

    // Hide character inside closed cars, ADS, or First-Person Perspective (FPP) so ZERO head/skeleton clipping occurs!
    const enteringHide = p.vehicleEnterPhase === 'entering' && p.vehicleEnterTimer > 0.39;
    const isFppOnFoot = this.cameraMode === 'fpp' && p.phase === 'ground';
    const showPlayerMesh = p.phase !== 'plane' && !p.ads && !isDrivingCar && !enteringHide && !isFppOnFoot;
    this.playerRig.root.visible = showPlayerMesh;

    if (isRidingBike && drivenVehicle) {
      this.playerRig.root.position.set(drivenVehicle.x, drivenVehicle.y + 0.34, drivenVehicle.z);
      this.playerRig.root.rotation.set(drivenVehicle.pitch, drivenVehicle.yaw + Math.PI, -drivenVehicle.roll, 'YXZ');
    } else {
      this.playerRig.root.position.set(p.x, p.y, p.z);
      this.playerRig.root.rotation.set(0, p.yaw + Math.PI, 0, 'YXZ');
    }

    const weaponSpec = WEAPONS[p.weaponId];
    const reloadProgress = p.reloadTimer > 0 ? 1 - p.reloadTimer / weaponSpec.reloadTime : 0;
    this.playerRig.updatePose({
      time: sim.elapsedTime,
      phase: p.phase,
      speed: Math.hypot(p.vx, p.vz),
      grounded: p.grounded,
      vy: p.vy,
      crouching: p.crouching,
      prone: p.prone,
      ads: p.ads,
      pitch: p.pitch,
      recoil: p.recoilOffset,
      reloadProgress,
      parachuteOpen: p.parachuteOpenProgress,
      parachuteSway: p.parachuteSway,
      alive: p.hp > 0,
      deathTimer: 0,
      hitFlash: p.hitFlashTimer,
      muzzleFlash: p.fireCooldown > Math.max(0.02, 1 / weaponSpec.fireRate - 0.045),
      emote: p.activeEmote,
      specialPulse: p.specialActiveTimer,
      meleeTimer: p.meleeTimer,
      ridingBike: isRidingBike,
      bikeLean: drivenVehicle?.roll ?? 0,
    });

    // 1b. Faithful Small Companion Pet following smoothly beside the player on foot
    if (this.activePetId === 'none') {
      if (this.worldPetRig) {
        this.worldGroup.remove(this.worldPetRig.root);
        this.worldPetRig.dispose();
        this.worldPetRig = null;
      }
    } else {
      if (!this.worldPetRig || this.worldPetRig.petId !== this.activePetId) {
        if (this.worldPetRig) {
          this.worldGroup.remove(this.worldPetRig.root);
          this.worldPetRig.dispose();
        }
        this.worldPetRig = buildCompanionPet3D(this.activePetId);
        this.worldGroup.add(this.worldPetRig.root);
        this.worldPetInit = false;
      }
      const inCombatAim = p.ads || p.fireCooldown > 0;
      const showPet = p.phase === 'ground' && p.hp > 0 && !(this.cameraMode === 'fpp' && p.ads);
      this.worldPetRig.root.visible = showPet;
      if (showPet) {
        const sideX = Math.cos(p.yaw);
        const sideZ = -Math.sin(p.yaw);
        const backX = Math.sin(p.yaw);
        const backZ = Math.cos(p.yaw);
        // Duck gracefully back-left during ADS or active firing so the companion never obstructs aim or camera
        const offsetLeft = inCombatAim ? 1.48 : 1.05;
        const offsetBack = inCombatAim ? 2.15 : 0.88;
        const targetX = p.x - sideX * offsetLeft + backX * offsetBack;
        const targetZ = p.z - sideZ * offsetLeft + backZ * offsetBack;
        const targetY = Math.max(groundHeightAt(targetX, targetZ), p.y - 0.15);
        if (!this.worldPetInit || Math.hypot(this.worldPetPos.x - targetX, this.worldPetPos.z - targetZ) > 14) {
          this.worldPetPos.set(targetX, targetY, targetZ);
          this.worldPetInit = true;
        }
        const damp = 1 - Math.exp(-dt * (inCombatAim ? 7.2 : 5.2));
        const dx = targetX - this.worldPetPos.x;
        const dz = targetZ - this.worldPetPos.z;
        const petMoveDist = Math.hypot(dx, dz);
        this.worldPetPos.x += dx * damp;
        this.worldPetPos.z += dz * damp;
        this.worldPetPos.y += (targetY - this.worldPetPos.y) * damp;
        this.worldPetRig.root.position.copy(this.worldPetPos);
        const targetRotY = petMoveDist > 0.25 ? Math.atan2(dx, dz) : p.yaw + Math.PI;
        this.worldPetRig.root.rotation.y = targetRotY;
        this.worldPetRig.update(sim.elapsedTime, petMoveDist * 3.8, false);
      }
    }

    // 2. Heavy Military Transport Aircraft (spinning propellers + subtle banking flight feel) & Extraction Beacon
    this.planeGroup.visible = sim.plane.active;
    if (sim.plane.active) {
      this.planeGroup.position.set(sim.plane.x, sim.plane.y, sim.plane.z);
      this.planeGroup.rotation.set(0.025, sim.plane.yaw, Math.sin(sim.elapsedTime * 0.7) * 0.035);
      for (let pi = 0; pi < this.planePropellers.length; pi++) {
        this.planePropellers[pi].rotation.z += dt * (pi % 2 === 0 ? 34 : -34);
      }
    }

    this.extractBeacon.visible = sim.mission.stage === 3;
    if (this.extractBeacon.visible) {
      this.extractBeacon.position.set(
        sim.mission.extractX,
        groundHeightAt(sim.mission.extractX, sim.mission.extractZ),
        sim.mission.extractZ,
      );
      this.extractBeacon.rotation.y = sim.elapsedTime * 1.4;
    }

    // 3. Hinged Doors
    for (const door of sim.doors) {
      const pivot = this.doorPivots.get(door.id);
      if (pivot) pivot.rotation.y = door.currentYaw;
    }

    // 4. Vehicles (including Superbike lean + car door entry swing + toggleable headlights + progressive bullet damage!)
    const activeVehIds = new Set<string>();
    let drivenHeadlightPlaced = false;
    for (const v of sim.vehicles) {
      activeVehIds.add(v.id);
      let rig = this.vehicleRigs.get(v.id);
      if (!rig) {
        rig = buildVehicle3D(v.specId, v.skinId);
        this.vehicleRigs.set(v.id, rig);
        this.worldGroup.add(rig.root);
      }
      rig.root.visible = true;
      rig.root.position.set(v.x, v.y + v.suspensionCompression, v.z);
      rig.root.rotation.set(v.pitch, v.yaw, v.roll, 'YXZ');
      rig.updateVisuals({
        speed: v.speed,
        steerAngle: v.steerAngle,
        wheelSpin: v.wheelSpin,
        pitch: v.pitch,
        roll: v.roll,
        suspensionCompression: v.suspensionCompression,
        tireSquash: v.tireSquash,
        crashTimer: v.crashTimer,
        damagePct: v.damagePct,
        drifting: v.drifting,
        boosting: v.boosting,
        braking: v.braking,
        headlightsOn: v.headlightsOn,
        doorOpenProgress: v.doorOpenProgress,
      });

      if (
        this.vehicleHeadlightSpot &&
        this.qualityTier !== 'low' &&
        v.id === p.inVehicleId &&
        v.headlightsOn !== false
      ) {
        const fwdX = -Math.sin(v.yaw);
        const fwdZ = -Math.cos(v.yaw);
        this.vehicleHeadlightSpot.position.set(v.x + fwdX * 2.1, v.y + 0.95, v.z + fwdZ * 2.1);
        this.vehicleHeadlightSpot.target.position.set(v.x + fwdX * 24, v.y + 0.15, v.z + fwdZ * 24);
        this.vehicleHeadlightSpot.target.updateMatrixWorld();
        this.vehicleHeadlightSpot.intensity = v.specId === 'phantom_bike' ? 44 : 68;
        drivenHeadlightPlaced = true;
      }
    }
    if (this.vehicleHeadlightSpot && !drivenHeadlightPlaced) {
      this.vehicleHeadlightSpot.intensity = 0;
    }
    for (const [id, rig] of this.vehicleRigs) {
      if (!activeVehIds.has(id)) {
        this.worldGroup.remove(rig.root);
        rig.dispose();
        this.vehicleRigs.delete(id);
      }
    }

    // 5. Enemy Bots (stagger rig allocation on software WebGL to keep memory & frame budget smooth)
    const activeBotIds = new Set<string>();
    let newBotsCreatedThisFrame = 0;
    const maxNewBotsPerFrame = this.isSoftwareGl ? 2 : 24;
    for (const bot of sim.bots) {
      activeBotIds.add(bot.id);
      let rig = this.botRigs.get(bot.id);
      if (!rig) {
        if (newBotsCreatedThisFrame >= maxNewBotsPerFrame) continue;
        newBotsCreatedThisFrame += 1;
        rig = buildHumanCharacter({
          operatorId: bot.operatorId,
          skinId: bot.isAlly ? 'urban_ghost' : 'night_ops',
          weaponId: bot.weaponId,
          weaponSkinId: 'matte_carbon',
          isEnemy: !bot.isAlly,
        });
        if (bot.isAlly) {
          const allyRing = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.72, 24),
            new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
          );
          allyRing.rotation.x = -Math.PI / 2;
          allyRing.position.y = 0.05;
          rig.root.add(allyRing);
        }
        this.botRigs.set(bot.id, rig);
        this.worldGroup.add(rig.root);
      }
      rig.root.visible = true;
      rig.root.position.set(bot.x, bot.y, bot.z);
      rig.root.rotation.y = bot.yaw + Math.PI;
      rig.updatePose({
        time: sim.elapsedTime + bot.patrolAngle,
        phase: 'ground',
        speed: Math.hypot(bot.vx, bot.vz),
        grounded: true,
        vy: 0,
        crouching: false,
        ads: bot.alerted,
        pitch: 0,
        recoil: 0,
        reloadProgress: 0,
        parachuteOpen: 0,
        parachuteSway: 0,
        alive: bot.alive,
        deathTimer: bot.deathTimer,
        ragdollPitch: bot.ragdollPitch,
        ragdollRoll: bot.ragdollRoll,
        ragdollGrounded: bot.ragdollGrounded,
        hitFlash: bot.hitFlashTimer,
        muzzleFlash: bot.fireCooldown > 0.85,
      });
    }
    for (const [id, rig] of this.botRigs) {
      if (!activeBotIds.has(id)) {
        this.worldGroup.remove(rig.root);
        rig.dispose();
        this.botRigs.delete(id);
      }
    }

    // 6. Online Remote Players
    const activeRemoteIds = new Set<string>();
    for (const rp of remotePlayers) {
      activeRemoteIds.add(rp.id);
      let rig = this.remoteRigs.get(rp.id);
      if (!rig) {
        rig = buildHumanCharacter({
          operatorId: rp.operatorId,
          skinId: rp.skinId,
          weaponId: rp.weaponId,
          weaponSkinId: 'brushed_titanium',
        });
        this.remoteRigs.set(rp.id, rig);
        this.worldGroup.add(rig.root);
      }
      rig.root.visible = true;
      rig.root.position.set(rp.x, rp.y, rp.z);
      rig.root.rotation.y = rp.yaw + Math.PI;
      rig.updatePose({
        time: sim.elapsedTime,
        phase: rp.phase,
        speed: 4,
        grounded: true,
        vy: 0,
        crouching: false,
        ads: false,
        pitch: rp.pitch,
        recoil: 0,
        reloadProgress: rp.isReloading ? 0.5 : 0,
        parachuteOpen: 1,
        parachuteSway: 0,
        alive: rp.hp > 0,
        deathTimer: 0,
        hitFlash: 0,
        muzzleFlash: rp.isFiring,
      });
    }
    for (const [id, rig] of this.remoteRigs) {
      if (!activeRemoteIds.has(id)) {
        this.worldGroup.remove(rig.root);
        rig.dispose();
        this.remoteRigs.delete(id);
      }
    }

    // 7. Projectile Tracers
    const activeTracers = new Set<number>();
    for (const tr of sim.projectiles) {
      activeTracers.add(tr.id);
      let mesh = this.tracerLines.get(tr.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.04, 2.2),
          new THREE.MeshBasicMaterial({ color: tr.fromPlayer ? '#ffe082' : '#ff4d4d' }),
        );
        this.tracerLines.set(tr.id, mesh);
        this.worldGroup.add(mesh);
      }
      mesh.position.set(tr.x, tr.y, tr.z);
      mesh.lookAt(tr.x + tr.vx, tr.y + tr.vy, tr.z + tr.vz);
    }
    for (const [id, mesh] of this.tracerLines) {
      if (!activeTracers.has(id)) {
        this.worldGroup.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.tracerLines.delete(id);
      }
    }

    // 7b. Active 3D Thrown Grenades
    const activeGrenades = new Set<number>();
    for (const g of sim.grenades) {
      activeGrenades.add(g.id);
      let gMesh = this.grenadeMeshes.get(g.id);
      if (!gMesh) {
        const gSpec = GRENADES[g.grenadeId] || GRENADES.frag_m67;
        gMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({
            color: '#22262e',
            emissive: new THREE.Color(gSpec.colorHex),
            emissiveIntensity: 2.4,
            roughness: 0.3,
            metalness: 0.8,
          }),
        );
        this.grenadeMeshes.set(g.id, gMesh);
        this.worldGroup.add(gMesh);
      }
      gMesh.position.set(g.x, g.y, g.z);
      gMesh.rotation.x += dt * 9;
      gMesh.rotation.z += dt * 7;
    }
    for (const [id, mesh] of this.grenadeMeshes) {
      if (!activeGrenades.has(id)) {
        this.worldGroup.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.grenadeMeshes.delete(id);
      }
    }

    // 7c. 3D Loot Crates with Color-Coded Rarity Beams
    const activeLootIds = new Set<string>();
    const rarityHex: Record<string, string> = {
      common: '#cbd5e1',
      rare: '#38bdf8',
      epic: '#c084fc',
      legendary: '#f59e0b',
    };
    for (const item of sim.loot) {
      if (item.collected) continue;
      activeLootIds.add(item.id);
      let grp = this.lootMeshes.get(item.id);
      if (!grp) {
        grp = new THREE.Group();
        const col = rarityHex[item.rarity] || '#38bdf8';
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.36, 0.44),
          new THREE.MeshStandardMaterial({
            color: '#1e293b',
            roughness: 0.38,
            metalness: 0.72,
            emissive: new THREE.Color(col),
            emissiveIntensity: 0.35,
          }),
        );
        crate.position.y = 0.22;
        grp.add(crate);

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.16, 4.6, 8, 1, true),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.26,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        beam.position.y = 2.4;
        grp.add(beam);
        this.lootMeshes.set(item.id, grp);
        this.worldGroup.add(grp);
      }
      grp.position.set(item.x, item.y + Math.sin(sim.elapsedTime * 2.4 + item.x) * 0.06, item.z);
      grp.rotation.y = sim.elapsedTime * 1.1;
    }
    for (const [id, grp] of this.lootMeshes) {
      if (!activeLootIds.has(id)) {
        this.worldGroup.remove(grp);
        this.clearGroup(grp);
        this.lootMeshes.delete(id);
      }
    }

    // 7d. 3D Tactical Ping Beacons
    const activePingIds = new Set<number>();
    for (const ping of sim.pings) {
      activePingIds.add(ping.id);
      let grp = this.pingMeshes.get(ping.id);
      if (!grp) {
        grp = new THREE.Group();
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 22, 8, 1, true),
          new THREE.MeshBasicMaterial({
            color: ping.colorHex,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        pillar.position.y = 11;
        grp.add(pillar);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.88, 24),
          new THREE.MeshBasicMaterial({
            color: ping.colorHex,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.12;
        grp.add(ring);
        this.pingMeshes.set(ping.id, grp);
        this.worldGroup.add(grp);
      }
      grp.position.set(ping.x, ping.y, ping.z);
      const pulse = 1 + Math.sin(sim.elapsedTime * 7.0) * 0.16;
      grp.scale.set(pulse, 1, pulse);
    }
    for (const [id, grp] of this.pingMeshes) {
      if (!activePingIds.has(id)) {
        this.worldGroup.remove(grp);
        this.clearGroup(grp);
        this.pingMeshes.delete(id);
      }
    }

    // 7e. Shrinking Safe Zone Translucent Energy Perimeter
    if (sim.safeZone.shrinkRate > 0) {
      if (!this.safeZoneRing) {
        this.safeZoneRing = new THREE.Mesh(
          new THREE.CylinderGeometry(1, 1, 56, 48, 1, true),
          new THREE.MeshBasicMaterial({
            color: '#38bdf8',
            transparent: true,
            opacity: 0.11,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        this.worldGroup.add(this.safeZoneRing);
      }
      this.safeZoneRing.visible = true;
      this.safeZoneRing.position.set(sim.safeZone.centerX, 24, sim.safeZone.centerZ);
      this.safeZoneRing.scale.set(sim.safeZone.currentRadius, 1, sim.safeZone.currentRadius);
    } else if (this.safeZoneRing) {
      this.safeZoneRing.visible = false;
    }

    // 8. TRUE FREE 3D SPHERICAL THIRD-PERSON / FIRST-PERSON & ADS OPTICAL CAMERA
    const eyeY = p.y + (p.prone ? 0.62 : p.crouching ? 1.15 : 1.56);
    const cosPitch = Math.cos(p.pitch);
    const lookDirX = -Math.sin(p.yaw) * cosPitch;
    const lookDirY = Math.sin(p.pitch);
    const lookDirZ = -Math.cos(p.yaw) * cosPitch;
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    let desiredFov = this.fovBase;
    if (p.ads && p.phase === 'ground') {
      const zoom = weaponSpec.scopeZooms[p.scopeZoomIndex] || 2.0;
      desiredFov = Math.max(11, this.fovBase / zoom);
      // Subtle sniper/scope breathing sway
      const breathX = Math.sin(sim.elapsedTime * 1.9) * 0.014;
      const breathY = Math.cos(sim.elapsedTime * 1.45) * 0.012;
      this.camPos.set(p.x + lookDirX * 0.3, eyeY, p.z + lookDirZ * 0.3);
      this.camLook.set(
        p.x + (lookDirX + breathX * 0.15) * 60,
        eyeY + (lookDirY + breathY * 0.15) * 60,
        p.z + lookDirZ * 60,
      );
    } else if (p.phase === 'plane') {
      // Dramatic rear-3/4 elevated chase view showcasing swept wings, 4 spinning engines, cockpit & open cargo ramp
      const sinY = Math.sin(sim.plane.yaw);
      const cosY = Math.cos(sim.plane.yaw);
      const sideX = cosY;
      const sideZ = -sinY;
      this.camPos.set(
        sim.plane.x - sinY * 20.5 + sideX * 13.5,
        sim.plane.y + 6.4,
        sim.plane.z - cosY * 20.5 + sideZ * 13.5,
      );
      this.camLook.set(sim.plane.x + sinY * 3.0, sim.plane.y + 0.5, sim.plane.z + cosY * 3.0);
    } else if (p.phase === 'driving') {
      const backX = Math.sin(p.yaw) * 7.8;
      const backZ = Math.cos(p.yaw) * 7.8;
      const resolved = resolveThirdPersonCameraPos(
        p.x,
        p.y + 1.55,
        p.z,
        p.x + backX,
        p.y + 3.2,
        p.z + backZ,
        this.obstaclesList,
        0.55,
      );
      this.tmpCamTarget.set(resolved.x, resolved.y, resolved.z);
      this.camPos.lerp(this.tmpCamTarget, Math.min(1, dt * 8));
      this.camLook.set(p.x - Math.sin(p.yaw) * 14, p.y + 1.2, p.z - Math.cos(p.yaw) * 14);
    } else if (this.cameraMode === 'fpp' && p.phase === 'ground') {
      desiredFov = Math.min(78, this.fovBase + 10);
      this.camPos.set(p.x + lookDirX * 0.18, eyeY + 0.04, p.z + lookDirZ * 0.18);
      this.camLook.set(p.x + lookDirX * 48, eyeY + lookDirY * 48, p.z + lookDirZ * 48);
    } else {
      const dist = p.phase === 'parachute' || p.phase === 'skydive' ? 7.2 : 4.0;
      const shoulder = p.phase === 'ground' ? 0.42 : 0;
      const desiredX = p.x - lookDirX * dist + rightX * shoulder;
      const desiredY = Math.max(groundHeightAt(p.x, p.z) + 0.5, eyeY + 0.32 - lookDirY * dist);
      const desiredZ = p.z - lookDirZ * dist + rightZ * shoulder;
      const resolved =
        p.phase === 'ground'
          ? resolveThirdPersonCameraPos(p.x, eyeY, p.z, desiredX, desiredY, desiredZ, this.obstaclesList, 0.42)
          : { x: desiredX, y: desiredY, z: desiredZ, clipped: false };
      this.tmpCamTarget.set(resolved.x, resolved.y, resolved.z);
      this.camPos.lerp(this.tmpCamTarget, Math.min(1, dt * (resolved.clipped ? 26 : 16)));
      // Converge camera look-target strictly onto the exact bullet aim ray so center crosshair matches shots!
      this.camLook.set(p.x + lookDirX * 26, eyeY + lookDirY * 26, p.z + lookDirZ * 26);
    }

    // Subtle micro camera shake on gunfire / impacts
    if (sim.cameraTrauma > 0.01) {
      const shake = sim.cameraTrauma * sim.cameraTrauma * 0.14;
      this.camPos.x += Math.sin(sim.elapsedTime * 68) * shake;
      this.camPos.y += Math.cos(sim.elapsedTime * 74) * shake;
    }

    this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 14);
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.stepParticles(dt);
    this.stepRainAndRipples(p.x, p.y, p.z, dt);
    this.stepBiomeAmbient(sim.elapsedTime, dt);
    this.renderCurrentFrame(sim.elapsedTime);
  }

  public resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
  }

  public dispose() {
    clearSkinBundleCache();
    this.playerRig?.dispose();
    this.botRigs.forEach((r) => r.dispose());
    this.remoteRigs.forEach((r) => r.dispose());
    this.vehicleRigs.forEach((v) => v.dispose());
    this.showcaseOperator?.dispose();
    this.showcaseTeammate?.dispose();
    this.showcaseWeapon?.dispose();
    this.showcaseVehicle?.dispose();
    this.showcasePet?.dispose();
    this.worldPetRig?.dispose();
    this.tracerLines.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.tracerLines.clear();
    this.grenadeMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.grenadeMeshes.clear();
    this.lootMeshes.forEach((grp) => this.clearGroup(grp));
    this.lootMeshes.clear();
    this.pingMeshes.forEach((grp) => this.clearGroup(grp));
    this.pingMeshes.clear();
    if (this.safeZoneRing) {
      this.worldGroup.remove(this.safeZoneRing);
      this.safeZoneRing.geometry.dispose();
      (this.safeZoneRing.material as THREE.Material).dispose();
      this.safeZoneRing = null;
    }
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh, sw.dome);
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
      sw.dome.geometry.dispose();
      (sw.dome.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    this.clearGroup(this.biomeGroup);
    this.clearGroup(this.bloodPoolGroup);
    this.clearGroup(this.bulletHoleGroup);
    this.clearGroup(this.terraceGroup);
    this.clearGroup(this.holoPedestalGroup);
    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh.geometry.dispose();
      (this.skyMesh.material as THREE.Material).dispose();
      this.skyMesh = null;
    }
    this.rainMesh.geometry.dispose();
    (this.rainMesh.material as THREE.Material).dispose();
    this.rippleMesh.geometry.dispose();
    (this.rippleMesh.material as THREE.Material).dispose();
    this.bloodMesh.geometry.dispose();
    (this.bloodMesh.material as THREE.Material).dispose();
    this.shellMesh.geometry.dispose();
    (this.shellMesh.material as THREE.Material).dispose();
    this.sparkMesh.geometry.dispose();
    (this.sparkMesh.material as THREE.Material).dispose();
    this.composer?.dispose();
    this.groundTex?.dispose();
    this.wallTex?.dispose();
    this.roadTex?.dispose();
    this.contactShadowTex?.dispose();
    this.bloodSplatterTex?.dispose();
    this.bulletHoleMetalTex?.dispose();
    this.bulletHoleConcreteTex?.dispose();
    this.skyTex?.dispose();
    this.envRT?.dispose();
    this.pmremGenerator?.dispose();
    this.renderer.dispose();
  }
}
