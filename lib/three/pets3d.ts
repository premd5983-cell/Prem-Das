import * as THREE from 'three';
import { PetId } from '@/lib/world/types';

export interface CompanionPetRig3D {
  root: THREE.Group;
  petId: Exclude<PetId, 'none'>;
  update: (timeSec: number, moveSpeed?: number, excited?: boolean) => void;
  dispose: () => void;
}

/**
 * Generates a subtle procedural organic fur / reptilian scale CanvasTexture (sRGB)
 * so every small companion pet looks tactile and realistic instead of flat plastic.
 */
function createPetCoatTexture(
  kind:
    | 'scales'
    | 'equine'
    | 'cat_fur'
    | 'lion_fur'
    | 'tiger_fur'
    | 'wolf_fur'
    | 'fox_fur'
    | 'dog_fur'
    | 'rabbit_fur'
    | 'phoenix_feather',
): THREE.CanvasTexture | null {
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
        ctx.strokeStyle = 'rgba(218, 165, 76, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  } else if (kind === 'equine') {
    ctx.fillStyle = '#eceff4';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = (i * 53.7) % 256;
      const y = (i * 97.1) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(215, 224, 236, 0.35)' : 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(x, y, 4, 2);
    }
  } else if (kind === 'cat_fur') {
    ctx.fillStyle = '#6c727c';
    ctx.fillRect(0, 0, 256, 256);
    for (let s = 0; s < 10; s++) {
      ctx.fillStyle = 'rgba(42, 46, 54, 0.34)';
      ctx.fillRect(0, s * 26, 256, 9);
    }
    for (let i = 0; i < 1400; i++) {
      const x = (i * 37.9) % 256;
      const y = (i * 83.3) % 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(210, 214, 222, 0.22)' : 'rgba(38, 42, 48, 0.22)';
      ctx.fillRect(x, y, 2, 5);
    }
  } else if (kind === 'tiger_fur') {
    ctx.fillStyle = '#d97a29';
    ctx.fillRect(0, 0, 256, 256);
    for (let s = 0; s < 12; s++) {
      ctx.fillStyle = 'rgba(26, 20, 18, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, s * 22);
      ctx.lineTo(256, s * 22 + (s % 2 === 0 ? 5 : -5));
      ctx.lineTo(256, s * 22 + 8);
      ctx.lineTo(0, s * 22 + 9);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(252, 198, 128, 0.24)' : 'rgba(130, 62, 18, 0.2)';
      ctx.fillRect((i * 43.1) % 256, (i * 71.3) % 256, 2, 5);
    }
  } else if (kind === 'wolf_fur') {
    ctx.fillStyle = '#7c8691';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(225, 232, 240, 0.30)' : 'rgba(46, 52, 62, 0.26)';
      ctx.fillRect((i * 39.7) % 256, (i * 67.3) % 256, 2, 6);
    }
  } else if (kind === 'fox_fur') {
    ctx.fillStyle = '#c95a24';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 140, 74, 0.28)' : 'rgba(132, 46, 16, 0.24)';
      ctx.fillRect((i * 47.3) % 256, (i * 89.1) % 256, 2, 5);
    }
  } else if (kind === 'dog_fur') {
    ctx.fillStyle = '#8b5e36';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(36, 30, 28, 0.42)';
    ctx.fillRect(0, 0, 256, 108);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210, 158, 96, 0.25)' : 'rgba(44, 34, 28, 0.22)';
      ctx.fillRect((i * 41.9) % 256, (i * 61.7) % 256, 2, 5);
    }
  } else if (kind === 'rabbit_fur') {
    ctx.fillStyle = '#e8e4dc';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(188, 178, 164, 0.25)';
      ctx.fillRect((i * 51.1) % 256, (i * 77.9) % 256, 3, 4);
    }
  } else if (kind === 'phoenix_feather') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#c8321c');
    grad.addColorStop(0.55, '#e86f1c');
    grad.addColorStop(1, '#f2b830');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 12; col++) {
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(col * 22 + (row % 2) * 11, row * 16, 10, 0, Math.PI, false);
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = '#c99754';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 41.3) % 256;
      const y = (i * 73.9) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(232, 192, 128, 0.28)' : 'rgba(148, 102, 44, 0.24)';
      ctx.fillRect(x, y, 2, 5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates a procedural sRGB dragon wing membrane texture with ember-warm inner glow,
 * leathery dark border shading, and branching organic veins.
 */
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

  // Branching organic wing veins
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

  // Fine leather grain speckles
  for (let i = 0; i < 800; i++) {
    const x = (i * 47.3) % 256;
    const y = (i * 89.7) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 180, 110, 0.08)' : 'rgba(12, 6, 8, 0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a realistic, compact, knee-high 3D companion pet (Dragon, Unicorn, Cat, or Lion).
 * Every pet is pivoted at bottom-center (y = 0 at paws/hooves) and sized naturally small (~0.38m–0.56m tall).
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
  const legPivots: THREE.Group[] = [];

  const eyeDarkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#12151c',
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
    }),
  );
  const eyeAmberMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#d98a1c',
      emissive: new THREE.Color('#7a4408'),
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    }),
  );
  const collarGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4a246',
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  const collarStrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b323d',
      roughness: 0.72,
      metalness: 0.15,
    }),
  );

  const catchlightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
    }),
  );
  const socketRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1d22',
      roughness: 0.72,
      metalness: 0.05,
    }),
  );

  // Helper to attach realistic glossy eyes with cornea catchlight dots & depth rim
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
      glint.position.set(s * x + radius * 0.26, y + radius * 0.3, z + radius * 0.84);
      parent.add(glint);
    }
  };

  if (petId === 'dragon') {
    // 1. EMBER DRAKE — Small Realistic Armored Dragon (~0.46m tall)
    const scaleTex = trackTex(createPetCoatTexture('scales'));
    const wingTex = trackTex(createDragonWingTexture());
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#9ad8c4',
        map: scaleTex,
        roughness: 0.36,
        metalness: 0.28,
      }),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4a668',
        roughness: 0.56,
        metalness: 0.16,
      }),
    );
    const hornMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e6dcc5',
        roughness: 0.32,
        metalness: 0.16,
      }),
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

    // Sculpted sinuous torso + armored belly plates
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.28, 10, 14)), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.24, 0);
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 8, 12)), bellyMat);
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, 0.20, 0.01);
    bodyPivot.add(belly);

    // Dorsal crest ridge spines along back
    const spineGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.065, 5));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spineGeo, hornMat);
      sp.position.set(0, 0.355 - i * 0.008, 0.13 - i * 0.055);
      sp.rotation.x = -0.35;
      bodyPivot.add(sp);
    }

    // Arched neck + detailed reptilian head + snout + twin swept horns
    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.062, 0.14, 8, 10)), bodyMat);
    neck.position.set(0, 0.34, 0.18);
    neck.rotation.x = 0.42;
    bodyPivot.add(neck);

    headPivot.position.set(0, 0.43, 0.24);
    bodyPivot.add(headPivot);

    // Sculpted head + tapered snout, flared nostrils, brow ridges & swept horns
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
    const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 6));
    const cheekHornGeo = trackGeo(new THREE.ConeGeometry(0.012, 0.068, 6));
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.019, 0.14, 8));
    for (const s of [-1, 1]) {
      const brow = new THREE.Mesh(browGeo, hornMat);
      brow.position.set(s * 0.046, 0.042, 0.045);
      brow.rotation.set(Math.PI / 2 - 0.18, s * 0.25, 0);
      headPivot.add(brow);

      const nostril = new THREE.Mesh(nostrilGeo, hornMat);
      nostril.position.set(s * 0.022, 0.012, 0.155);
      headPivot.add(nostril);

      const cheekHorn = new THREE.Mesh(cheekHornGeo, hornMat);
      cheekHorn.position.set(s * 0.064, -0.012, -0.024);
      cheekHorn.rotation.set(-0.98, 0, s * -0.82);
      headPivot.add(cheekHorn);

      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(s * 0.048, 0.072, -0.052);
      horn.rotation.set(-0.96, 0, s * -0.28);
      headPivot.add(horn);
    }
    addEyes(headPivot, 0.054, 0.016, 0.068, 0.018, eyeAmberMat);

    // Subtle brass-gold collar ring hugging base of dragon neck
    const collarBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.076, 0.010, 6, 18)), collarGoldMat);
    collarBand.rotation.x = Math.PI / 2 - 0.35;
    collarBand.position.set(0, 0.31, 0.16);
    bodyPivot.add(collarBand);

    // 4 Muscular Dragon Legs + Claws
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.13, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
    const legCoords: Array<[number, number]> = [
      [-0.095, 0.12],
      [0.095, 0.12],
      [-0.10, -0.13],
      [0.10, -0.13],
    ];
    for (const [lx, lz] of legCoords) {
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

    // Two-Segment Articulated Dragon Wings (Inner Arm Pivot + Outer Hand/Tip Pivot + Fanned Spars)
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
    const clawSpurGeo = trackGeo(new THREE.ConeGeometry(0.012, 0.052, 6));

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

      // Outer wing joint at elbow/wrist
      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.17, 0.0, 0.0);

      // Clawed thumb spur at wing apex
      const spur = new THREE.Mesh(clawSpurGeo, hornMat);
      spur.position.set(s * 0.01, 0.125, 0.015);
      spur.rotation.z = s * -0.35;
      wpOuter.add(spur);

      // 3 fanned wing-finger bone spars
      const spar1 = new THREE.Mesh(sparLongGeo, bodyMat);
      spar1.position.set(s * 0.14, 0.075, 0);
      spar1.rotation.z = s * -1.78;
      wpOuter.add(spar1);

      const spar2 = new THREE.Mesh(sparMidGeo, bodyMat);
      spar2.position.set(s * 0.09, 0.0, -0.005);
      spar2.rotation.z = s * -2.28;
      wpOuter.add(spar2);

      const spar3 = new THREE.Mesh(sparMidGeo, bodyMat);
      spar3.scale.set(0.85, 0.82, 0.85);
      spar3.position.set(s * 0.04, -0.02, -0.008);
      spar3.rotation.z = s * -2.72;
      wpOuter.add(spar3);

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

    // Long Tapered Dragon Tail + Spade Tip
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
  } else if (petId === 'unicorn') {
    // 2. CELESTIA FOAL — Small Realistic Miniature Unicorn (~0.54m tall)
    const coatTex = trackTex(createPetCoatTexture('equine'));
    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2f5f9',
        map: coatTex,
        roughness: 0.56,
        metalness: 0.06,
      }),
    );
    const maneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d8e3f2',
        roughness: 0.62,
        metalness: 0.14,
      }),
    );
    const hornMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e8c468',
        roughness: 0.22,
        metalness: 0.72,
        clearcoat: 0.9,
      }),
    );
    const hoofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#323844',
        roughness: 0.32,
        metalness: 0.22,
      }),
    );

    // Sculpted compact equine barrel torso
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.115, 0.27, 10, 16)), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.31, 0);
    bodyPivot.add(torso);

    // Graceful arched equine neck
    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.064, 0.17, 8, 12)), coatMat);
    neck.position.set(0, 0.43, 0.16);
    neck.rotation.x = 0.45;
    bodyPivot.add(neck);

    // Flowing sculpted crest mane
    for (let i = 0; i < 5; i++) {
      const lock = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.028, 0.075, 6, 8)), maneMat);
      lock.position.set(0, 0.50 - i * 0.032, 0.15 - i * 0.028);
      lock.rotation.x = -0.35;
      bodyPivot.add(lock);
    }

    // Refined equine head + muzzle + ears + spiraled pearl-gold alicorn horn
    headPivot.position.set(0, 0.52, 0.23);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 12, 10)), coatMat);
    skull.scale.set(0.86, 0.95, 1.12);
    headPivot.add(skull);

    const muzzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.056, 0.135, 10)), coatMat);
    muzzle.rotation.x = Math.PI / 2 + 0.28;
    muzzle.position.set(0, -0.038, 0.095);
    headPivot.add(muzzle);

    const earGeo = trackGeo(new THREE.ConeGeometry(0.022, 0.072, 6));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.position.set(s * 0.042, 0.088, -0.018);
      ear.rotation.z = s * -0.18;
      headPivot.add(ear);
    }

    // Realistic tapered gold-pearl Unicorn Horn
    const alicorn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.019, 0.155, 10)), hornMat);
    alicorn.position.set(0, 0.095, 0.068);
    alicorn.rotation.x = 0.62;
    headPivot.add(alicorn);
    addEyes(headPivot, 0.052, 0.01, 0.058, 0.016, eyeDarkMat);

    // 4 Slender Equine Legs + Dark Glossy Hooves
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.24, 8));
    const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.029, 0.045, 8));
    const legCoords: Array<[number, number]> = [
      [-0.078, 0.12],
      [0.078, 0.12],
      [-0.082, -0.13],
      [0.082, -0.13],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.26, lz);
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.y = -0.11;
      lp.add(leg);
      const hoof = new THREE.Mesh(hoofGeo, hoofMat);
      hoof.position.y = -0.238;
      lp.add(hoof);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Flowing Equine Tail
    tailPivot.position.set(0, 0.31, -0.19);
    bodyPivot.add(tailPivot);
    const tailUpper = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.036, 0.19, 6, 10)), maneMat);
    tailUpper.position.set(0, -0.09, -0.05);
    tailUpper.rotation.x = 0.42;
    tailPivot.add(tailUpper);
  } else if (petId === 'cat') {
    // 3. SHADOW LYNX — Small Realistic Sleek Cat (~0.36m tall)
    const furTex = trackTex(createPetCoatTexture('cat_fur'));
    const furMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#88909c',
        map: furTex,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    const chestWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dfe3ea',
        roughness: 0.82,
        metalness: 0.02,
      }),
    );
    const innerEarMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#c99aa2',
        roughness: 0.75,
        metalness: 0.02,
      }),
    );

    // Compact sleek feline body
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.22, 10, 14)), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.19, 0);
    bodyPivot.add(torso);

    const chestBib = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), chestWhiteMat);
    chestBib.position.set(0, 0.19, 0.11);
    bodyPivot.add(chestBib);

    // Tactical brass collar + tag
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.012, 8, 16)), collarStrapMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.255, 0.125);
    bodyPivot.add(collar);

    const tag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 10)), collarGoldMat);
    tag.rotation.x = Math.PI / 2;
    tag.position.set(0, 0.23, 0.19);
    bodyPivot.add(tag);

    // Expressive feline head + pointed ears + muzzle + dark nose
    headPivot.position.set(0, 0.30, 0.16);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.084, 12, 10)), furMat);
    skull.scale.set(1.06, 0.94, 0.98);
    headPivot.add(skull);

    const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 8)), chestWhiteMat);
    muzzle.scale.set(1.15, 0.8, 0.9);
    muzzle.position.set(0, -0.02, 0.068);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 6)), innerEarMat);
    nose.position.set(0, -0.008, 0.104);
    headPivot.add(nose);

    const earGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.078, 4));
    const innerGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.052, 4));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(s * 0.054, 0.084, 0.0);
      ear.rotation.z = s * -0.22;
      headPivot.add(ear);
      const inner = new THREE.Mesh(innerGeo, innerEarMat);
      inner.position.set(s * 0.054, 0.080, 0.012);
      inner.rotation.z = s * -0.22;
      headPivot.add(inner);
    }
    addEyes(headPivot, 0.036, 0.014, 0.072, 0.016, eyeAmberMat);

    // 4 Agile Cat Legs + White Paws
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.024, 0.11, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.027, 8, 6));
    const legCoords: Array<[number, number]> = [
      [-0.058, 0.095],
      [0.058, 0.095],
      [-0.062, -0.105],
      [0.062, -0.105],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.155, lz);
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.y = -0.068;
      lp.add(leg);
      const paw = new THREE.Mesh(pawGeo, chestWhiteMat);
      paw.scale.set(1.0, 0.65, 1.25);
      paw.position.set(0, -0.138, 0.012);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Graceful Curved Upright Cat Tail
    tailPivot.position.set(0, 0.21, -0.16);
    bodyPivot.add(tailPivot);
    const tailBase = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.020, 0.22, 6, 8)), furMat);
    tailBase.position.set(0, 0.10, -0.07);
    tailBase.rotation.x = -0.55;
    tailPivot.add(tailBase);
    const tailTip = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.017, 0.11, 6, 8)), chestWhiteMat);
    tailTip.position.set(0, 0.21, -0.12);
    tailTip.rotation.x = 0.22;
    tailPivot.add(tailTip);
  } else if (petId === 'lion') {
    // 4. SAVANNA CUB — Small Realistic Lion Cub (~0.44m tall)
    const lionTex = trackTex(createPetCoatTexture('lion_fur'));
    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4a35c',
        map: lionTex,
        roughness: 0.76,
        metalness: 0.04,
      }),
    );
    const maneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#7a4b24',
        roughness: 0.86,
        metalness: 0.03,
      }),
    );
    const muzzleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ecd3a4',
        roughness: 0.78,
        metalness: 0.02,
      }),
    );
    const noseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#2d221c',
        roughness: 0.42,
        metalness: 0.08,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.112, 0.26, 10, 14)), coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.24, 0);
    bodyPivot.add(torso);

    headPivot.position.set(0, 0.34, 0.19);
    bodyPivot.add(headPivot);

    const maneLockGeo = trackGeo(new THREE.SphereGeometry(0.056, 8, 8));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lock = new THREE.Mesh(maneLockGeo, maneMat);
      lock.scale.set(0.95, 1.15, 1.15);
      lock.position.set(Math.cos(a) * 0.086, Math.sin(a) * 0.084 - 0.005, -0.018);
      headPivot.add(lock);
    }
    const chestMane = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), maneMat);
    chestMane.scale.set(1.05, 1.0, 0.9);
    chestMane.position.set(0, -0.065, -0.028);
    headPivot.add(chestMane);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.086, 12, 10)), coatMat);
    skull.scale.set(1.02, 0.96, 1.06);
    skull.position.set(0, 0, 0.028);
    headPivot.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.064, 0.082)), muzzleMat);
    snout.position.set(0, -0.022, 0.098);
    headPivot.add(snout);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.020, 8, 6)), noseMat);
    nose.scale.set(1.25, 0.78, 0.85);
    nose.position.set(0, -0.002, 0.138);
    headPivot.add(nose);

    const earGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 6));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(s * 0.068, 0.075, 0.012);
      headPivot.add(ear);
    }
    addEyes(headPivot, 0.042, 0.018, 0.104, 0.016, eyeAmberMat);

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.135, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.040, 8, 6));
    const legCoords: Array<[number, number]> = [
      [-0.082, 0.115],
      [0.082, 0.115],
      [-0.086, -0.125],
      [0.086, -0.125],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.195, lz);
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.y = -0.085;
      lp.add(leg);
      const paw = new THREE.Mesh(pawGeo, muzzleMat);
      paw.scale.set(1.0, 0.62, 1.25);
      paw.position.set(0, -0.17, 0.015);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    tailPivot.position.set(0, 0.23, -0.19);
    bodyPivot.add(tailPivot);
    const tailShaft = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.016, 0.25, 6, 8)), coatMat);
    tailShaft.position.set(0, -0.04, -0.12);
    tailShaft.rotation.x = Math.PI / 2 - 0.35;
    tailPivot.add(tailShaft);

    const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.036, 0.085, 8)), maneMat);
    tuft.rotation.x = -Math.PI / 2 - 0.35;
    tuft.position.set(0, -0.08, -0.26);
    tailPivot.add(tuft);
  } else if (petId === 'phoenix') {
    // 5. SOLAR CHICK — Small Realistic Mini Phoenix (~0.38m tall)
    const featherTex = trackTex(createPetCoatTexture('phoenix_feather'));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dc4520',
        map: featherTex,
        roughness: 0.48,
        metalness: 0.14,
      }),
    );
    const goldPlumeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2b830',
        roughness: 0.36,
        metalness: 0.28,
      }),
    );
    const beakMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e6b85c',
        roughness: 0.34,
        metalness: 0.18,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), bodyMat);
    torso.scale.set(0.88, 1.05, 1.25);
    torso.position.set(0, 0.22, 0);
    bodyPivot.add(torso);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 10, 8)), goldPlumeMat);
    chest.position.set(0, 0.20, 0.075);
    bodyPivot.add(chest);

    headPivot.position.set(0, 0.34, 0.095);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), bodyMat);
    headPivot.add(skull);

    const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.024, 0.082, 6)), beakMat);
    beak.rotation.x = Math.PI / 2 + 0.18;
    beak.position.set(0, -0.012, 0.086);
    headPivot.add(beak);

    // Swept phoenix head crest plumes
    const crestGeo = trackGeo(new THREE.ConeGeometry(0.014, 0.11, 5));
    for (let i = -1; i <= 1; i++) {
      const crest = new THREE.Mesh(crestGeo, goldPlumeMat);
      crest.position.set(i * 0.022, 0.072, -0.026);
      crest.rotation.set(-0.82, 0, i * -0.2);
      headPivot.add(crest);
    }
    addEyes(headPivot, 0.044, 0.012, 0.046, 0.014, eyeDarkMat);

    // Two-segment feathered articulated phoenix wings
    const featherGeo = trackGeo(new THREE.CapsuleGeometry(0.022, 0.13, 5, 8));
    for (const s of [-1, 1]) {
      const wpInner = new THREE.Group();
      wpInner.position.set(s * 0.082, 0.25, 0.02);

      const innerBase = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.026, 0.12, 6, 8)), bodyMat);
      innerBase.rotation.z = s * -1.25;
      innerBase.position.set(s * 0.065, 0.03, 0);
      wpInner.add(innerBase);

      for (let f = 0; f < 3; f++) {
        const sec = new THREE.Mesh(featherGeo, f === 0 ? goldPlumeMat : bodyMat);
        sec.position.set(s * (0.06 + f * 0.032), -0.02 - f * 0.01, -0.01 - f * 0.012);
        sec.rotation.z = s * (-1.9 + f * 0.16);
        sec.scale.set(0.95, 1.0, 0.35);
        wpInner.add(sec);
      }

      const wpOuter = new THREE.Group();
      wpOuter.position.set(s * 0.13, 0.04, 0);
      for (let f = 0; f < 4; f++) {
        const prim = new THREE.Mesh(featherGeo, f % 2 === 0 ? goldPlumeMat : bodyMat);
        prim.position.set(s * (0.065 + f * 0.026), 0.01 - f * 0.022, -0.008 - f * 0.012);
        prim.rotation.z = s * (-1.55 - f * 0.18);
        prim.scale.set(0.82, 1.15 - f * 0.08, 0.30);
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

    // 2 Slender bird legs + talons
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.14, 6));
    const clawGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.014, 0.068));
    for (const lx of [-0.048, 0.048]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.13, 0.01);
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.y = -0.065;
      lp.add(leg);
      const claw = new THREE.Mesh(clawGeo, beakMat);
      claw.position.set(0, -0.125, 0.015);
      lp.add(claw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Long flowing twin golden tail streamers
    tailPivot.position.set(0, 0.19, -0.12);
    bodyPivot.add(tailPivot);
    const plumeGeo = trackGeo(new THREE.ConeGeometry(0.028, 0.36, 6));
    for (const s of [-1, 0, 1]) {
      const plume = new THREE.Mesh(plumeGeo, s === 0 ? bodyMat : goldPlumeMat);
      plume.rotation.x = -Math.PI / 2 - 0.22;
      plume.rotation.z = s * 0.14;
      plume.position.set(s * 0.036, -0.03, -0.17);
      tailPivot.add(plume);
    }
  } else if (petId === 'rabbit') {
    // 6. SNOW HARE — Small Realistic Companion Rabbit (~0.30m tall)
    const furTex = trackTex(createPetCoatTexture('rabbit_fur'));
    const furMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ece8e0',
        map: furTex,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );
    const pinkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#dba7b0',
        roughness: 0.72,
        metalness: 0.02,
      }),
    );

    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 12, 10)), furMat);
    torso.scale.set(0.95, 0.92, 1.25);
    torso.position.set(0, 0.135, 0);
    bodyPivot.add(torso);

    headPivot.position.set(0, 0.225, 0.125);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.076, 12, 10)), furMat);
    skull.scale.set(0.96, 0.94, 1.12);
    headPivot.add(skull);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 8, 6)), pinkMat);
    nose.position.set(0, -0.012, 0.082);
    headPivot.add(nose);

    // Tall realistic rabbit ears with soft pink inner planes
    const earGeo = trackGeo(new THREE.CapsuleGeometry(0.021, 0.125, 6, 8));
    const innerGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.095, 6, 6));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(s * 0.036, 0.118, -0.012);
      ear.rotation.set(-0.18, 0, s * -0.15);
      headPivot.add(ear);
      const inner = new THREE.Mesh(innerGeo, pinkMat);
      inner.position.set(s * 0.036, 0.115, 0.002);
      inner.rotation.set(-0.18, 0, s * -0.15);
      headPivot.add(inner);
    }
    addEyes(headPivot, 0.044, 0.014, 0.056, 0.015, eyeDarkMat);

    // Compact front paws + hind haunches
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 6));
    const legCoords: Array<[number, number, number]> = [
      [-0.052, 0.085, 1.0],
      [0.052, 0.085, 1.0],
      [-0.076, -0.065, 1.45],
      [0.076, -0.065, 1.45],
    ];
    for (const [lx, lz, zScale] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.06, lz);
      const paw = new THREE.Mesh(pawGeo, furMat);
      paw.scale.set(0.95, 0.65, zScale);
      paw.position.y = -0.032;
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Fluffy cotton bobtail
    tailPivot.position.set(0, 0.13, -0.145);
    bodyPivot.add(tailPivot);
    const bob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), furMat);
    tailPivot.add(bob);
  } else {
    // 7–10. REALISTIC SMALL QUADRUPEDS: DOG (K9 Shepherd), WOLF PUP, FOX (Red Vixen), TIGER CUB
    const coatKind =
      petId === 'tiger'
        ? 'tiger_fur'
        : petId === 'wolf'
          ? 'wolf_fur'
          : petId === 'fox'
            ? 'fox_fur'
            : 'dog_fur';
    const coatTex = trackTex(createPetCoatTexture(coatKind));
    const coatHex =
      petId === 'tiger'
        ? '#e0832e'
        : petId === 'wolf'
          ? '#8e9aa6'
          : petId === 'fox'
            ? '#cf5d26'
            : '#9b6b3e';
    const accentHex =
      petId === 'tiger'
        ? '#f4e6d2'
        : petId === 'wolf'
          ? '#dce4ec'
          : petId === 'fox'
            ? '#f2eee8'
            : '#2c2522';
    const pawHex = petId === 'fox' ? '#231f1e' : accentHex;
    const isFox = petId === 'fox';
    const isTiger = petId === 'tiger';
    const scaleH = isFox ? 0.86 : 1.0;

    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: coatHex,
        map: coatTex,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.8,
        metalness: 0.02,
      }),
    );
    const pawMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: pawHex,
        roughness: 0.76,
        metalness: 0.04,
      }),
    );
    const noseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1e1b1a',
        roughness: 0.35,
        metalness: 0.1,
      }),
    );

    const torso = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.098 * scaleH, 0.25 * scaleH, 10, 14)),
      coatMat,
    );
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.23 * scaleH, 0);
    bodyPivot.add(torso);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082 * scaleH, 10, 8)), accentMat);
    chest.position.set(0, 0.22 * scaleH, 0.115 * scaleH);
    bodyPivot.add(chest);

    if (petId === 'dog') {
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.075, 0.013, 8, 16)), collarStrapMat);
      collar.rotation.x = Math.PI / 2 - 0.38;
      collar.position.set(0, 0.285, 0.135);
      bodyPivot.add(collar);
      const tag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 10)), collarGoldMat);
      tag.rotation.x = Math.PI / 2;
      tag.position.set(0, 0.258, 0.205);
      bodyPivot.add(tag);
    }

    headPivot.position.set(0, 0.335 * scaleH, 0.18 * scaleH);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082 * scaleH, 12, 10)), coatMat);
    skull.scale.set(isTiger ? 1.08 : 0.96, 0.94, 1.08);
    headPivot.add(skull);

    const snoutLen = isTiger ? 0.078 : isFox ? 0.125 : 0.105;
    const snout = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.068 * scaleH, 0.052 * scaleH, snoutLen * scaleH)),
      accentMat,
    );
    snout.position.set(0, -0.02 * scaleH, 0.082 * scaleH);
    headPivot.add(snout);

    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017 * scaleH, 8, 6)), noseMat);
    nose.position.set(0, -0.006 * scaleH, (0.082 + snoutLen * 0.5) * scaleH);
    headPivot.add(nose);

    const earGeo = isTiger
      ? trackGeo(new THREE.SphereGeometry(0.028, 8, 6))
      : trackGeo(new THREE.ConeGeometry(0.032 * scaleH, (isFox ? 0.10 : 0.084) * scaleH, 5));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.position.set(s * 0.052 * scaleH, 0.085 * scaleH, -0.006);
      ear.rotation.z = s * -0.18;
      headPivot.add(ear);
    }
    addEyes(headPivot, 0.038 * scaleH, 0.016 * scaleH, 0.072 * scaleH, 0.015 * scaleH, eyeAmberMat);

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.029 * scaleH, 0.135 * scaleH, 6, 8));
    const pawGeo = trackGeo(new THREE.SphereGeometry(0.034 * scaleH, 8, 6));
    const legCoords: Array<[number, number]> = [
      [-0.072 * scaleH, 0.11 * scaleH],
      [0.072 * scaleH, 0.11 * scaleH],
      [-0.076 * scaleH, -0.115 * scaleH],
      [0.076 * scaleH, -0.115 * scaleH],
    ];
    for (const [lx, lz] of legCoords) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.185 * scaleH, lz);
      const leg = new THREE.Mesh(legGeo, isFox ? pawMat : coatMat);
      leg.position.y = -0.082 * scaleH;
      lp.add(leg);
      const paw = new THREE.Mesh(pawGeo, pawMat);
      paw.scale.set(1.0, 0.62, 1.25);
      paw.position.set(0, -0.162 * scaleH, 0.014 * scaleH);
      lp.add(paw);
      bodyPivot.add(lp);
      legPivots.push(lp);
    }

    // Species-tailored fluffy / ringed tail
    tailPivot.position.set(0, 0.23 * scaleH, -0.18 * scaleH);
    bodyPivot.add(tailPivot);
    const tailThick = isFox || petId === 'wolf' ? 0.038 : 0.022;
    const tailMesh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(tailThick * scaleH, 0.24 * scaleH, 6, 10)),
      coatMat,
    );
    tailMesh.position.set(0, 0.02 * scaleH, -0.12 * scaleH);
    tailMesh.rotation.x = Math.PI / 2 - (petId === 'dog' ? -0.45 : 0.22);
    tailPivot.add(tailMesh);
    if (isFox || petId === 'wolf') {
      const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042 * scaleH, 8, 8)), accentMat);
      tip.position.set(0, 0.04 * scaleH, -0.25 * scaleH);
      tailPivot.add(tip);
    }
  }

  // Enable grounded shadows across every mesh of the companion pet
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const isRabbit = petId === 'rabbit';
  const isDog = petId === 'dog';

  const update = (timeSec: number, moveSpeed = 0, excited = false) => {
    const moving = moveSpeed > 0.25;
    const rate = moving ? Math.min(13, 6 + moveSpeed * 1.4) : excited ? 5.2 : 2.3;

    if (isRabbit) {
      // Natural lively rabbit hop gait when moving
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate * 0.85)) * 0.11
        : excited
          ? Math.abs(Math.sin(timeSec * 4.6)) * 0.055
          : Math.sin(timeSec * 2.4) * 0.008;
      bodyPivot.rotation.x = moving ? Math.cos(timeSec * rate * 0.85) * 0.16 : 0;
    } else {
      bodyPivot.position.y = moving
        ? Math.abs(Math.sin(timeSec * rate)) * 0.045
        : excited
          ? Math.abs(Math.sin(timeSec * 5.0)) * 0.038
          : Math.sin(timeSec * 2.2) * 0.008;
    }

    // Subtle chest breathing expansion + grounded weight shift
    const breath = Math.sin(timeSec * 2.15) * 0.024;
    bodyPivot.scale.set(1 + breath * 0.45, 1 + breath, 1 + breath * 0.35);

    // Curious organic head scan & periodic gentle tilt
    headPivot.rotation.y = Math.sin(timeSec * 1.12) * 0.20 + Math.sin(timeSec * 0.47) * 0.09;
    headPivot.rotation.x = Math.sin(timeSec * 1.85) * 0.065 + (excited ? -0.14 : 0);
    headPivot.rotation.z = Math.sin(timeSec * 0.86) * 0.09;

    // Enthusiastic dog wag vs graceful feline/drake sway
    const tailFreq = isDog ? (moving ? 9.5 : 5.6) : moving ? 6.5 : 2.9;
    const tailAmp = isDog ? 0.54 : 0.38;
    tailPivot.rotation.y = Math.sin(timeSec * tailFreq) * tailAmp;
    tailPivot.rotation.z = Math.cos(timeSec * 2.3) * 0.12;
    tailPivot.rotation.x = Math.sin(timeSec * 1.7) * 0.06;

    // Two-segment articulated wingbeat cycle (outer wingtip lags inner arm for realistic lift & fold)
    if (wingLeftPivot && wingRightPivot) {
      const flapAmp = moving || excited ? 0.52 : 0.24;
      const flapFreq = moving || excited ? 6.2 : 2.35;
      const innerFlap = Math.sin(timeSec * flapFreq) * flapAmp + 0.16;
      const outerFold = Math.sin(timeSec * flapFreq - 0.62) * (flapAmp * 0.72) - 0.12;
      wingLeftPivot.rotation.z = -innerFlap;
      wingRightPivot.rotation.z = innerFlap;
      wingLeftPivot.rotation.y = Math.sin(timeSec * flapFreq) * 0.08;
      wingRightPivot.rotation.y = -Math.sin(timeSec * flapFreq) * 0.08;
      if (wingLeftOuterPivot && wingRightOuterPivot) {
        wingLeftOuterPivot.rotation.z = -outerFold;
        wingRightOuterPivot.rotation.z = outerFold;
      }
    }

    for (let i = 0; i < legPivots.length; i++) {
      const phase = isRabbit ? (i < 2 ? 0 : Math.PI) : i === 0 || i === 3 ? 0 : Math.PI;
      legPivots[i].rotation.x = moving ? Math.sin(timeSec * rate + phase) * 0.48 : Math.sin(timeSec * 1.6 + phase) * 0.025;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, petId, update, dispose };
}
