import * as THREE from 'three';
import type { MapThemeId } from '@/lib/world/types';
import { groundHeightAt } from '@/lib/world/physics';
import { createTokyoNeonSignTexture } from './proceduralTextures';
import { createCityFacadeTexture } from './textures';

export interface SkyTrafficEntry {
  mesh: THREE.Mesh;
  speed: number;
  baseZ: number;
  dir: number;
}

export interface SmokePlumeEntry {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface FlickeringLightEntry {
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
  speed: number;
}

export interface BiomeLandmarksContext {
  mapThemeId: MapThemeId;
  biomeGroup: THREE.Group;
  isSoftwareGl: boolean;
  isTouchPhone: boolean;
  skyTrafficMeshes: SkyTrafficEntry[];
  smokePlumes: SmokePlumeEntry[];
  flickeringLights: FlickeringLightEntry[];
}

function buildCyberWindowTex(accentA: string, accentB: string): THREE.CanvasTexture | null {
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
}

function buildNeonBillboardTex(
  title: string,
  sub: string,
  colA: string,
  colB: string,
): THREE.CanvasTexture | null {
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
  ctx.strokeStyle = colB;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 216);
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
}

function buildSandstoneFacadeTex(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} | null {
  if (typeof document === 'undefined') return null;

  const diff = document.createElement('canvas');
  diff.width = 512;
  diff.height = 256;
  const ctx = diff.getContext('2d');

  const emit = document.createElement('canvas');
  emit.width = 512;
  emit.height = 256;
  const eCtx = emit.getContext('2d');
  if (!ctx || !eCtx) return null;

  // Warm Jaipur pink-terracotta sandstone base
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#d88c66');
  grad.addColorStop(0.55, '#c47450');
  grad.addColorStop(1, '#9d5538');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 256);

  // Subtle horizontal ashlar stone courses
  ctx.strokeStyle = 'rgba(72, 34, 18, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  // Carved horizontal sandstone frieze bands
  ctx.fillStyle = '#f2d3b1';
  ctx.fillRect(0, 12, 512, 8);
  ctx.fillRect(0, 122, 512, 10);
  ctx.fillRect(0, 232, 512, 10);

  // Two tiers of scalloped Mughal jharokha arched niches with warm candlelit glow
  for (const rowY of [42, 152]) {
    for (let col = 0; col < 8; col++) {
      const cx = col * 64 + 32;
      const archW = 28;
      const archH = 54;
      const lit = (col + (rowY === 42 ? 0 : 1)) % 3 !== 0;

      // Pale sandstone arch surround
      ctx.fillStyle = '#f0cba6';
      ctx.beginPath();
      ctx.arc(cx, rowY + 14, archW * 0.56, Math.PI, 0);
      ctx.lineTo(cx + archW * 0.56, rowY + archH);
      ctx.lineTo(cx - archW * 0.56, rowY + archH);
      ctx.closePath();
      ctx.fill();

      // Recessed dark/warm window arch interior
      ctx.fillStyle = lit ? '#ffbe6b' : '#2d1a14';
      ctx.beginPath();
      ctx.arc(cx, rowY + 15, archW * 0.42, Math.PI, 0);
      ctx.lineTo(cx + archW * 0.42, rowY + archH - 4);
      ctx.lineTo(cx - archW * 0.42, rowY + archH - 4);
      ctx.closePath();
      ctx.fill();

      // Lattice jali crossbars
      ctx.strokeStyle = 'rgba(66, 30, 18, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, rowY + 8);
      ctx.lineTo(cx, rowY + archH - 4);
      ctx.moveTo(cx - archW * 0.42, rowY + 30);
      ctx.lineTo(cx + archW * 0.42, rowY + 30);
      ctx.stroke();

      if (lit) {
        const glow = eCtx.createRadialGradient(cx, rowY + 28, 2, cx, rowY + 28, 24);
        glow.addColorStop(0, '#ffd480');
        glow.addColorStop(1, '#5e2c0c');
        eCtx.fillStyle = glow;
        eCtx.beginPath();
        eCtx.arc(cx, rowY + 15, archW * 0.42, Math.PI, 0);
        eCtx.lineTo(cx + archW * 0.42, rowY + archH - 4);
        eCtx.lineTo(cx - archW * 0.42, rowY + archH - 4);
        eCtx.closePath();
        eCtx.fill();
      }
    }
  }

  const map = new THREE.CanvasTexture(diff);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emit);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

/**
 * Builds biome-specific horizon landmarks and returns newly allocated canvas
 * textures so the caller can dispose them cleanly on map switches (zero leaks).
 */
export function buildBiomeLandmarks(ctx: BiomeLandmarksContext): THREE.CanvasTexture[] {
  const {
    mapThemeId,
    biomeGroup,
    isSoftwareGl,
    isTouchPhone,
    skyTrafficMeshes,
    smokePlumes,
    flickeringLights,
  } = ctx;
  const ownedTextures: THREE.CanvasTexture[] = [];

  if (mapThemeId === 'tokyo') {
    const facadeCoolTex = typeof document !== 'undefined' ? createCityFacadeTexture(false) : null;
    const facadeWarmTex = typeof document !== 'undefined' ? createCityFacadeTexture(true) : null;
    if (facadeCoolTex) {
      facadeCoolTex.repeat.set(2, 5);
      ownedTextures.push(facadeCoolTex);
    }
    if (facadeWarmTex) {
      facadeWarmTex.repeat.set(2, 5);
      ownedTextures.push(facadeWarmTex);
    }
    const neonSpecs: Array<[string, string, string]> = [
      ['東京夜', '#ff3b7f', '#1a0a16'],
      ['ネオン', '#22e3ff', '#071824'],
      ['鉄の王', '#fbbf24', '#1b1407'],
      ['新宿街', '#a78bfa', '#130c24'],
    ];
    const tokyoNeonTextures = neonSpecs
      .map(([lbl, accent, bg]) => createTokyoNeonSignTexture(lbl, accent, bg))
      .filter((t): t is THREE.CanvasTexture => t !== null);
    ownedTextures.push(...tokyoNeonTextures);

    const towerMatCool = new THREE.MeshStandardMaterial({
      color: '#b8c8dc',
      map: facadeCoolTex,
      emissive: new THREE.Color('#8ec5ff'),
      emissiveMap: facadeCoolTex,
      emissiveIntensity: 0.58,
      roughness: 0.28,
      metalness: 0.62,
    });
    const towerMatWarm = new THREE.MeshStandardMaterial({
      color: '#cad4df',
      map: facadeWarmTex,
      emissive: new THREE.Color('#ffd39b'),
      emissiveMap: facadeWarmTex,
      emissiveIntensity: 0.62,
      roughness: 0.30,
      metalness: 0.58,
    });
    const crownAccentA = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.45,
    });
    const crownAccentB = new THREE.MeshStandardMaterial({
      color: '#fda4af',
      emissive: new THREE.Color('#ff3b7f'),
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.45,
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#ff4d4d',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const spireMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.85,
      roughness: 0.3,
    });

    const skyline: Array<[number, number, number, number, number]> = [
      [-94, -134, 20, 88, 18],
      [-64, -148, 22, 114, 20],
      [-30, -162, 24, 146, 22],
      [4, -172, 26, 158, 22],
      [40, -160, 22, 130, 20],
      [74, -146, 22, 108, 18],
      [108, -130, 18, 84, 18],
    ];

    skyline.forEach(([x, z, w, h, d], idx) => {
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        idx % 2 === 0 ? towerMatCool : towerMatWarm,
      );
      bldg.position.set(x, h / 2 - 2, z);
      biomeGroup.add(bldg);

      const neonTex =
        tokyoNeonTextures.length > 0 ? tokyoNeonTextures[idx % tokyoNeonTextures.length] : null;
      const bladeMat = neonTex
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: neonTex,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: neonTex,
            emissiveIntensity: 1.35,
            roughness: 0.22,
            metalness: 0.15,
          })
        : idx % 2 === 0
          ? crownAccentA
          : crownAccentB;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(3.8, h * 0.34, 0.9), bladeMat);
      blade.position.set(
        x + (idx % 2 === 0 ? w * 0.56 : -w * 0.56),
        h * 0.48,
        z + d * 0.42,
      );
      biomeGroup.add(blade);

      const rooftopCrown = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.9, 1.15, d + 0.9),
        idx % 2 === 0 ? crownAccentA : crownAccentB,
      );
      rooftopCrown.position.set(x, h - 2.1, z);
      biomeGroup.add(rooftopCrown);

      const spireH = 10 + (idx % 3) * 5;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, spireH, 6), spireMat);
      spire.position.set(x, h - 1.5 + spireH * 0.5, z);
      biomeGroup.add(spire);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), beaconMat);
      beacon.position.set(x, h - 1.5 + spireH + 0.3, z);
      biomeGroup.add(beacon);
    });

    // Vermilion Torii Gate framing Central Avenue
    const toriiMat = new THREE.MeshStandardMaterial({
      color: '#c81e1e',
      roughness: 0.36,
      metalness: 0.14,
    });
    const toriiDarkMat = new THREE.MeshStandardMaterial({
      color: '#1b1d24',
      roughness: 0.42,
      metalness: 0.38,
    });
    const leftBase = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.0, 1.8, 12), toriiDarkMat);
    leftBase.position.set(-10.5, 0.9, -36);
    const rightBase = leftBase.clone();
    rightBase.position.x = 10.5;
    const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 13.5, 12), toriiMat);
    leftP.position.set(-10.5, 6.75, -36);
    const rightP = leftP.clone();
    rightP.position.x = 10.5;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(27.2, 1.35, 1.9), toriiMat);
    lintel.position.set(0, 13.0, -36);
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.72, 2.35), toriiDarkMat);
    kasagi.position.set(0, 13.92, -36);
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.85, 1.1), toriiMat);
    subBar.position.set(0, 10.3, -36);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.4, 0.35),
      new THREE.MeshStandardMaterial({
        color: '#1f2937',
        emissive: new THREE.Color('#f5b027'),
        emissiveIntensity: 0.28,
        roughness: 0.32,
        metalness: 0.65,
      }),
    );
    plaque.position.set(0, 11.7, -35.8);
    biomeGroup.add(leftBase, rightBase, leftP, rightP, lintel, kasagi, subBar, plaque);

    // Avenue Streetlamps + hanging izakaya paper lanterns
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#1e2633',
      metalness: 0.78,
      roughness: 0.34,
    });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: '#fff4d6',
      emissive: new THREE.Color('#ffbe6b'),
      emissiveIntensity: 1.65,
      roughness: 0.18,
    });
    for (const lz of [18, -18, -42, -66]) {
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8), poleMat);
        pole.position.set(side * 9.8, 3.8, lz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), poleMat);
        arm.position.set(side * 8.9, 7.55, lz);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.42), lampGlowMat);
        head.position.set(side * 8.05, 7.42, lz);
        biomeGroup.add(pole, arm, head);
      }
    }
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 0.78,
      roughness: 0.4,
    });
    for (const lz of [-28, -46, -64]) {
      for (const side of [-1, 1]) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 10), lanternMat);
        lantern.scale.set(0.85, 1.25, 0.85);
        lantern.position.set(side * 9.5, 6.4, lz);
        biomeGroup.add(lantern);
      }
    }
  } else if (mapThemeId === 'cyberpunk') {
    // CYBERPUNK 2099: Stepped arcology megatowers, holographic billboards, vertical cyber sign blades,
    // cable-stayed sky-bridges with under-deck glow strips, boulevard chevron runners & mag-lev traffic
    const winTexCyan = buildCyberWindowTex('#22d3ee', '#f472b6');
    const winTexGold = buildCyberWindowTex('#38bdf8', '#f59e0b');
    if (winTexCyan) ownedTextures.push(winTexCyan);
    if (winTexGold) ownedTextures.push(winTexGold);

    const bladeSigns: Array<[string, string, string]> = [
      ['APEX', '#22e3ff', '#071824'],
      ['2099', '#f472b6', '#1e0918'],
      ['CORE', '#fbbf24', '#1d1407'],
      ['ZERO', '#a78bfa', '#130b24'],
    ];
    const bladeTextures = bladeSigns
      .map(([lbl, accent, bg]) => createTokyoNeonSignTexture(lbl, accent, bg))
      .filter((t): t is THREE.CanvasTexture => t !== null);
    ownedTextures.push(...bladeTextures);

    const arcologyMatA = new THREE.MeshStandardMaterial({
      color: '#1b2438',
      map: winTexCyan,
      emissive: new THREE.Color('#22d3ee'),
      emissiveMap: winTexCyan,
      emissiveIntensity: 0.78,
      roughness: 0.24,
      metalness: 0.80,
    });
    const arcologyMatB = new THREE.MeshStandardMaterial({
      color: '#20263b',
      map: winTexGold,
      emissive: new THREE.Color('#f472b6'),
      emissiveMap: winTexGold,
      emissiveIntensity: 0.68,
      roughness: 0.26,
      metalness: 0.78,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: '#232c42',
      roughness: 0.28,
      metalness: 0.86,
    });
    const cyanTrim = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#00e5ff'),
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.55,
    });
    const magentaTrim = new THREE.MeshStandardMaterial({
      color: '#f472b6',
      emissive: new THREE.Color('#ec4899'),
      emissiveIntensity: 1.45,
      roughness: 0.18,
      metalness: 0.55,
    });
    const amberTrim = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.18,
      roughness: 0.22,
      metalness: 0.6,
    });
    const aviationRedMat = new THREE.MeshStandardMaterial({
      color: '#ff4d4d',
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });

    // Rain-slicked clearcoat central cyber boulevard + glowing lane runner strips
    const wetRoadMat =
      isTouchPhone || isSoftwareGl
        ? new THREE.MeshStandardMaterial({
            color: '#121826',
            roughness: 0.18,
            metalness: 0.42,
          })
        : new THREE.MeshPhysicalMaterial({
            color: '#121826',
            roughness: 0.12,
            metalness: 0.36,
            clearcoat: 0.94,
            clearcoatRoughness: 0.08,
          });
    const wetBoulevard = new THREE.Mesh(new THREE.PlaneGeometry(18, 220), wetRoadMat);
    wetBoulevard.rotation.x = -Math.PI / 2;
    wetBoulevard.position.set(0, groundHeightAt(0, -10) + 0.04, -10);
    wetBoulevard.receiveShadow = true;
    biomeGroup.add(wetBoulevard);

    // Side-lane holographic curb runners flanking Central Avenue
    for (const side of [-1, 1]) {
      const curbGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.08, 175),
        side < 0 ? cyanTrim : magentaTrim,
      );
      curbGlow.position.set(side * 8.65, groundHeightAt(side * 8.65, -24) + 0.07, -24);
      biomeGroup.add(curbGlow);
    }
    for (let cz = 18; cz >= -96; cz -= 14) {
      const gy = groundHeightAt(0, cz);
      const laneMarker = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.05, 5.2),
        cz % 28 === 0 ? cyanTrim : amberTrim,
      );
      laneMarker.position.set(0, gy + 0.06, cz);
      biomeGroup.add(laneMarker);
    }

    // Stepped Megacity Arcology Towers with glowing vertical sign blades & aviation beacons
    const arcologies: Array<[number, number, number, number, boolean]> = [
      [0, -172, 64, 156, true],
      [-94, -142, 46, 118, false],
      [94, -142, 46, 118, true],
      [-48, -160, 32, 134, false],
      [48, -160, 32, 134, true],
      [-128, -96, 36, 98, true],
      [128, -96, 36, 98, false],
    ];
    arcologies.forEach(([ax, az, baseW, totalH, useCyan], idx) => {
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const frac = 1 - s * 0.2;
        const h = totalH / steps;
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(baseW * frac, h, baseW * frac * 0.78),
          useCyan ? arcologyMatA : arcologyMatB,
        );
        tier.position.set(ax, s * h + h / 2 - 2, az);
        biomeGroup.add(tier);

        const archBand = new THREE.Mesh(
          new THREE.BoxGeometry(baseW * frac + 1.2, 1.0, baseW * frac * 0.78 + 1.2),
          s % 2 === 0 ? (useCyan ? cyanTrim : magentaTrim) : darkSteelMat,
        );
        archBand.position.set(ax, (s + 1) * h - 2.4, az);
        biomeGroup.add(archBand);
      }

      // Tall vertical glowing blade sign mounted beside lower tiers
      if (idx > 0 && bladeTextures.length > 0) {
        const bTex = bladeTextures[idx % bladeTextures.length];
        const bBladeMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: bTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: bTex,
          emissiveIntensity: 1.35,
          roughness: 0.2,
          metalness: 0.15,
        });
        const blade = new THREE.Mesh(new THREE.BoxGeometry(4.4, totalH * 0.34, 1.1), bBladeMat);
        blade.position.set(
          ax + (ax < 0 ? baseW * 0.56 : -baseW * 0.56),
          totalH * 0.42,
          az + baseW * 0.38,
        );
        biomeGroup.add(blade);
      }

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.4, 24, 8), darkSteelMat);
      spire.position.set(ax, totalH + 9, az);
      biomeGroup.add(spire);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 8, 8),
        idx % 2 === 0 ? aviationRedMat : useCyan ? cyanTrim : magentaTrim,
      );
      beacon.position.set(ax, totalH + 21, az);
      biomeGroup.add(beacon);
    });

    // Holographic Megacity Billboards
    const billboards: Array<[number, number, number, string, string, string, string]> = [
      [-32, 22, -62, 'NEO-KINETIC', 'SECTOR 09 · ONLINE', '#22d3ee', '#f472b6'],
      [32, 24, -76, 'HYPER-GRID', 'IRON REGIME 2099', '#f472b6', '#fbbf24'],
      [0, 34, -124, 'APEX CORE', 'CYBERNETIC ARENA', '#38bdf8', '#e2e8f0'],
    ];
    for (const [bx, by, bz, t1, t2, c1, c2] of billboards) {
      const bTex = buildNeonBillboardTex(t1, t2, c1, c2);
      if (bTex) ownedTextures.push(bTex);
      const bMat = new THREE.MeshBasicMaterial({
        map: bTex,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), bMat);
      screen.position.set(bx, by, bz);
      biomeGroup.add(screen);
    }

    // Elevated cable-stayed neon sky-bridges with illuminated under-deck & angled stays
    for (const bz of [-46, -96]) {
      const deckY = bz === -46 ? 16.5 : 23.0;
      const trimMat = bz === -46 ? cyanTrim : magentaTrim;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(66, 2.4, 6.2), darkSteelMat);
      bridge.position.set(0, deckY, bz);
      biomeGroup.add(bridge);

      const railTrim = new THREE.Mesh(new THREE.BoxGeometry(66.5, 0.44, 6.5), trimMat);
      railTrim.position.set(0, deckY + 1.4, bz);
      const underGlow = new THREE.Mesh(new THREE.BoxGeometry(62, 0.25, 1.4), trimMat);
      underGlow.position.set(0, deckY - 1.32, bz);
      biomeGroup.add(railTrim, underGlow);

      for (const px of [-26, 26]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.2, deckY + 14, 5.0), darkSteelMat);
        pylon.position.set(px, (deckY + 14) * 0.5 - 1, bz);
        const pylonCap = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), trimMat);
        pylonCap.position.set(px, deckY + 13.4, bz);
        biomeGroup.add(pylon, pylonCap);

        if (!isTouchPhone && !isSoftwareGl) {
          for (const span of [8, 16]) {
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, span + 6, 4), darkSteelMat);
            const dir = px < 0 ? 1 : -1;
            cable.position.set(px + dir * (span * 0.55), deckY + 6.5, bz + 2.4);
            cable.rotation.z = dir * 0.62;
            biomeGroup.add(cable);
          }
        }
      }
    }

    // Cyber streetlamps lining the wet boulevard
    for (const lz of [-55, -35, -5, 18]) {
      for (const lx of [-11.5, 11.5]) {
        const gy = groundHeightAt(lx, lz);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.4, 8), darkSteelMat);
        pole.position.set(lx, gy + 3.2, lz);
        const lampBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.18, 0.34),
          lx < 0 ? cyanTrim : magentaTrim,
        );
        lampBar.position.set(lx + (lx < 0 ? 0.78 : -0.78), gy + 6.3, lz);
        biomeGroup.add(pole, lampBar);
      }
    }

    // Mag-Lev Sky-Traffic Shuttles (lighter count on touch phones)
    const shuttleCount = isSoftwareGl ? 8 : isTouchPhone ? 10 : 18;
    for (let t = 0; t < shuttleCount; t++) {
      const dir = t % 2 === 0 ? 1 : -1;
      const laneY = 28 + (t % 4) * 11;
      const laneZ = -42 - (t % 6) * 22;
      const carStreak = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.55, 1.25),
        t % 3 === 0 ? cyanTrim : t % 3 === 1 ? magentaTrim : amberTrim,
      );
      carStreak.position.set(-165 + ((t * 24) % 330), laneY, laneZ);
      biomeGroup.add(carStreak);
      skyTrafficMeshes.push({ mesh: carStreak, speed: 24 + (t % 4) * 9, baseZ: laneZ, dir });
    }
  } else if (mapThemeId === 'jungle') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#6b776e',
      roughness: 0.84,
      flatShading: true,
    });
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
      biomeGroup.add(tier);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.55, d + 0.65), mossTrimMat);
      cap.position.set(0, y + h / 2, -155);
      biomeGroup.add(cap);
    }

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
      biomeGroup.add(monolith);
    }
  } else if (mapThemeId === 'indian') {
    // INDIAN HERITAGE (Jaipur Dusk): Textured carved sandstone palace with jharokha arches,
    // ornate Victory Gateway framing Central Avenue, scalloped parapets, golden chhatri domes & brass diyas
    const facadePack = buildSandstoneFacadeTex();
    if (facadePack) {
      ownedTextures.push(facadePack.map, facadePack.emissiveMap);
    }

    const palaceWallMat = new THREE.MeshStandardMaterial({
      color: facadePack ? '#f5dfd0' : '#c87f5a',
      map: facadePack?.map ?? null,
      emissive: new THREE.Color('#ffb85c'),
      emissiveMap: facadePack?.emissiveMap ?? null,
      emissiveIntensity: facadePack ? 0.72 : 0,
      roughness: 0.68,
      metalness: 0.06,
    });
    const sandstone = new THREE.MeshStandardMaterial({
      color: '#c97b55',
      roughness: 0.72,
      metalness: 0.05,
    });
    const trimCream = new THREE.MeshStandardMaterial({
      color: '#f0cfa8',
      roughness: 0.62,
      metalness: 0.08,
    });
    const goldDome = new THREE.MeshStandardMaterial({
      color: '#e6ae3e',
      roughness: 0.22,
      metalness: 0.88,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c9972f',
      roughness: 0.28,
      metalness: 0.85,
    });
    const diyaMat = new THREE.MeshStandardMaterial({
      color: '#ffe399',
      emissive: new THREE.Color('#ffaa33'),
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });

    // Main Hawa-style Sandstone Palace Complex
    const palace = new THREE.Mesh(new THREE.BoxGeometry(82, 30, 22), palaceWallMat);
    palace.position.set(0, 15, -155);
    biomeGroup.add(palace);

    const upperPavilion = new THREE.Mesh(new THREE.BoxGeometry(52, 10, 16), palaceWallMat);
    upperPavilion.position.set(0, 34, -155);
    biomeGroup.add(upperPavilion);

    const corniceMain = new THREE.Mesh(new THREE.BoxGeometry(85, 1.4, 24.4), trimCream);
    corniceMain.position.set(0, 30.2, -155);
    const corniceUpper = new THREE.Mesh(new THREE.BoxGeometry(54.5, 1.1, 17.8), trimCream);
    corniceUpper.position.set(0, 39.2, -155);
    biomeGroup.add(corniceMain, corniceUpper);

    // Scalloped parapet merlons along main palace roof
    for (let px = -38; px <= 38; px += 7.6) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 1.1), trimCream);
      merlon.position.set(px, 31.8, -143.6);
      biomeGroup.add(merlon);
    }

    // Three Grand Golden Chhatri Domes with Kalasha finials
    for (const [dx, dy, scale] of [
      [-26, 39.5, 0.85],
      [0, 44.0, 1.2],
      [26, 39.5, 0.85],
    ]) {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6 * scale, 5.2 * scale, 6.2 * scale, 12),
        trimCream,
      );
      drum.position.set(dx, dy - 3.2 * scale, -155);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(5.2 * scale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64),
        goldDome,
      );
      dome.position.set(dx, dy + 0.1 * scale, -155);
      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(0.65 * scale, 4.4 * scale, 8),
        goldDome,
      );
      finial.position.set(dx, dy + 6.4 * scale, -155);
      biomeGroup.add(drum, dome, finial);
    }

    // Flanking Corner Minaret Towers framing the Palace Horizon
    for (const side of [-1, 1]) {
      const mx = side * 46;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.9, 44, 12), sandstone);
      tower.position.set(mx, 22, -152);
      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.0, 1.4, 12), trimCream);
      balcony.position.set(mx, 44.2, -152);
      const miniDome = new THREE.Mesh(
        new THREE.SphereGeometry(3.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
        goldDome,
      );
      miniDome.position.set(mx, 45.6, -152);
      const miniFinial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.0, 8), goldDome);
      miniFinial.position.set(mx, 49.8, -152);
      biomeGroup.add(tower, balcony, miniDome, miniFinial);
    }

    // Ornate Jaipur Victory Arch Gateway framing Central Avenue (z = -36)
    for (const side of [-1, 1]) {
      const gx = side * 11.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 4.4), trimCream);
      base.position.set(gx, 1.1, -36);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.6, 3.2), sandstone);
      pillar.position.set(gx, 7.6, -36);
      const nicheGlow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.3), diyaMat);
      nicheGlow.position.set(gx, 6.2, -34.35);

      // Corner Chhatri Cupolas crowning each gate pier
      const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 2.2, 8), trimCream);
      cupolaBase.position.set(gx, 16.0, -36);
      const cupolaDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        goldDome,
      );
      cupolaDome.position.set(gx, 17.2, -36);
      const cupolaTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.6, 6), goldDome);
      cupolaTip.position.set(gx, 19.3, -36);

      biomeGroup.add(base, pillar, nicheGlow, cupolaBase, cupolaDome, cupolaTip);
    }
    const gateSpan = new THREE.Mesh(new THREE.BoxGeometry(26.8, 2.6, 3.4), sandstone);
    gateSpan.position.set(0, 13.4, -36);
    const gateChhajja = new THREE.Mesh(new THREE.BoxGeometry(28.8, 0.85, 4.6), trimCream);
    gateChhajja.position.set(0, 14.95, -36);
    const gateCrest = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.0, 2.0), goldDome);
    gateCrest.position.set(0, 16.2, -36);
    biomeGroup.add(gateSpan, gateChhajja, gateCrest);

    // Warm Sandstone Avenue Bollards with glowing Brass Diya Bowls
    for (const [lx, lz] of [
      [-12, -16],
      [12, -16],
      [-14, -44],
      [14, -44],
      [-18, 12],
      [18, 12],
      [-11.5, -62],
      [11.5, -62],
    ]) {
      const ly = groundHeightAt(lx, lz);
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), trimCream);
      pedestal.position.set(lx, ly + 0.17, lz);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 1.35, 8), sandstone);
      stand.position.set(lx, ly + 0.92, lz);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.26, 10), brassMat);
      bowl.position.set(lx, ly + 1.66, lz);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), diyaMat);
      flame.scale.set(0.85, 1.3, 0.85);
      flame.position.set(lx, ly + 1.98, lz);
      biomeGroup.add(pedestal, stand, bowl, flame);
    }

    if (!isSoftwareGl) {
      const diyaLightA = new THREE.PointLight('#ffaa3b', 28, 28, 1.4);
      diyaLightA.position.set(-12, groundHeightAt(-12, -16) + 2.2, -16);
      const diyaLightB = new THREE.PointLight('#ff9a2e', 28, 28, 1.4);
      diyaLightB.position.set(12, groundHeightAt(12, -16) + 2.2, -16);
      biomeGroup.add(diyaLightA, diyaLightB);
      flickeringLights.push(
        { light: diyaLightA, baseIntensity: 28, phase: 0.4, speed: 5.2 },
        { light: diyaLightB, baseIntensity: 28, phase: 2.1, speed: 4.8 },
      );
    }
  } else {
    // WORLD WAR CLASSIC (Scrandall)
    const ridgeMat = new THREE.MeshStandardMaterial({
      color: '#4d524e',
      roughness: 0.92,
      flatShading: true,
    });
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
      biomeGroup.add(peak);
    }

    const citadel = new THREE.Mesh(new THREE.BoxGeometry(44, 22, 18), bunkerMat);
    citadel.position.set(0, 11, -148);
    biomeGroup.add(citadel);

    const fireCoords: Array<[number, number]> = [
      [-26, -38],
      [26, -38],
      [-34, -82],
      [34, -82],
    ];
    fireCoords.forEach(([bx, bz], idx) => {
      const gy = groundHeightAt(bx, bz);
      const bunker = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.8, 6.5), bunkerMat);
      bunker.position.set(bx, gy + 1.9, bz);
      biomeGroup.add(bunker);

      const berm = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 11.5, 8), sandbagMat);
      berm.rotation.z = Math.PI / 2;
      berm.position.set(bx, gy + 0.55, bz + 4.8);
      biomeGroup.add(berm);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 8), bunkerMat);
      barrel.position.set(bx + 5.6, gy + 0.48, bz + 3.2);
      const ember = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 7), fireCoreMat);
      ember.position.set(bx + 5.6, gy + 1.18, bz + 3.2);
      biomeGroup.add(barrel, ember);

      if (!isSoftwareGl && idx < 2) {
        const fireLight = new THREE.PointLight('#ff6e1f', 36, 30, 1.45);
        fireLight.position.set(bx + 5.6, gy + 1.9, bz + 3.2);
        biomeGroup.add(fireLight);
        flickeringLights.push({
          light: fireLight,
          baseIntensity: 36,
          phase: idx * 2.3,
          speed: 8.5,
        });
      }
    });

    for (let s = 0; s < 6; s++) {
      const sx = -85 + s * 34;
      const sz = -115 - (s % 2) * 28;
      const plume = new THREE.Mesh(new THREE.SphereGeometry(9 + (s % 3) * 3, 10, 8), smokeMat);
      plume.position.set(sx, 14 + (s % 3) * 6, sz);
      biomeGroup.add(plume);
      smokePlumes.push({ mesh: plume, baseY: 14 + (s % 3) * 6, phase: s * 1.1 });
    }
  }

  return ownedTextures;
}
