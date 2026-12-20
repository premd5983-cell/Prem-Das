import * as THREE from 'three';
import { PetId } from '@/lib/world/types';

export interface CompanionPetRig3D {
  root: THREE.Group;
  petId: Exclude<PetId, 'none'>;
  update: (timeSec: number, moveSpeed?: number, excited?: boolean) => void;
  dispose: () => void;
}

type CoatKind =
  | 'scales'
  | 'lion_fur'
  | 'chick_feather'
  | 'viper_scales'
  | 'eagle_feather'
  | 'kappa_shell'
  | 'kappa_skin'
  | 'morpho_wing';

function createPetCoatTexture(kind: CoatKind): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  if (kind === 'scales') {
    ctx.fillStyle = '#243c36';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 16; col++) {
        const cx = col * 16 + (row % 2) * 8;
        const cy = row * 15;
        ctx.fillStyle = (row + col) % 3 === 0 ? '#2f5248' : '#1e332d';
        ctx.beginPath();
        ctx.arc(cx, cy, 8.2, 0, Math.PI, false);
        ctx.fill();
        ctx.strokeStyle = 'rgba(218, 165, 76, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else if (kind === 'lion_fur') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c89448');
    grad.addColorStop(0.5, '#d5a459');
    grad.addColorStop(1, '#ba843c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 41.3) % 256;
      const y = (i * 73.9) % 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(244, 210, 148, 0.26)' : 'rgba(116, 72, 28, 0.24)';
      ctx.fillRect(x, y, 2, 7);
    }
  } else if (kind === 'chick_feather') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f7d768');
    grad.addColorStop(0.55, '#eab338');
    grad.addColorStop(1, '#d98a1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 20; row++) {
      for (let col = 0; col < 14; col++) {
        const cx = col * 19 + (row % 2) * 9;
        const cy = row * 13;
        ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255, 244, 194, 0.34)' : 'rgba(182, 114, 20, 0.22)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(146, 86, 12, 0.20)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
  } else if (kind === 'viper_scales') {
    ctx.fillStyle = '#184a2d';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 12; col++) {
        const cx = col * 22 + (row % 2) * 11;
        const cy = row * 16;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#247a46' : '#113821';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 10, cy);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 10, cy);
        ctx.closePath();
        ctx.fill();
        if ((row + col) % 4 === 0) {
          ctx.fillStyle = 'rgba(163, 230, 53, 0.36)';
          ctx.beginPath();
          ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(6, 26, 16, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else if (kind === 'eagle_feather') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5c3c22');
    grad.addColorStop(0.6, '#412817');
    grad.addColorStop(1, '#26170d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 12; col++) {
        const cx = col * 22 + (row % 2) * 11;
        const cy = row * 15;
        ctx.fillStyle = row < 5 ? 'rgba(218, 174, 86, 0.25)' : 'rgba(122, 82, 46, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else if (kind === 'kappa_shell') {
    ctx.fillStyle = '#365432';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * 34 + (row % 2) * 17;
        const cy = row * 30;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#456b3e' : '#2d4729';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const px = cx + Math.cos(a) * 16;
          const py = cy + Math.sin(a) * 16;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(18, 32, 16, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (kind === 'kappa_skin') {
    const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 160);
    grad.addColorStop(0, '#5a9464');
    grad.addColorStop(1, '#396b47');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(134, 212, 146, 0.16)' : 'rgba(22, 54, 34, 0.22)';
      ctx.beginPath();
      ctx.arc((i * 53) % 256, (i * 89) % 256, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Iridescent Morpho Butterfly Wing CanvasTexture
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.45, '#38bdf8');
    grad.addColorStop(0.75, '#0284c7');
    grad.addColorStop(1, '#091124');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Dark velvet outer wing border
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 34;
    ctx.strokeRect(0, 0, 256, 256);
    // Crisp black organic wing veins
    ctx.strokeStyle = 'rgba(9, 13, 26, 0.72)';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.quadraticCurveTo(120, 30 + i * 32, 256, 12 + i * 40);
      ctx.stroke();
    }
    // Luminous pearlescent edge spots
    ctx.fillStyle = '#e0f2fe';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(238, 42 + i * 42, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createDragonWingTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(28, 128, 12, 128, 128, 220);
  grad.addColorStop(0, '#c2512b');
  grad.addColorStop(0.38, '#7c2e22');
  grad.addColorStop(0.76, '#3d1c1d');
  grad.addColorStop(1, '#1f1215');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(24, 10, 12, 0.55)';
  for (let i = 0; i < 6; i++) {
    ctx.lineWidth = 2.6 - i * 0.25;
    ctx.beginPath();
    ctx.moveTo(0, 118 + i * 6);
    ctx.quadraticCurveTo(95, 70 + i * 30, 248, 22 + i * 44);
    ctx.stroke();

    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(235, 130, 62, 0.24)';
    ctx.beginPath();
    ctx.moveTo(20, 118 + i * 6);
    ctx.quadraticCurveTo(100, 74 + i * 30, 238, 28 + i * 44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(24, 10, 12, 0.55)';
  }

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 180, 110, 0.08)' : 'rgba(12, 6, 8, 0.16)';
    ctx.fillRect((i * 47.3) % 256, (i * 89.7) % 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds our curated 7-pet realistic 3D companion roster:
 * Dragon (Ember Drake), Lion (Atlas Lion - Adult), Eagle (Golden Eagle),
 * Phoenix/Chick (Solar Chick - Realistic Feathered), Snake (Emerald Viper),
 * Kappa (Japanese River Kappa), and Butterfly (Morpho Butterfly).
 */
export function buildCompanionPet3D(petId: Exclude<PetId, 'none'>): CompanionPetRig3D {
  const root = new THREE.Group();
  root.name = `companion_pet_${petId}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = (t: THREE.CanvasTexture | null): THREE.CanvasTexture | null => {
    if (t) textures.push(t);
    return t;
  };

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const headPivot = new THREE.Group();
  const tailPivot = new THREE.Group();
  let wingLeftPivot: THREE.Group | null = null;
  let wingRightPivot: THREE.Group | null = null;
  let wingLeftOuterPivot: THREE.Group | null = null;
  let wingRightOuterPivot: THREE.Group | null = null;
  let forkedTongue: THREE.Group | null = null;
  const snakeSegments: THREE.Group[] = [];
  const legPivots: THREE.Group[] = [];

  const eyeDarkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#10141a',
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
    }),
  );
  const eyeAmberMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#e59918',
      emissive: new THREE.Color('#7a4408'),
      emissiveIntensity: 0.4,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
    }),
  );
  const collarGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d4a246', roughness: 0.28, metalness: 0.85 }),
  );
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const socketRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.72, metalness: 0.05 }),
  );

  const addEyes = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    radius: number,
    mat: THREE.Material,
  ) => {
    const geo = trackGeo(new THREE.SphereGeometry(radius, 12, 10));
    const socketGeo = trackGeo(new THREE.SphereGeometry(radius * 1.18, 10, 8));
    const glintGeo = trackGeo(new THREE.SphereGeometry(radius * 0.28, 8, 6));
    for (const s of [-1, 1]) {
      const socket = new THREE.Mesh(socketGeo, socketRimMat);
      socket.position.set(s * x, y, z - radius * 0.24);
      parent.add(socket);

      const eye = new THREE.Mesh(geo, mat);
      eye.position.set(s * x, y, z);
      parent.add(eye);

      const glint = new THREE.Mesh(glintGeo, catchlightMat);
      glint.position.set(s * x + radius * 0.24, y + radius * 0.28, z + radius * 0.84);
      parent.add(glint);
    }
  };

  if (petId === 'dragon') {
    // 1. EMBER DRAKE — Armored Realistic Dragon (Kept per user preference, ~0.52m tall)
    const scaleTex = trackTex(createPetCoatTexture('scales'));
    const wingTex = trackTex(createDragonWingTexture());
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#9ad8c4', map: scaleTex, roughness: 0.34, metalness: 0.3 }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4a668', roughness: 0.56, metalness: 0.16 }),
    );
    const hornMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e6dcc5', roughness: 0.32, metalness: 0.16 }),
    );
    const wingMembraneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2c4b3',
        map: wingTex,
        emissive: new THREE.Color('#6b2410'),
        emissiveIntensity: 0.36,
        roughness: 0.56,
        metalness: 0.06,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.28, 10, 14)), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.24, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 8, 12)), bellyMat);
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, 0.20, 0.01);
    bodyPivot.add(belly);

    const spineGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.068, 5));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spineGeo, hornMat);
      sp.position.set(0, 0.355 - i * 0.008, 0.13 - i * 0.055);
      sp.rotation.x = -0.35;
      bodyPivot.add(sp);
    }

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.062, 0.14, 8, 10)), bodyMat);
    neck.position.set(0, 0.34, 0.18);
    neck.rotation.x = 0.42;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.43, 0.24);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 14, 12)), bodyMat);
    skull.scale.set(0.92, 0.84, 1.18);
    headPivot.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.044, 0.086, 8, 12)), bodyMat);
    snout.rotation.x = Math.PI / 2 + 0.08;
    snout.scale.set(1.06, 1.0, 0.78);
    snout.position.set(0, -0.008, 0.105);
    headPivot.add(snout);

    const lowerJaw = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.072, 6, 10)), bellyMat);
    lowerJaw.rotation.x = Math.PI / 2;
    lowerJaw.scale.set(1.0, 1.0, 0.62);
    lowerJaw.position.set(0, -0.042, 0.095);
    headPivot.add(lowerJaw);

    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.014, 0.048, 4, 8));
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.019, 0.14, 8));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, hornMat);
      brow.position.set(s * 0.046, 0.042, 0.045);
      brow.rotation.set(Math.PI / 2 - 0.18, s * 0.25, 0);
      headPivot.add(brow);
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(s * 0.048, 0.072, -0.052);
      horn.rotation.set(-0.96, 0, s * -0.28);
      headPivot.add(horn);
    }
    addEyes(headPivot, 0.054, 0.016, 0.068, 0.018, eyeAmberMat);

    const collarBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.076, 0.01, 6, 18)), collarGoldMat);
    collarBand.rotation.x = Math.PI / 2 - 0.35;
    collarBand.position.set(0, 0.31, 0.16);
    bodyPivot.add(collarBand);

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.13, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
    for (const [lx, lz] of [[-0.095, 0.12], [0.095, 0.12], [-0.10, -0.13], [0.10, -0.13]]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.19, lz);
      const leg = new THREE.Mesh(legGeo, bodyMat);
      leg.position.y = -0.085;
      lp.add(leg);
      const paw = new THREE.Mesh(pawGeo, hornMat);
      paw.scale.set(1.0, 0.55, 1.35);
      paw.position.set(0, -0.165, 0.02);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    const innerMemShape = new THREE.Shape();
    innerMemShape.moveTo(0, 0);
    innerMemShape.quadraticCurveTo(0.09, 0.09, 0.17, 0.10);
    innerMemShape.lineTo(0.18, -0.09);
    innerMemShape.quadraticCurveTo(0.09, -0.05, 0, -0.11);
    innerMemShape.closePath();
    const innerMemGeo = trackGeo(new THREE.ShapeGeometry(innerMemShape, 6));

    const outerMemShape = new THREE.Shape();
    outerMemShape.moveTo(0, 0.10);
    outerMemShape.quadraticCurveTo(0.14, 0.16, 0.28, 0.04);
    outerMemShape.quadraticCurveTo(0.18, -0.01, 0.16, -0.11);
    outerMemShape.quadraticCurveTo(0.09, -0.04, 0.05, -0.14);
    outerMemShape.quadraticCurveTo(0.02, -0.08, 0, -0.09);
    outerMemShape.closePath();
    const outerMemGeo = trackGeo(new THREE.ShapeGeometry(outerMemShape, 8));

    const innerBoneGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.17, 6, 8));
    const sparLongGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.011, 0.26, 6));
    const sparMidGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.009, 0.21, 6));

    for (const s of [-1, 1]) {
      const wpInner = new THREE.Group();
      wpInner.position.set(s * 0.088, 0.30, 0.04);
      const humerus = new THREE.Mesh(innerBoneGeo, bodyMat);
      humerus.rotation.z = s * -1.08;
      humerus.position.set(s * 0.09, 0.05, 0);
      wpInner.add(humerus);
      const innerMem = new THREE.Mesh(innerMemGeo, wingMembraneMat);
      innerMem.scale.x = s;
      innerMem.rotation.x = -0.18;
      wpInner.add(innerMem);

      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.17, 0.0, 0.0);
      const spar1 = new THREE.Mesh(sparLongGeo, bodyMat);
      spar1.position.set(s * 0.14, 0.075, 0);
      spar1.rotation.z = s * -1.78;
      wpOuter.add(spar1);
      const spar2 = new THREE.Mesh(sparMidGeo, bodyMat);
      spar2.position.set(s * 0.09, 0.0, -0.005);
      spar2.rotation.z = s * -2.28;
      wpOuter.add(spar2);
      const outerMem = new THREE.Mesh(outerMemGeo, wingMembraneMat);
      outerMem.scale.x = s;
      outerMem.rotation.x = -0.14;
      wpOuter.add(outerMem);

      wpInner.add(wpOuter);
      bodyPivot.add(wpInner);
      if (s === -1) {
        wingLeftPivot = wpInner;
        wingLeftOuterPivot = wpOuter;
      } else {
        wingRightPivot = wpInner;
        wingRightOuterPivot = wpOuter;
      }
    }

    tailPivot.position.set(0, 0.22, -0.20);
    bodyPivot.add(tailPivot);
    const tailSeg1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.42, 9)), bodyMat);
    tailSeg1.rotation.x = -Math.PI / 2 - 0.18;
    tailSeg1.position.set(0, -0.02, -0.20);
    tailPivot.add(tailSeg1);
    const spade = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.048, 0)), hornMat);
    spade.scale.set(1.15, 0.35, 1.65);
    spade.position.set(0, -0.05, -0.42);
    tailPivot.add(spade);
    root.scale.setScalar(1.14);
  } else if (petId === 'lion') {
    // 2. ATLAS LION — Realistic Heroic ADULT Male Lion (~0.68m tall, muscular build & thick sculpted mane!)
    const lionTex = trackTex(createPetCoatTexture('lion_fur'));
    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d8a65a', map: lionTex, roughness: 0.72, metalness: 0.04 }),
    );
    const maneDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#452814', roughness: 0.90, metalness: 0.03 }),
    );
    const maneMidMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b3f1e', roughness: 0.86, metalness: 0.03 }),
    );
    const muzzleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#eedab0', roughness: 0.78, metalness: 0.02 }),
    );
    const noseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1d1614', roughness: 0.38, metalness: 0.12 }),
    );

    // Muscular wide feline barrel chest & tapered athletic waist/hindquarters
    const ribcage = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.145, 0.24, 12, 16)), coatMat);
    ribcage.rotation.x = Math.PI / 2;
    ribcage.position.set(0, 0.39, 0.10);
    bodyPivot.add(ribcage);

    const waist = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.118, 0.24, 10, 14)), coatMat);
    waist.rotation.x = Math.PI / 2;
    waist.position.set(0, 0.37, -0.14);
    bodyPivot.add(waist);

    // Sculpted Shoulder Blades
    const shGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(shGeo, coatMat);
      sh.scale.set(0.82, 1.18, 1.05);
      sh.position.set(s * 0.105, 0.42, 0.18);
      bodyPivot.add(sh);
    }

    // Thick layered shoulder cape mane
    const capeGeo = trackGeo(new THREE.ConeGeometry(0.155, 0.28, 10));
    const capeMane = new THREE.Mesh(capeGeo, maneDarkMat);
    capeMane.rotation.x = -Math.PI * 0.56;
    capeMane.position.set(0, 0.45, 0.12);
    bodyPivot.add(capeMane);

    headPivot.position.set(0, 0.49, 0.29);
    bodyPivot.add(headPivot);

    // Dense 3-ring realistic adult lion mane (inner chestnut crown, outer espresso ruff, deep chest bib)
    const lockGeo = trackGeo(new THREE.ConeGeometry(0.062, 0.16, 7));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const lock = new THREE.Mesh(lockGeo, i % 2 === 0 ? maneDarkMat : maneMidMat);
      lock.position.set(Math.cos(a) * 0.112, Math.sin(a) * 0.114 - 0.01, -0.025);
      lock.rotation.z = a - Math.PI / 2;
      lock.rotation.x = -0.32;
      headPivot.add(lock);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const innerLock = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 8, 8)), maneMidMat);
      innerLock.scale.set(0.95, 1.25, 1.15);
      innerLock.position.set(Math.cos(a) * 0.092, Math.sin(a) * 0.094, 0.018);
      headPivot.add(innerLock);
    }
    const chestBib = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.125, 0.26, 10)), maneDarkMat);
    chestBib.rotation.x = Math.PI + 0.14;
    chestBib.position.set(0, -0.14, -0.01);
    headPivot.add(chestBib);

    // Broad regal feline cranium, defined brow, heavy muzzle & black lion nose
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 12)), coatMat);
    skull.scale.set(1.06, 0.94, 1.12);
    skull.position.set(0, 0.01, 0.045);
    headPivot.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.092, 0.072, 0.118)), muzzleMat);
    snout.position.set(0, -0.024, 0.132);
    headPivot.add(snout);

    const lowerChin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.032, 0.088)), coatMat);
    lowerChin.position.set(0, -0.066, 0.124);
    headPivot.add(lowerChin);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 10, 8)), noseMat);
    nose.scale.set(1.32, 0.72, 0.85);
    nose.position.set(0, 0.0, 0.188);
    headPivot.add(nose);

    // Dark-backed rounded adult ears tucked into mane
    const earGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, maneDarkMat);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(s * 0.078, 0.098, 0.018);
      headPivot.add(ear);
    }
    addEyes(headPivot, 0.046, 0.024, 0.126, 0.017, eyeAmberMat);

    // 4 Powerful Adult Legs (upper muscular thigh/humerus + forearm + large padded paws)
    const upperLegGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.16, 8, 10));
    const lowerLegGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.17, 8, 10));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
    for (const [lx, lz] of [[-0.105, 0.19], [0.105, 0.19], [-0.11, -0.22], [0.11, -0.22]]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.34, lz);
      const upper = new THREE.Mesh(upperLegGeo, coatMat);
      upper.position.y = -0.09;
      lp.add(upper);
      const lower = new THREE.Mesh(lowerLegGeo, coatMat);
      lower.position.y = -0.22;
      lp.add(lower);
      const paw = new THREE.Mesh(pawGeo, muzzleMat);
      paw.scale.set(1.06, 0.58, 1.32);
      paw.position.set(0, -0.315, 0.022);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Long powerful tail + dark espresso tuft
    tailPivot.position.set(0, 0.38, -0.29);
    bodyPivot.add(tailPivot);
    const tailShaft = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.021, 0.38, 6, 10)), coatMat);
    tailShaft.position.set(0, -0.06, -0.18);
    tailShaft.rotation.x = Math.PI / 2 - 0.36;
    tailPivot.add(tailShaft);
    const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.125, 9)), maneDarkMat);
    tuft.rotation.x = -Math.PI / 2 - 0.36;
    tuft.position.set(0, -0.12, -0.39);
    tailPivot.add(tuft);
    root.scale.setScalar(1.04);
  } else if (petId === 'phoenix') {
    // 3. SOLAR CHICK — Redesigned Realistic Feathered Chick (~0.42m tall with layered wing feathers!)
    const featherTex = trackTex(createPetCoatTexture('chick_feather'));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#f6d26a', map: featherTex, roughness: 0.78, metalness: 0.04 }),
    );
    const breastMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#fbe9a2', roughness: 0.84, metalness: 0.02 }),
    );
    const wingTipMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c47420', roughness: 0.68, metalness: 0.06 }),
    );
    const combMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#dc452c', roughness: 0.56, metalness: 0.06 }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d98a2b', roughness: 0.36, metalness: 0.1 }),
    );

    // Realistic plump oval bird body + soft feathered neck/breast contour
    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 16, 14)), bodyMat);
    torso.scale.set(0.92, 0.96, 1.24);
    torso.position.set(0, 0.22, -0.01);
    bodyPivot.add(torso);

    const breast = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.094, 14, 12)), breastMat);
    breast.scale.set(0.94, 1.02, 1.05);
    breast.position.set(0, 0.22, 0.072);
    bodyPivot.add(breast);

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.07, 8, 12)), bodyMat);
    neck.position.set(0, 0.31, 0.075);
    neck.rotation.x = 0.28;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.37, 0.098);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 12)), bodyMat);
    skull.scale.set(0.96, 0.94, 1.06);
    headPivot.add(skull);

    // Two-part realistic tapered beak
    const upperBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.074, 8)), beakMat);
    upperBeak.rotation.x = Math.PI / 2 + 0.18;
    upperBeak.scale.set(0.86, 1.0, 0.68);
    upperBeak.position.set(0, -0.008, 0.088);
    headPivot.add(upperBeak);
    const lowerBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.015, 0.056, 7)), beakMat);
    lowerBeak.rotation.x = Math.PI / 2 + 0.06;
    lowerBeak.scale.set(0.82, 1.0, 0.56);
    lowerBeak.position.set(0, -0.024, 0.078);
    headPivot.add(lowerBeak);

    // Sculpted layered crown comb / feathered head tuft
    for (let i = 0; i < 3; i++) {
      const tuft = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.032 - i * 0.006, 6, 8)), combMat);
      tuft.position.set(0, 0.072 - i * 0.006, 0.012 - i * 0.024);
      tuft.rotation.x = -0.35 - i * 0.18;
      headPivot.add(tuft);
    }
    addEyes(headPivot, 0.048, 0.014, 0.048, 0.014, eyeDarkMat);

    // Layered multi-feather articulated wings (coverts + secondary + primary wing feathers!)
    const fGeo = trackGeo(new THREE.CapsuleGeometry(0.019, 0.125, 5, 8));
    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(s * 0.098, 0.24, 0.02);

      const covert = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 10, 8)), bodyMat);
      covert.scale.set(0.45, 0.92, 1.45);
      covert.position.set(s * 0.012, 0.01, -0.02);
      wp.add(covert);

      for (let f = 0; f < 5; f++) {
        const feather = new THREE.Mesh(fGeo, f >= 3 ? wingTipMat : bodyMat);
        feather.scale.set(0.65, 0.96 + f * 0.05, 0.28);
        feather.position.set(s * (0.024 + f * 0.014), -0.018 - f * 0.008, -0.018 - f * 0.022);
        feather.rotation.z = s * (-0.42 - f * 0.12);
        feather.rotation.x = -0.38 - f * 0.08;
        wp.add(feather);
      }
      bodyPivot.add(wp);
      if (s === -1) wingLeftPivot = wp;
      else wingRightPivot = wp;
    }

    // Layered feathered tail fan
    tailPivot.position.set(0, 0.22, -0.145);
    bodyPivot.add(tailPivot);
    const tailFGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.12, 5, 8));
    for (let i = -2; i <= 2; i++) {
      const tf = new THREE.Mesh(tailFGeo, Math.abs(i) === 2 ? wingTipMat : bodyMat);
      tf.scale.set(0.85, 1.0, 0.28);
      tf.position.set(i * 0.022, 0.03, -0.068);
      tf.rotation.x = -Math.PI / 2 + 0.45;
      tf.rotation.z = i * -0.18;
      tailPivot.add(tf);
    }

    // Realistic bird legs + 3 forward splayed toes + rear hallux
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.135, 8));
    const toeGeo = trackGeo(new THREE.CapsuleGeometry(0.006, 0.048, 4, 6));
    for (const lx of [-0.048, 0.048]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.13, 0.01);
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.y = -0.06;
      lp.add(leg);
      for (const ang of [-0.45, 0, 0.45]) {
        const toe = new THREE.Mesh(toeGeo, beakMat);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = ang;
        toe.position.set(Math.sin(ang) * 0.024, -0.124, Math.cos(ang) * 0.028);
        lp.add(toe);
      }
      bodyPivot.add(lp);
      legPivots.push(lp);
    }
    root.scale.setScalar(1.08);
  } else if (petId === 'kappa') {
    // 4. RIVER KAPPA — Japanese Folklore River Spirit (~0.56m tall)
    const shellTex = trackTex(createPetCoatTexture('kappa_shell'));
    const skinTex = trackTex(createPetCoatTexture('kappa_skin'));
    const skinMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#8ad492', map: skinTex, roughness: 0.48, metalness: 0.06 }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d7c982', roughness: 0.65, metalness: 0.04 }),
    );
    const shellMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b9e66', map: shellTex, roughness: 0.42, metalness: 0.16 }),
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e6d8ad', roughness: 0.52, metalness: 0.08 }),
    );
    const waterMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#22d3ee',
        emissive: new THREE.Color('#0891b2'),
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const hairMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1b2b20', roughness: 0.82, metalness: 0.04 }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d8a642', roughness: 0.36, metalness: 0.1 }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.18, 10, 14)), skinMat);
    torso.position.set(0, 0.25, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), bellyMat);
    belly.scale.set(0.92, 1.15, 0.58);
    belly.position.set(0, 0.24, 0.072);
    bodyPivot.add(belly);

    // Sculpted hexagonal river-turtle carapace shell + pale rim
    const shell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), shellMat);
    shell.rotation.x = -Math.PI / 2;
    shell.scale.set(0.94, 1.18, 0.68);
    shell.position.set(0, 0.27, -0.045);
    bodyPivot.add(shell);

    const shellRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.132, 0.018, 8, 18)), rimMat);
    shellRim.scale.set(0.96, 1.24, 1.0);
    shellRim.position.set(0, 0.27, -0.088);
    bodyPivot.add(shellRim);

    // Head with iconic Japanese water dish crown + bobbed dark hair fringe + duck beak
    headPivot.position.set(0, 0.44, 0.015);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 12)), skinMat);
    skull.scale.set(1.06, 0.88, 1.0);
    headPivot.add(skull);

    // Signature recessed water dish (Sara)
    const dishRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.014, 8, 18)), rimMat);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.set(0, 0.078, 0);
    headPivot.add(dishRim);

    const waterPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.062, 16)), waterMat);
    waterPool.rotation.x = -Math.PI / 2;
    waterPool.position.set(0, 0.076, 0);
    headPivot.add(waterPool);

    // Surrounding dark river-spirit hair fringe
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const strand = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.075, 5)), hairMat);
      strand.position.set(Math.cos(a) * 0.086, 0.048, Math.sin(a) * 0.084);
      strand.rotation.x = Math.PI + Math.sin(a) * 0.25;
      strand.rotation.z = -Math.cos(a) * 0.25;
      headPivot.add(strand);
    }

    const beak = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.042, 0.082, 8)), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.12;
    beak.scale.set(1.18, 1.0, 0.52);
    beak.position.set(0, -0.015, 0.098);
    headPivot.add(beak);
    addEyes(headPivot, 0.046, 0.018, 0.078, 0.016, eyeDarkMat);

    // 2 Webbed Arms + 2 Webbed Feet
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.13, 6, 8));
    const handGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.02, 0.072));
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, skinMat);
      arm.position.set(s * 0.145, 0.26, 0.02);
      arm.rotation.z = s * 0.52;
      bodyPivot.add(arm);
      const hand = new THREE.Mesh(handGeo, beakMat);
      hand.position.set(s * 0.195, 0.18, 0.045);
      bodyPivot.add(hand);
    }
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.095, 6, 8));
    const footGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.02, 0.115));
    for (const lx of [-0.068, 0.068]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.14, 0.01);
      const leg = new THREE.Mesh(legGeo, skinMat);
      leg.position.y = -0.055;
      lp.add(leg);
      const foot = new THREE.Mesh(footGeo, beakMat);
      foot.position.set(0, -0.125, 0.032);
      lp.add(foot);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }
    root.scale.setScalar(1.06);
  } else if (petId === 'snake') {
    // 5. EMERALD VIPER — Articulated Undulating Coiled Serpent (~0.62m tall alert posture!)
    const viperTex = trackTex(createPetCoatTexture('viper_scales'));
    const scaleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#4ad47e', map: viperTex, roughness: 0.28, metalness: 0.22 }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c4d88c', roughness: 0.44, metalness: 0.08 }),
    );
    const tongueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#7f1d1d', emissiveIntensity: 0.4, roughness: 0.3 }),
    );

    // Sculpted coiled base resting naturally on the ground
    const coil1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.185, 0.048, 12, 28)), scaleMat);
    coil1.rotation.x = Math.PI / 2;
    coil1.position.set(0, 0.048, 0);
    bodyPivot.add(coil1);

    const coil2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.128, 0.042, 10, 24)), scaleMat);
    coil2.rotation.x = Math.PI / 2;
    coil2.position.set(0, 0.115, 0);
    bodyPivot.add(coil2);

    // Rising articulated S-curve spine segments (undulate smoothly in update!)
    let parentSeg: THREE.Group = bodyPivot;
    const segRadii = [0.042, 0.038, 0.034, 0.031, 0.029, 0.028];
    for (let i = 0; i < segRadii.length; i++) {
      const seg = new THREE.Group();
      seg.position.set(0, i === 0 ? 0.13 : 0.068, i === 0 ? -0.02 : 0.015);
      const mesh = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(segRadii[i], 0.056, 8, 12)),
        scaleMat,
      );
      seg.add(mesh);
      const ventral = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(segRadii[i] * 1.1, 0.068, segRadii[i] * 0.55)),
        bellyMat,
      );
      ventral.position.z = segRadii[i] * 0.72;
      seg.add(ventral);
      parentSeg.add(seg);
      snakeSegments.push(seg);
      parentSeg = seg;
    }

    // Triangular viper head with flared venom glands, brow ridges, vertical-slit amber eyes & flicking tongue
    headPivot.position.set(0, 0.065, 0.02);
    parentSeg.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.068, 0.165, 5)), scaleMat);
    skull.rotation.x = Math.PI / 2;
    skull.scale.set(1.12, 1.0, 0.52);
    skull.position.set(0, 0, 0.048);
    headPivot.add(skull);

    const jaw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.022, 0.105)), bellyMat);
    jaw.position.set(0, -0.02, 0.042);
    headPivot.add(jaw);

    addEyes(headPivot, 0.036, 0.012, 0.064, 0.013, eyeAmberMat);

    forkedTongue = new THREE.Group();
    forkedTongue.position.set(0, -0.012, 0.128);
    const stem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.004, 0.068)), tongueMat);
    stem.position.z = 0.034;
    forkedTongue.add(stem);
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.006, 0.004, 0.028)), tongueMat);
      tip.position.set(s * 0.012, 0, 0.075);
      tip.rotation.y = s * 0.45;
      forkedTongue.add(tip);
    }
    headPivot.add(forkedTongue);

    // Tapered alert tail tip extending from outer coil
    tailPivot.position.set(0.18, 0.042, -0.04);
    bodyPivot.add(tailPivot);
    const tailTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.026, 0.22, 8)), bellyMat);
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.position.set(0, 0, -0.11);
    tailPivot.add(tailTip);
    root.scale.setScalar(1.06);
  } else if (petId === 'butterfly') {
    // 6. MORPHO BUTTERFLY — Iridescent Azure Hovering Butterfly (~0.44m wingspan)
    const wingTex = trackTex(createPetCoatTexture('morpho_wing'));
    const wingMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        map: wingTex,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.35,
        roughness: 0.24,
        metalness: 0.58,
        clearcoat: 0.85,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      }),
    );
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141926', roughness: 0.62, metalness: 0.22 }),
    );

    // Elevate body so it hovers gracefully beside operator shoulder height
    bodyPivot.position.y = 0.52;

    const thorax = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.026, 0.088, 8, 12)), bodyMat);
    thorax.rotation.x = Math.PI / 2;
    bodyPivot.add(thorax);

    const abdomen = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.018, 0.145, 6, 10)), bodyMat);
    abdomen.rotation.x = Math.PI / 2 - 0.18;
    abdomen.position.set(0, -0.02, -0.115);
    bodyPivot.add(abdomen);

    headPivot.position.set(0, 0.008, 0.072);
    bodyPivot.add(headPivot);
    const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 10, 8)), bodyMat);
    headPivot.add(headMesh);
    addEyes(headPivot, 0.018, 0.004, 0.016, 0.009, eyeDarkMat);

    const antGeo = trackGeo(new THREE.CylinderGeometry(0.0025, 0.003, 0.14, 5));
    const clubGeo = trackGeo(new THREE.SphereGeometry(0.007, 6, 6));
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(antGeo, bodyMat);
      ant.position.set(s * 0.032, 0.048, 0.056);
      ant.rotation.set(0.75, 0, s * -0.45);
      headPivot.add(ant);
      const club = new THREE.Mesh(clubGeo, bodyMat);
      club.position.set(s * 0.062, 0.095, 0.105);
      headPivot.add(club);
    }

    // Double-lobed veined Morpho upper + lower wing shapes
    const foreShape = new THREE.Shape();
    foreShape.moveTo(0, 0);
    foreShape.quadraticCurveTo(0.14, 0.22, 0.34, 0.16);
    foreShape.quadraticCurveTo(0.38, 0.04, 0.22, -0.04);
    foreShape.quadraticCurveTo(0.1, -0.06, 0, -0.02);
    foreShape.closePath();
    const foreGeo = trackGeo(new THREE.ShapeGeometry(foreShape, 10));

    const hindShape = new THREE.Shape();
    hindShape.moveTo(0, -0.02);
    hindShape.quadraticCurveTo(0.14, -0.04, 0.24, -0.14);
    hindShape.quadraticCurveTo(0.20, -0.28, 0.06, -0.24);
    hindShape.quadraticCurveTo(-0.01, -0.16, 0, -0.02);
    hindShape.closePath();
    const hindGeo = trackGeo(new THREE.ShapeGeometry(hindShape, 10));

    for (const s of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(s * 0.022, 0.015, 0.02);
      const fore = new THREE.Mesh(foreGeo, wingMat);
      fore.rotation.x = -Math.PI / 2;
      fore.scale.x = s;
      wp.add(fore);

      const hind = new THREE.Mesh(hindGeo, wingMat);
      hind.rotation.x = -Math.PI / 2;
      hind.scale.x = s;
      wp.add(hind);

      bodyPivot.add(wp);
      if (s === -1) wingLeftPivot = wp;
      else wingRightPivot = wp;
    }
  } else {
    // 7. GOLDEN EAGLE — Soaring Adult Bird of Prey (~0.64m wingspan)
    const eagleTex = trackTex(createPetCoatTexture('eagle_feather'));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#7c5334', map: eagleTex, roughness: 0.64, metalness: 0.08 }),
    );
    const goldNapeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d49d3c', roughness: 0.56, metalness: 0.14 }),
    );
    const darkWingMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.68, metalness: 0.08 }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.28, metalness: 0.18 }),
    );

    // Majestic soaring eagle hovers comfortably above ground
    bodyPivot.position.y = 0.62;

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.095, 0.24, 10, 14)), bodyMat);
    torso.rotation.x = Math.PI / 2 - 0.18;
    bodyPivot.add(torso);

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.085, 8, 12)), goldNapeMat);
    neck.position.set(0, 0.06, 0.145);
    neck.rotation.x = 0.62;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.10, 0.215);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.064, 12, 10)), goldNapeMat);
    skull.scale.set(0.92, 0.88, 1.15);
    headPivot.add(skull);

    // Hooked predatory golden-yellow raptor beak
    const cere = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.024, 0.068, 8)), beakMat);
    cere.rotation.x = Math.PI / 2 + 0.16;
    cere.position.set(0, -0.008, 0.082);
    headPivot.add(cere);
    const hook = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.012, 0.036, 6)), darkWingMat);
    hook.rotation.x = Math.PI - 0.28;
    hook.position.set(0, -0.026, 0.112);
    headPivot.add(hook);

    // Fierce raptor brow ridge + sharp golden eyes
    const browGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.012, 0.048));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, darkWingMat);
      brow.position.set(s * 0.038, 0.028, 0.034);
      brow.rotation.z = s * -0.22;
      headPivot.add(brow);
    }
    addEyes(headPivot, 0.042, 0.012, 0.046, 0.012, eyeAmberMat);

    // Broad two-segment soaring wings with distinct splayed primary finger feathers
    const primaryGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.18, 5, 8));
    for (const s of [-1, 1]) {
      const wpInner = new THREE.Group();
      wpInner.position.set(s * 0.075, 0.045, 0.04);

      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.038, 0.18)), bodyMat);
      arm.position.set(s * 0.12, 0.01, -0.02);
      wpInner.add(arm);

      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.23, 0.01, 0);
      const outerPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.028, 0.15)), darkWingMat);
      outerPanel.position.set(s * 0.09, 0.0, -0.02);
      wpOuter.add(outerPanel);

      for (let f = 0; f < 5; f++) {
        const prim = new THREE.Mesh(primaryGeo, f === 0 ? goldNapeMat : darkWingMat);
        prim.scale.set(0.75, 1.0 - f * 0.08, 0.22);
        prim.position.set(s * (0.20 + f * 0.012), 0.01, 0.03 - f * 0.042);
        prim.rotation.z = s * -1.42;
        prim.rotation.y = s * (0.25 - f * 0.16);
        wpOuter.add(prim);
      }

      wpInner.add(wpOuter);
      bodyPivot.add(wpInner);
      if (s === -1) {
        wingLeftPivot = wpInner;
        wingLeftOuterPivot = wpOuter;
      } else {
        wingRightPivot = wpInner;
        wingRightOuterPivot = wpOuter;
      }
    }

    // Fan-shaped banded raptor tail
    tailPivot.position.set(0, -0.02, -0.175);
    bodyPivot.add(tailPivot);
    const tailGeo = trackGeo(new THREE.CapsuleGeometry(0.022, 0.17, 5, 8));
    for (let i = -2; i <= 2; i++) {
      const f = new THREE.Mesh(tailGeo, Math.abs(i) <= 1 ? darkWingMat : bodyMat);
      f.scale.set(0.95, 1.0, 0.2);
      f.rotation.x = Math.PI / 2 - 0.12;
      f.rotation.z = i * 0.2;
      f.position.set(i * 0.032, 0, -0.088);
      tailPivot.add(f);
    }

    // Tucked sharp talons
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.11, 6));
    for (const lx of [-0.046, 0.046]) {
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.set(lx, -0.095, -0.045);
      leg.rotation.x = 0.55;
      bodyPivot.add(leg);
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const isFlyer = petId === 'butterfly' || petId === 'eagle';
  const isSnake = petId === 'snake';
  const isButterfly = petId === 'butterfly';
  const isChick = petId === 'phoenix';
  const baseBodyY = petId === 'eagle' ? 0.62 : petId === 'butterfly' ? 0.52 : 0;

  const update = (timeSec: number, moveSpeed = 0, excited = false) => {
    const moving = moveSpeed > 0.25;
    const rate = moving ? Math.min(13, 6 + moveSpeed * 1.4) : excited ? 5.2 : 2.3;

    if (isFlyer) {
      const bob = Math.sin(timeSec * (isButterfly ? 3.8 : 2.2)) * (isButterfly ? 0.085 : 0.06);
      bodyPivot.position.y = baseBodyY + bob;
      bodyPivot.rotation.z = Math.sin(timeSec * 1.6) * (isButterfly ? 0.16 : 0.09);
      bodyPivot.rotation.x = moving ? 0.18 : Math.cos(timeSec * 1.8) * 0.05;
    } else if (isSnake) {
      bodyPivot.position.y = 0;
      for (let i = 0; i < snakeSegments.length; i++) {
        const seg = snakeSegments[i];
        seg.rotation.z = Math.sin(timeSec * (moving ? 5.2 : 2.4) - i * 0.62) * (0.14 + i * 0.025);
        seg.rotation.x = Math.cos(timeSec * (moving ? 4.4 : 2.0) - i * 0.5) * 0.08;
      }
      if (forkedTongue) {
        const cycle = (timeSec * 0.72) % 1;
        forkedTongue.visible = cycle > 0.72;
        forkedTongue.scale.z = cycle > 0.72 ? Math.sin(((cycle - 0.72) / 0.28) * Math.PI) * 1.25 : 0.01;
      }
    } else if (isChick) {
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate)) * 0.052
        : Math.sin(timeSec * 2.6) * 0.008;
      // Realistic subtle chick pecking / alert scan
      const peck = !moving && Math.sin(timeSec * 1.35) > 0.72 ? 0.34 : 0;
      headPivot.rotation.x = Math.sin(timeSec * 2.2) * 0.08 + peck;
    } else {
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate)) * 0.048
        : excited
          ? Math.abs(Math.sin(timeSec * 4.8)) * 0.04
          : Math.sin(timeSec * 2.0) * 0.008;
    }

    const breath = Math.sin(timeSec * 2.1) * 0.02;
    bodyPivot.scale.set(1 + breath * 0.4, 1 + breath, 1 + breath * 0.3);

    headPivot.rotation.y = Math.sin(timeSec * 1.15) * 0.22 + Math.sin(timeSec * 0.45) * 0.08;
    if (!isChick) {
      headPivot.rotation.x = Math.sin(timeSec * 1.8) * 0.065 + (excited ? -0.14 : 0);
    }
    headPivot.rotation.z = Math.sin(timeSec * 0.85) * 0.08;

    tailPivot.rotation.y = Math.sin(timeSec * (moving ? 6.4 : 2.6)) * 0.36;
    tailPivot.rotation.z = Math.cos(timeSec * 2.1) * 0.10;

    if (wingLeftPivot && wingRightPivot) {
      const flapAmp = isButterfly
        ? 0.92
        : moving || excited
          ? 0.56
          : petId === 'eagle'
            ? 0.28
            : 0.22;
      const flapFreq = isButterfly
        ? 11.5
        : moving || excited
          ? 6.4
          : petId === 'eagle'
            ? 2.2
            : 3.1;
      const innerFlap = Math.sin(timeSec * flapFreq) * flapAmp + (isButterfly ? 0.12 : 0.16);
      const outerFold = Math.sin(timeSec * flapFreq - 0.55) * (flapAmp * 0.65) - 0.1;
      wingLeftPivot.rotation.z = -innerFlap;
      wingRightPivot.rotation.z = innerFlap;
      if (wingLeftOuterPivot && wingRightOuterPivot) {
        wingLeftOuterPivot.rotation.z = -outerFold;
        wingRightOuterPivot.rotation.z = outerFold;
      }
    }

    for (let i = 0; i < legPivots.length; i++) {
      const phase = i === 0 || i === 3 ? 0 : Math.PI;
      legPivots[i].rotation.x = moving ? Math.sin(timeSec * rate + phase) * 0.46 : Math.sin(timeSec * 1.6 + phase) * 0.025;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, petId, update, dispose };
}
