import * as THREE from 'three';
import { FighterVisualConfig } from '../combat/types';

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createHashNoise(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/**
 * Generates high-resolution procedural human skin textures:
 * - Albedo with natural dermal variation, subtle capillary warmth, freckles, and facial hair detail
 * - Micro-pore bump map for close-up cinema light grazing
 * - Moisture/sweat roughness map (rain-damp highlights vs natural matte skin)
 */
export function createSkinTextureSet(
  visual: FighterVisualConfig,
  maxAnisotropy: number,
  seed = 101,
): ProceduralTextureSet {
  const size = 512;
  const rand = createHashNoise(seed);

  // 1. Albedo Canvas
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  ctx.fillStyle = visual.skinBase;
  ctx.fillRect(0, 0, size, size);

  // Subtle dermal melanin & hemoglobin blotches (eliminates plastic uniform tone)
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const isWarm = rand() > 0.42;
    g.addColorStop(0, isWarm ? 'rgba(138, 56, 38, 0.085)' : 'rgba(72, 46, 34, 0.08)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Natural pores & fine skin blemishes
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const alpha = 0.05 + rand() * 0.09;
    ctx.fillStyle = rand() > 0.3 ? `rgba(54, 28, 19, ${alpha})` : `rgba(235, 198, 172, ${alpha * 0.55})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Subtle subcutaneous veins & natural creases
  ctx.strokeStyle = 'rgba(62, 74, 84, 0.065)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 40;
      y += (rand() - 0.3) * 35;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 2. Micro-pore Bump Canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const shade = Math.floor(96 + rand() * 64);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(x, y, 1.5, 1.5);
  }
  // Fine skin micro-creases
  bCtx.strokeStyle = 'rgba(70, 70, 70, 0.25)';
  bCtx.lineWidth = 0.8;
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + (rand() - 0.5) * 28, y + (rand() - 0.5) * 10);
    bCtx.stroke();
  }

  // 3. Rain/Sweat Roughness Canvas (darker = smoother/wetter specular sheen)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#8c8c8c'; // natural skin roughness ~0.55
  rCtx.fillRect(0, 0, size, size);

  // Damp rain sweat streaks & beads
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 2 + rand() * 8;
    const g = rCtx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(42, 42, 42, 0.68)');
    g.addColorStop(1, 'rgba(140, 140, 140, 0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates realistic architectural night-time skyscraper window grid textures.
 */
export function createCityFacadeTexture(warmTint: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = createHashNoise(warmTint ? 808 : 909);

  ctx.fillStyle = warmTint ? '#120f0e' : '#0b1018';
  ctx.fillRect(0, 0, w, h);

  // Concrete facade seams
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(0, y, w, 1);
  }

  // Lit architectural windows with varied occupancy & color temperature
  const cols = 10;
  const rows = 28;
  const cellW = w / cols;
  const cellH = h / rows;
  for (let r = 1; r < rows - 1; r++) {
    const floorLitProb = 0.08 + rand() * 0.24;
    for (let c = 1; c < cols - 1; c++) {
      if (rand() < floorLitProb) {
        const isWarm = warmTint || rand() > 0.35;
        const bright = 0.22 + rand() * 0.55;
        ctx.fillStyle = isWarm
          ? `rgba(255, 198, 132, ${bright})`
          : `rgba(162, 206, 240, ${bright * 0.85})`;
        ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 8);
      } else {
        ctx.fillStyle = 'rgba(28, 38, 52, 0.45)';
        ctx.fillRect(c * cellW + 3, r * cellH + 4, cellW - 6, cellH - 8);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates detailed woven tactical fabric / waxed canvas textures with stitching seams.
 */
export function createFabricTextureSet(
  baseColor: string,
  accentColor: string,
  maxAnisotropy: number,
  seed = 202,
): ProceduralTextureSet {
  const size = 256;
  const rand = createHashNoise(seed);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Cross-hatch ripstop fabric weave
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle fabric wear & rain darkening patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 32;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stitched seam lines
  ctx.strokeStyle = accentColor;
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.setLineDash([]);

  // Bump map for textile microstructure
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 3) {
      const v = (x + y) % 6 === 0 ? 155 : 108;
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  // Roughness map (damp rain areas slightly glossier than dry weave)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#c8c8c8'; // ~0.78 matte fabric
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;
    const g = rCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(95, 95, 95, 0.55)');
    g.addColorStop(1, 'rgba(200, 200, 200, 0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Creates a soft radial ambient occlusion contact shadow disc to ground actors and props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.8, 'rgba(0, 0, 0, 0.12)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates procedural wet asphalt puddle roughness & micro-grain bump maps
 * so puddles catch cinema floodlights while surrounding tarmac remains coarse.
 */
export function createWetFloorMaps(maxAnisotropy: number): {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const rand = createHashNoise(777);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#a6a6a6'; // damp concrete roughness ~0.65
  rCtx.fillRect(0, 0, size, size);

  // Mirror-smooth rain puddles (roughness ~0.07)
  for (let i = 0; i < 38; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 28 + rand() * 84;
    const ry = 18 + rand() * 56;
    const g = rCtx.createRadialGradient(x, y, 4, x, y, rx);
    g.addColorStop(0, 'rgba(18, 18, 18, 0.94)');
    g.addColorStop(0.65, 'rgba(36, 36, 36, 0.72)');
    g.addColorStop(1, 'rgba(166, 166, 166, 0)');
    rCtx.save();
    rCtx.translate(x, y);
    rCtx.scale(1, ry / rx);
    rCtx.translate(-x, -y);
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(80 + rand() * 96);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);
  bumpMap.anisotropy = maxAnisotropy;

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}
