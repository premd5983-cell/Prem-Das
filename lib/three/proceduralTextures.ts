import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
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

export function createProceduralFacadeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#d4d8de';
  ctx.fillRect(0, 0, 256, 256);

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

export function createProceduralRoadTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // Base wet dark-grey asphalt with subtle cross-lane tonal shift
  ctx.fillStyle = '#aeb4be';
  ctx.fillRect(0, 0, 256, 256);

  // Fine mineral aggregate grit
  for (let i = 0; i < 2400; i++) {
    const px = (i * 97 + 13) % 256;
    const py = (i * 193 + 29) % 256;
    const v = 136 + ((i * 31) % 72);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(px, py, i % 5 === 0 ? 3 : 2, 2);
  }

  // Darker worn rain-slick tire ruts in both lanes
  const leftTrack = ctx.createLinearGradient(34, 0, 96, 0);
  leftTrack.addColorStop(0, 'rgba(18, 22, 28, 0)');
  leftTrack.addColorStop(0.5, 'rgba(18, 22, 28, 0.24)');
  leftTrack.addColorStop(1, 'rgba(18, 22, 28, 0)');
  ctx.fillStyle = leftTrack;
  ctx.fillRect(34, 0, 62, 256);

  const rightTrack = ctx.createLinearGradient(160, 0, 222, 0);
  rightTrack.addColorStop(0, 'rgba(18, 22, 28, 0)');
  rightTrack.addColorStop(0.5, 'rgba(18, 22, 28, 0.24)');
  rightTrack.addColorStop(1, 'rgba(18, 22, 28, 0)');
  ctx.fillStyle = rightTrack;
  ctx.fillRect(160, 0, 62, 256);

  // Subtle wet puddle patches that catch directional light & sky reflections
  for (let i = 0; i < 7; i++) {
    const px = 28 + ((i * 67) % 200);
    const py = 24 + ((i * 91) % 208);
    const rx = 20 + (i % 3) * 11;
    const ry = 14 + (i % 4) * 7;
    const puddle = ctx.createRadialGradient(px, py, 2, px, py, rx);
    puddle.addColorStop(0, 'rgba(20, 28, 38, 0.22)');
    puddle.addColorStop(0.7, 'rgba(235, 245, 255, 0.12)');
    puddle.addColorStop(1, 'rgba(20, 28, 38, 0)');
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (i * 0.4) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle tar seam cracks
  ctx.strokeStyle = 'rgba(28, 32, 38, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.lineTo(68, 124);
  ctx.lineTo(132, 114);
  ctx.lineTo(194, 122);
  ctx.lineTo(256, 117);
  ctx.stroke();

  // Edge curb dirt darkening
  ctx.fillStyle = 'rgba(16, 20, 26, 0.22)';
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture | null {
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

export function createAircraftLiveryTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#9aa7b6';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x * 13 + y * 7) % 15) - 7;
      ctx.fillStyle = `rgb(${154 + shade}, ${167 + shade}, ${182 + shade})`;
      ctx.fillRect(x + 1, y + 1, 62, 62);
    }
  }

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

  ctx.fillStyle = 'rgba(240, 246, 255, 0.35)';
  for (let y = 6; y < 512; y += 64) {
    for (let x = 8; x < 512; x += 16) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 224, 512, 24);
  ctx.fillStyle = '#e5a93c';
  ctx.fillRect(0, 248, 512, 6);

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

export function createProceduralBloodSplatterTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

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

export function createProceduralGroundTexture(): THREE.CanvasTexture | null {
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

export function createProceduralBulletHoleTexture(surface: 'metal' | 'concrete'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);

  const halo = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
  halo.addColorStop(0, 'rgba(10, 10, 12, 0.98)');
  halo.addColorStop(0.35, surface === 'metal' ? 'rgba(42, 46, 54, 0.85)' : 'rgba(68, 64, 58, 0.78)');
  halo.addColorStop(0.72, 'rgba(24, 22, 20, 0.35)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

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

export function createProceduralWindowTexture(litWarm: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (litWarm) {
    grad.addColorStop(0, '#fff2cf');
    grad.addColorStop(0.55, '#f2b86d');
    grad.addColorStop(1, '#573c2e');
  } else {
    grad.addColorStop(0, '#6283a8');
    grad.addColorStop(0.5, '#2b3f57');
    grad.addColorStop(1, '#152230');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle horizontal interior blind bands on upper half
  ctx.fillStyle = litWarm ? 'rgba(60, 36, 20, 0.24)' : 'rgba(10, 18, 28, 0.34)';
  for (let y = 8; y < 56; y += 8) {
    ctx.fillRect(0, y, 128, 3);
  }

  // Diagonal exterior glass reflection sheen
  const sheen = ctx.createLinearGradient(0, 0, 128, 128);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  sheen.addColorStop(0.32, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 128, 128);

  // Crisp dark steel mullions splitting pane into 2x2 architectural grid
  ctx.fillStyle = '#141a22';
  ctx.fillRect(0, 0, 128, 6);
  ctx.fillRect(0, 122, 128, 6);
  ctx.fillRect(0, 0, 6, 128);
  ctx.fillRect(122, 0, 6, 128);
  ctx.fillRect(61, 0, 6, 128);
  ctx.fillRect(0, 61, 128, 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTokyoNeonSignTexture(
  label: string,
  accentHex: string,
  bgHex: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 512);

  // Glowing outer neon border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 496);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 96, 480);

  // Vertical crisp signage glyphs
  const chars = Array.from(label);
  const stepY = Math.min(82, Math.floor(420 / Math.max(1, chars.length)));
  const startY = Math.floor((512 - stepY * chars.length) * 0.5 + stepY * 0.65);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 56px sans-serif';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';

  chars.forEach((ch, idx) => {
    ctx.fillText(ch, 64, startY + idx * stepY);
  });

  // Subtle horizontal scanline accent bar at bottom
  ctx.shadowBlur = 0;
  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 466, 80, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
