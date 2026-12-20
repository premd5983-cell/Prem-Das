import * as THREE from 'three';
import {
  BACKPACKS,
  BackpackId,
  EmoteId,
  ImplantId,
  OPERATORS,
  OPERATOR_SKINS,
  OperatorId,
  OperatorSkinId,
  PlayerPhase,
  VISOR_TINTS,
  VisorTintId,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
} from '@/lib/world/types';
import { WeaponRig3D, buildWeapon3D } from './weapons3d';

export interface HumanPoseInput {
  time: number;
  phase: PlayerPhase | 'showcase';
  speed: number;
  grounded: boolean;
  vy: number;
  crouching: boolean;
  prone?: boolean;
  ads: boolean;
  pitch: number;
  recoil: number;
  reloadProgress: number;
  parachuteOpen: number;
  parachuteSway: number;
  alive: boolean;
  deathTimer: number;
  ragdollPitch?: number;
  ragdollRoll?: number;
  ragdollGrounded?: boolean;
  hitFlash: number;
  muzzleFlash: boolean;
  emote?: EmoteId;
  specialPulse?: number;
  meleeTimer?: number;
  ridingBike?: boolean;
  bikeLean?: number;
}

export interface HumanCharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  weaponMount: THREE.Group;
  parachuteGroup: THREE.Group;
  weaponRig: WeaponRig3D;
  operatorId: OperatorId;
  skinId: OperatorSkinId;
  implantId: ImplantId;
  visorTintId: VisorTintId;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  setWeapon: (weaponId: WeaponId, weaponSkinId: WeaponSkinId, attachments?: WeaponAttachments) => void;
  updatePose: (pose: HumanPoseInput) => void;
  dispose: () => void;
}

interface ProceduralSkinBundle {
  skinDiffTex: THREE.CanvasTexture;
  skinBumpTex: THREE.CanvasTexture;
  irisTex: THREE.CanvasTexture;
  clothBumpTex: THREE.CanvasTexture;
}

const skinCache = new Map<OperatorId, ProceduralSkinBundle>();

export function clearSkinBundleCache() {
  skinCache.forEach((b) => {
    b.skinDiffTex.dispose();
    b.skinBumpTex.dispose();
    b.irisTex.dispose();
    b.clothBumpTex.dispose();
  });
  skinCache.clear();
}

function getProceduralSkinBundle(operatorId: OperatorId): ProceduralSkinBundle | null {
  if (typeof document === 'undefined') return null;
  const cached = skinCache.get(operatorId);
  if (cached) return cached;

  const op = OPERATORS[operatorId] || OPERATORS.kaelen;
  const v = op.visual;

  // 1. Photorealistic procedural skin texture with natural complexion gradients, pores & subtle imperfections (ZERO face pasting!)
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 512;
  diffCanvas.height = 512;
  const ctx = diffCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = v.skinHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle warm subsurface flush zones
    const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 260);
    grad.addColorStop(0, `${v.subsurfaceHex}30`);
    grad.addColorStop(0.65, `${v.skinHex}00`);
    grad.addColorStop(1, '#1a0e0a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Micro skin grain & organic pores
    for (let i = 0; i < 4200; i++) {
      const px = ((i * 73.13) % 512);
      const py = ((i * 191.77) % 512);
      const r = 0.6 + ((i * 0.37) % 1.4);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,228,210,0.06)' : 'rgba(52,24,14,0.07)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const skinDiffTex = new THREE.CanvasTexture(diffCanvas);
  skinDiffTex.colorSpace = THREE.SRGBColorSpace;
  skinDiffTex.wrapS = THREE.RepeatWrapping;
  skinDiffTex.wrapT = THREE.RepeatWrapping;

  // 2. Micro-pore skin normal/bump texture
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 53.7) % 256;
      const y = (i * 137.3) % 256;
      bCtx.fillStyle = i % 2 === 0 ? '#686868' : '#969696';
      bCtx.fillRect(x, y, 1.5, 1.5);
    }
  }
  const skinBumpTex = new THREE.CanvasTexture(bumpCanvas);
  skinBumpTex.wrapS = THREE.RepeatWrapping;
  skinBumpTex.wrapT = THREE.RepeatWrapping;

  // 3. Detailed radial human iris texture with limbal ring, fibers & crisp pupil
  const irisCanvas = document.createElement('canvas');
  irisCanvas.width = 256;
  irisCanvas.height = 256;
  const iCtx = irisCanvas.getContext('2d');
  if (iCtx) {
    // Sclera white with natural subtle veining at edges
    const sclera = iCtx.createRadialGradient(128, 128, 40, 128, 128, 128);
    sclera.addColorStop(0, '#f4f2ef');
    sclera.addColorStop(0.72, '#ebe4de');
    sclera.addColorStop(1, '#cfaba4');
    iCtx.fillStyle = sclera;
    iCtx.fillRect(0, 0, 256, 256);

    // Outer dark limbal ring
    iCtx.fillStyle = '#0f1218';
    iCtx.beginPath();
    iCtx.arc(128, 128, 56, 0, Math.PI * 2);
    iCtx.fill();

    // Colored iris gradient
    const ig = iCtx.createRadialGradient(128, 128, 18, 128, 128, 52);
    ig.addColorStop(0, '#ffffff');
    ig.addColorStop(0.28, v.irisHex);
    ig.addColorStop(0.88, v.irisHex);
    ig.addColorStop(1, '#090b10');
    iCtx.fillStyle = ig;
    iCtx.beginPath();
    iCtx.arc(128, 128, 51, 0, Math.PI * 2);
    iCtx.fill();

    // Radial iris stroma fibers
    iCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    iCtx.lineWidth = 1.2;
    for (let a = 0; a < 48; a++) {
      const ang = (a / 48) * Math.PI * 2;
      iCtx.beginPath();
      iCtx.moveTo(128 + Math.cos(ang) * 20, 128 + Math.sin(ang) * 20);
      iCtx.lineTo(128 + Math.cos(ang) * 49, 128 + Math.sin(ang) * 49);
      iCtx.stroke();
    }

    // Deep jet-black pupil
    iCtx.fillStyle = '#040507';
    iCtx.beginPath();
    iCtx.arc(128, 128, 22, 0, Math.PI * 2);
    iCtx.fill();

    // Dual corneal studio catchlights
    iCtx.fillStyle = 'rgba(255,255,255,0.92)';
    iCtx.beginPath();
    iCtx.arc(116, 114, 7.5, 0, Math.PI * 2);
    iCtx.fill();
    iCtx.fillStyle = 'rgba(255,255,255,0.45)';
    iCtx.beginPath();
    iCtx.arc(140, 138, 3.8, 0, Math.PI * 2);
    iCtx.fill();
  }
  const irisTex = new THREE.CanvasTexture(irisCanvas);
  irisTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Micro-weave ballistic cloth bump map
  const clothCanvas = document.createElement('canvas');
  clothCanvas.width = 128;
  clothCanvas.height = 128;
  const cCtx = clothCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#808080';
    cCtx.fillRect(0, 0, 128, 128);
    cCtx.strokeStyle = '#9a9a9a';
    cCtx.lineWidth = 1;
    for (let i = 0; i < 128; i += 4) {
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, 128);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(0, i);
      cCtx.lineTo(128, i);
      cCtx.stroke();
    }
  }
  const clothBumpTex = new THREE.CanvasTexture(clothCanvas);
  clothBumpTex.wrapS = THREE.RepeatWrapping;
  clothBumpTex.wrapT = THREE.RepeatWrapping;
  clothBumpTex.repeat.set(4, 4);

  const bundle: ProceduralSkinBundle = { skinDiffTex, skinBumpTex, irisTex, clothBumpTex };
  skinCache.set(operatorId, bundle);
  return bundle;
}

/**
 * Builds a truly unique sculpted 3D human head + facial anatomy (ZERO face pasting!)
 * with sculpted cranium, brow, cheekbones, nose, lips, ears, wet-cornea eyes, and archetype-specific hair/horns/cyber-jaw.
 */
function buildSculptedHead(
  opId: OperatorId,
  skinMat: THREE.MeshPhysicalMaterial,
  hairMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
  glowMat: THREE.MeshStandardMaterial,
  bundle: ProceduralSkinBundle | null,
  implantId: ImplantId = 'neural_reflex',
  visorTintId: VisorTintId = 'ice_cyan',
): {
  headGroup: THREE.Group;
  hairRibbons: THREE.Group[];
  upperEyelids: THREE.Mesh[];
  eyeY: number;
  ponytailUpper?: THREE.Group;
  ponytailLower?: THREE.Group;
} {
  const op = OPERATORS[opId] || OPERATORS.kaelen;
  const v = op.visual;
  const isFemale = Boolean(v.femaleProportions);
  const arch = v.archetype;

  const head = new THREE.Group();
  const hairRibbons: THREE.Group[] = [];
  let ponytailUpper: THREE.Group | undefined;
  let ponytailLower: THREE.Group | undefined;

  const lipMat = new THREE.MeshPhysicalMaterial({
    color: v.lipHex,
    roughness: isFemale ? 0.38 : 0.54,
    metalness: 0.0,
    clearcoat: isFemale ? 0.32 : 0.1,
    clearcoatRoughness: 0.28,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: bundle?.irisTex ?? null,
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const browMat = new THREE.MeshStandardMaterial({
    color: arch === 'long_hair_warrior' ? '#3d4554' : v.hairHex,
    roughness: 0.84,
  });

  // Smooth Unified Anatomical Head Sculpt (continuous LatheGeometry from chin -> tapered jaw -> cheekbones -> cranium!)
  const craniumW = arch === 'horned_bruiser' ? 0.106 : isFemale ? 0.088 : 0.096;
  const craniumH = arch === 'horned_bruiser' ? 0.126 : isFemale ? 0.114 : 0.120;
  const craniumD = arch === 'horned_bruiser' ? 0.114 : isFemale ? 0.100 : 0.108;

  const jawScale = arch === 'horned_bruiser' ? 1.08 : isFemale ? 0.80 : 0.94;
  const headProfile = [
    new THREE.Vector2(0.002, 0.014),
    new THREE.Vector2(0.036 * jawScale, 0.022),
    new THREE.Vector2(0.062 * jawScale, 0.044),
    new THREE.Vector2(0.078 * jawScale, 0.076),
    new THREE.Vector2(0.090, 0.116),
    new THREE.Vector2(0.096, 0.156),
    new THREE.Vector2(0.092, 0.194),
    new THREE.Vector2(0.074, 0.228),
    new THREE.Vector2(0.042, 0.248),
    new THREE.Vector2(0.002, 0.255),
  ];
  const headMesh = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 28), skinMat);
  headMesh.scale.set(craniumW / 0.096, craniumH / 0.120, craniumD / 0.096);
  headMesh.position.set(0, 0, 0.006);
  head.add(headMesh);

  // Subtle Sculpted Ears tucked cleanly against temples
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 10), skinMat);
    ear.scale.set(0.32, 1.15, 0.62);
    ear.position.set(side * (craniumW * 0.95), 0.114, -0.004);
    head.add(ear);
  }

  // Refined Sculpted Nose (sleek bridge + natural tip)
  const noseBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(isFemale ? 0.0068 : 0.0085, 0.028, 6, 10),
    skinMat,
  );
  noseBridge.position.set(0, 0.114, craniumD * 0.96);
  noseBridge.rotation.x = -0.22;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0095 : 0.0115, 12, 10), skinMat);
  noseTip.scale.set(1.12, 0.82, 0.96);
  noseTip.position.set(0, 0.096, craniumD * 1.03);
  head.add(noseTip);

  // Refined Natural Upper & Lower Lips
  const lipW = isFemale ? 0.024 : 0.027;
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(isFemale ? 0.0056 : 0.0050, lipW, 6, 10), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.068, craniumD * 0.88);
  head.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(isFemale ? 0.0064 : 0.0055, lipW * 0.84, 6, 10), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, 0.060, craniumD * 0.86);
  head.add(lowerLip);

  // Recessed Eye Sockets + Glossy Spherical Eyeballs + Eyelids + Eyebrows
  const eyeSep = isFemale ? 0.033 : 0.037;
  const eyeY = 0.132;
  const eyeZ = 0.094;
  const upperEyelids: THREE.Mesh[] = [];
  const lashMat = isFemale ? new THREE.MeshStandardMaterial({ color: '#140f12', roughness: 0.45 }) : skinMat;
  for (const side of [-1, 1]) {
    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.0152 : 0.0145, 16, 14), eyeMat);
    eyeball.position.set(side * eyeSep, eyeY, eyeZ);
    eyeball.rotation.y = -Math.PI / 2; // Point UV center directly forward (+Z)
    head.add(eyeball);

    // Subtle luminous iris glint for arcane / cyber / demon archetypes
    if (arch === 'arcane_mystic' || arch === 'horned_bruiser' || arch === 'biomech_exo') {
      const pupilGlow = new THREE.Mesh(new THREE.CircleGeometry(0.0052, 12), glowMat);
      pupilGlow.position.set(side * eyeSep, eyeY, eyeZ + 0.0147);
      head.add(pupilGlow);
    }

    // Animated Upper Eyelid & sculpted lash sweep (blinks naturally in updatePose)
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, isFemale ? 0.0068 : 0.0060, 0.017),
      lashMat,
    );
    lid.position.set(side * eyeSep, eyeY + 0.0115, eyeZ + 0.0065);
    lid.rotation.z = side * (isFemale ? -0.10 : -0.14);
    head.add(lid);
    upperEyelids.push(lid);

    if (isFemale) {
      // Subtle winged lash corner for refined female facial definition
      const lashWing = new THREE.Mesh(new THREE.ConeGeometry(0.0032, 0.012, 5), lashMat);
      lashWing.position.set(side * (eyeSep + 0.016), eyeY + 0.012, eyeZ + 0.007);
      lashWing.rotation.z = -side * 1.15;
      head.add(lashWing);
    }

    // Sculpted Eyebrow (refined natural arch for female, assertive ridge for male)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.036 : 0.034, isFemale ? 0.0046 : 0.0085, 0.012), browMat);
    brow.position.set(side * (eyeSep + 0.002), eyeY + (isFemale ? 0.026 : 0.025), eyeZ + 0.012);
    brow.rotation.z = side * (arch === 'horned_bruiser' ? -0.22 : isFemale ? 0.11 : -0.12);
    head.add(brow);
  }

  // Subtle sculpted teeth strip behind lip seam for close-up facial realism
  const teethMat = new THREE.MeshStandardMaterial({ color: '#edece6', roughness: 0.25, metalness: 0.04 });
  const teethMesh = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0055, 0.008), teethMat);
  teethMesh.position.set(0, 0.068, 0.088);
  head.add(teethMesh);

  // Beard / Stubble sculpt for rugged archetypes
  if (v.beardStyle === 'rugged_stubble' || v.beardStyle === 'full_trimmed') {
    const beardMat = new THREE.MeshStandardMaterial({ color: v.hairHex, roughness: 0.92 });
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 10), beardMat);
    beard.scale.set(1.25, 0.72, 1.05);
    beard.position.set(0, 0.036, 0.056);
    head.add(beard);
  }

  // --- ARCHETYPE-SPECIFIC HEAD & HAIR SYSTEMS ---
  if (arch === 'long_hair_warrior') {
    // Kaelen: Sculpted silver-white layered warrior crown + 8 articulated flowing wind-reactive ribbons!
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
    hairCap.scale.set(craniumW * 1.12, craniumH * 1.06, craniumD * 1.13);
    hairCap.position.set(0, 0.164, -0.008);
    head.add(hairCap);

    // Swept forehead bangs parted cleanly above eyes
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.088, 6), hairMat);
      bang.position.set(i * 0.032 + (i >= 0 ? 0.012 : -0.012), 0.205, 0.086 - Math.abs(i) * 0.012);
      bang.rotation.x = Math.PI * 0.72;
      bang.rotation.z = i * 0.34;
      head.add(bang);
    }

    // 8 Articulated Long Hair Ribbons flowing over shoulders and back!
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI * 0.65 + (i / 7) * Math.PI * 1.3;
      const pivot = new THREE.Group();
      pivot.position.set(
        Math.sin(angle) * (craniumW * 0.92),
        0.165,
        -Math.cos(angle) * (craniumD * 0.85) - 0.02,
      );
      const ribbonLen = i === 3 || i === 4 ? 0.48 : 0.40;
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.036, ribbonLen * 0.52, 0.014), hairMat);
      seg1.position.set(0, -ribbonLen * 0.26, -0.018);
      seg1.rotation.x = 0.16;
      pivot.add(seg1);

      const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.022, ribbonLen * 0.58, 5), hairMat);
      seg2.position.set(0, -ribbonLen * 0.72, -0.055);
      seg2.rotation.x = Math.PI + 0.24;
      pivot.add(seg2);

      head.add(pivot);
      hairRibbons.push(pivot);
    }

    // Tactical cyber-headband with glowing cyan crest
    const band = new THREE.Mesh(new THREE.TorusGeometry(craniumW * 1.07, 0.008, 8, 24), metalMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.178, 0.002);
    head.add(band);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.012), glowMat);
    crest.position.set(0, 0.178, craniumD * 1.06);
    head.add(crest);
  } else if (arch === 'horned_bruiser') {
    // Drax: Towering curved obsidian cranial horns + rugged swept mohawk crest!
    const hornMat = new THREE.MeshPhysicalMaterial({
      color: '#141216',
      roughness: 0.26,
      metalness: 0.45,
      clearcoat: 0.65,
    });

    for (const side of [-1, 1]) {
      const hornGroup = new THREE.Group();
      hornGroup.position.set(side * 0.072, 0.185, 0.045);

      const baseSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.030, 0.12, 10), hornMat);
      baseSeg.position.set(side * 0.026, 0.048, 0.015);
      baseSeg.rotation.z = -side * 0.48;
      baseSeg.rotation.x = -0.25;
      hornGroup.add(baseSeg);

      const midSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.019, 0.14, 10), hornMat);
      midSeg.position.set(side * 0.072, 0.135, -0.018);
      midSeg.rotation.z = -side * 0.28;
      midSeg.rotation.x = -0.52;
      hornGroup.add(midSeg);

      const tipSeg = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.11, 10), hornMat);
      tipSeg.position.set(side * 0.088, 0.228, -0.072);
      tipSeg.rotation.z = side * 0.14;
      tipSeg.rotation.x = -0.78;
      hornGroup.add(tipSeg);

      // Glowing magma ring around horn root
      const rootRing = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.004, 6, 14), glowMat);
      rootRing.rotation.x = Math.PI / 2;
      rootRing.position.set(side * 0.008, 0.01, 0.016);
      hornGroup.add(rootRing);

      head.add(hornGroup);
    }

    // Center obsidian battle ridge hair
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.056, 0.18), hairMat);
    mohawk.position.set(0, 0.238, -0.015);
    head.add(mohawk);
  } else if (arch === 'female_striker' && opId === 'nyx') {
    // Nyx: Sleek asymmetrical tactical bob + glowing emerald hairband + swaying neck strands
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.scale.set(craniumW * 1.14, craniumH * 1.11, craniumD * 1.15);
    hairCap.position.set(0, 0.146, -0.008);
    head.add(hairCap);

    const sideSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.105, 8, 12), hairMat);
    sideSweep.position.set(-0.044, 0.214, 0.056);
    sideSweep.rotation.z = -1.18;
    head.add(sideSweep);

    for (const side of [-1, 1]) {
      const bobLen = side === -1 ? 0.165 : 0.135;
      const bobLock = new THREE.Group();
      bobLock.position.set(side * 0.088, 0.132, 0.015);
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, bobLen, 6, 10), hairMat);
      mesh.position.set(0, -bobLen * 0.42, 0.012);
      bobLock.add(mesh);
      head.add(bobLock);
      hairRibbons.push(bobLock);
    }

    const headBand = new THREE.Mesh(new THREE.TorusGeometry(craniumW * 1.09, 0.0065, 8, 24), glowMat);
    headBand.rotation.x = Math.PI / 2 + 0.14;
    headBand.position.set(0, 0.192, -0.002);
    head.add(headBand);
  } else if (arch === 'female_striker') {
    // Valkyra Redesigned: High-fashion tactical hair crown + sculpted wispy temple bangs + voluminous layered 2-joint ponytail!
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.scale.set(craniumW * 1.13, craniumH * 1.11, craniumD * 1.14);
    hairCap.position.set(0, 0.146, -0.006);
    head.add(hairCap);

    // Sculpted swept crown wave & side-part fringe
    const crownWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.095, 8, 12), hairMat);
    crownWave.rotation.z = 1.25;
    crownWave.position.set(0.022, 0.225, 0.056);
    head.add(crownWave);

    // Layered face-framing strands on left & right cheekbones
    for (const side of [-1, 1]) {
      const strandA = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.125, 6, 8), hairMat);
      strandA.position.set(side * 0.078, 0.102, 0.054);
      strandA.rotation.z = side * 0.15;
      strandA.rotation.x = -0.08;
      head.add(strandA);

      const strandB = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.095, 6), hairMat);
      strandB.position.set(side * 0.086, 0.064, 0.032);
      strandB.rotation.x = Math.PI + 0.12;
      strandB.rotation.z = side * 0.08;
      head.add(strandB);
    }

    // Metallic titanium & glowing crimson hair cuff + multi-strand swinging high ponytail
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.008, 8, 18), glowMat);
    cuff.position.set(0, 0.205, -0.108);
    cuff.rotation.x = 0.45;
    head.add(cuff);

    ponytailUpper = new THREE.Group();
    ponytailUpper.position.set(0, 0.205, -0.114);
    const upperTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.030, 0.19, 8, 12), hairMat);
    upperTail.position.set(0, -0.10, -0.056);
    upperTail.rotation.x = 0.44;
    ponytailUpper.add(upperTail);

    for (const side of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.16, 6, 8), hairMat);
      sideLock.position.set(side * 0.024, -0.10, -0.048);
      sideLock.rotation.x = 0.40;
      sideLock.rotation.z = -side * 0.12;
      ponytailUpper.add(sideLock);
    }

    ponytailLower = new THREE.Group();
    ponytailLower.position.set(0, -0.20, -0.098);
    const lowerTail = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.28, 10), hairMat);
    lowerTail.position.set(0, -0.12, -0.025);
    lowerTail.rotation.x = Math.PI + 0.18;
    ponytailLower.add(lowerTail);

    ponytailUpper.add(ponytailLower);
    head.add(ponytailUpper);
  } else if (arch === 'biomech_exo') {
    // Viktor: Close-cropped hair + articulated titanium cybernetic jaw guard + tactical cyan eye visor!
    const buzz = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat);
    buzz.scale.set(craniumW * 1.07, craniumH * 1.06, craniumD * 1.07);
    buzz.position.set(0, 0.148, -0.003);
    head.add(buzz);

    // Titanium Cybernetic Mandible / Jaw Guard
    const jawPlate = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.054, 0.088), metalMat);
    jawPlate.position.set(0, 0.048, 0.068);
    head.add(jawPlate);
    const ventLine = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.010, 0.012), glowMat);
    ventLine.position.set(0, 0.052, 0.112);
    head.add(ventLine);

    // Monocular glowing optical targeting visor over right eye
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.026, 0.022), metalMat);
    visorFrame.position.set(-0.038, eyeY + 0.002, eyeZ + 0.018);
    head.add(visorFrame);
    const visorLens = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.014, 0.006), glowMat);
    visorLens.position.set(-0.038, eyeY + 0.002, eyeZ + 0.028);
    head.add(visorLens);

    // Cranial neural uplink nodes on temples
    for (const side of [-1, 1]) {
      const node = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 10), metalMat);
      node.rotation.z = Math.PI / 2;
      node.position.set(side * (craniumW + 0.004), 0.152, 0.025);
      head.add(node);
    }
  } else {
    // Aether: Swept obsidian arcane hair + gilded crown circlet
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairCap.scale.set(craniumW * 1.12, craniumH * 1.1, craniumD * 1.14);
    hairCap.position.set(0, 0.146, -0.006);
    head.add(hairCap);

    // Swept back mystical locks
    for (let i = -2; i <= 2; i++) {
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.18, 6), hairMat);
      lock.position.set(i * 0.032, 0.14, -0.095);
      lock.rotation.x = Math.PI + 0.35;
      head.add(lock);
    }

    // Ornate gilded arcane brow circlet
    const goldMat = new THREE.MeshStandardMaterial({ color: '#e5b84c', roughness: 0.25, metalness: 0.9 });
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(craniumW * 1.08, 0.006, 8, 28), goldMat);
    circlet.rotation.x = Math.PI / 2 + 0.12;
    circlet.position.set(0, 0.182, 0.006);
    head.add(circlet);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), glowMat);
    gem.position.set(0, 0.186, craniumD * 1.09);
    head.add(gem);
  }

  // --- SLEEK TINTED BALLISTIC VISOR / OPTICAL HUD GLASSES (Custom Visor Tint!) ---
  const visorSpec = VISOR_TINTS[visorTintId] || VISOR_TINTS.ice_cyan;
  const visorGlassMat = new THREE.MeshPhysicalMaterial({
    color: visorSpec.tintHex,
    emissive: new THREE.Color(visorSpec.emissiveHex),
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.32,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
  });
  const visorShield = new THREE.Mesh(
    new THREE.CylinderGeometry(craniumW * 1.05, craniumW * 1.02, 0.026, 20, 1, true, -Math.PI * 0.30, Math.PI * 0.60),
    visorGlassMat,
  );
  visorShield.position.set(0, eyeY + 0.001, 0.016);
  head.add(visorShield);

  // Cybernetic Optical Core temple HUD rig
  if (implantId === 'optical_core') {
    const hudArm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.020, 0.095), metalMat);
    hudArm.position.set(craniumW * 1.04, eyeY + 0.006, 0.048);
    head.add(hudArm);
    const hudEmitter = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.010, 12), glowMat);
    hudEmitter.rotation.z = Math.PI / 2;
    hudEmitter.position.set(craniumW * 1.09, eyeY + 0.006, 0.032);
    head.add(hudEmitter);
  }

  return { headGroup: head, hairRibbons, upperEyelids, eyeY, ponytailUpper, ponytailLower };
}

export function buildHumanCharacter(options: {
  operatorId: OperatorId;
  skinId: OperatorSkinId;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  implantId?: ImplantId;
  visorTintId?: VisorTintId;
  weaponAttachments?: WeaponAttachments;
  backpackId?: BackpackId;
  isEnemy?: boolean;
}): HumanCharacterRig {
  const op = OPERATORS[options.operatorId] || OPERATORS.kaelen;
  const skin = OPERATOR_SKINS[options.skinId] || OPERATOR_SKINS.night_ops;
  const implantId: ImplantId = options.implantId ?? 'neural_reflex';
  const visorTintId: VisorTintId = options.visorTintId ?? 'ice_cyan';
  const backpackId: BackpackId = options.backpackId ?? (options.isEnemy ? 'none' : 'tactical_pack');
  const v = op.visual;
  const arch = v.archetype;
  const isFemale = Boolean(v.femaleProportions);

  const bundle = getProceduralSkinBundle(op.id);
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  root.scale.set(v.buildScale, v.heightScale, v.buildScale);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: bundle?.skinDiffTex ?? null,
    bumpMap: bundle?.skinBumpTex ?? null,
    bumpScale: 0.0045,
    roughness: isFemale ? 0.54 : 0.62,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color(v.subsurfaceHex),
    clearcoat: 0.04,
    clearcoatRoughness: 0.45,
  });
  if (!bundle) skinMat.color.set(v.skinHex);

  const hairMat = new THREE.MeshStandardMaterial({
    color: v.hairHex,
    roughness: 0.58,
    metalness: 0.08,
  });

  // Crisp Armored PMC Commando palette for enemies (replaces dark muddy zombie look!)
  const jacketHex = options.isEnemy ? '#3b4a5e' : skin.jacketHex;
  const vestHex = options.isEnemy ? '#1f2937' : skin.vestHex;
  const pantsHex = options.isEnemy ? '#283444' : skin.pantsHex;
  const accentHex = options.isEnemy ? '#ef4444' : v.accentGlowHex;

  const jacketMat = new THREE.MeshStandardMaterial({
    color: jacketHex,
    bumpMap: bundle?.clothBumpTex ?? null,
    bumpScale: 0.011,
    roughness: options.isEnemy ? 0.68 : 0.78,
    metalness: options.isEnemy ? 0.16 : 0.08,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });

  const vestMat = new THREE.MeshStandardMaterial({
    color: vestHex,
    bumpMap: bundle?.clothBumpTex ?? null,
    bumpScale: 0.012,
    roughness: 0.38,
    metalness: 0.52,
    emissive: options.isEnemy ? new THREE.Color('#2c0c12') : new THREE.Color('#000000'),
    emissiveIntensity: options.isEnemy ? 0.22 : 0,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsHex,
    bumpMap: bundle?.clothBumpTex ?? null,
    bumpScale: 0.010,
    roughness: 0.84,
    metalness: 0.06,
  });

  const armorMetalMat = new THREE.MeshStandardMaterial({
    color: arch === 'biomech_exo' ? '#7c8ca0' : arch === 'arcane_mystic' ? '#d4a442' : '#3a4654',
    roughness: 0.24,
    metalness: 0.88,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: options.isEnemy ? 2.65 : 2.2,
    roughness: 0.18,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: '#14181f',
    roughness: 0.46,
    metalness: 0.28,
  });

  disposables.push(skinMat, hairMat, jacketMat, vestMat, pantsMat, armorMetalMat, glowMat, bootMat);

  // --- ANATOMICAL SKELETAL HIERARCHY ---
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  // Pelvis / Belt tailored to archetype
  const hipW = isFemale ? 0.31 : arch === 'horned_bruiser' ? 0.36 : 0.32;
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(hipW * 0.44, hipW * 0.34, 8, 14), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1.0, 1.0, 0.78);
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(hipW * 1.05, 0.068, 0.23), vestMat);
  belt.position.y = 0.04;
  hips.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.025), armorMetalMat);
  buckle.position.set(0, 0.04, 0.118);
  hips.add(buckle);

  // Spine & Torso
  const spine = new THREE.Group();
  spine.position.y = 0.08;
  hips.add(spine);

  const chestW = isFemale ? 0.32 : arch === 'horned_bruiser' ? 0.46 : arch === 'biomech_exo' ? 0.42 : 0.38;
  const waistW = isFemale ? 0.23 : arch === 'horned_bruiser' ? 0.34 : 0.30;

  // Waist taper
  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(chestW * 0.46, waistW * 0.46, 0.26, 14), jacketMat);
  abdomen.scale.set(1.0, 1.0, 0.68);
  abdomen.position.y = 0.13;
  spine.add(abdomen);

  // Upper ribcage / chest
  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(chestW * 0.54, chestW * 0.45, 0.32, 16), jacketMat);
  upperChest.scale.set(1.0, 1.0, 0.68);
  upperChest.position.y = 0.38;
  spine.add(upperChest);

  // Sculpted female anatomical bust contour when Valkyra
  if (isFemale) {
    for (const side of [-1, 1]) {
      const contour = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), jacketMat);
      contour.scale.set(1.0, 0.88, 0.84);
      contour.position.set(side * 0.068, 0.36, 0.095);
      spine.add(contour);
    }
  }

  // Sculpted Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(isFemale ? 0.046 : 0.056, isFemale ? 0.054 : 0.068, 0.12, 12), skinMat);
  neck.position.set(0, 0.57, 0.005);
  spine.add(neck);

  // --- ARCHETYPE-SPECIFIC ARMOR, COAT TAILS, EXOSUIT & LEVITATING HALOS ---
  const coatTails: THREE.Mesh[] = [];
  const arcaneHalos: THREE.Group[] = [];
  let reactorRing: THREE.Mesh | null = null;

  if (arch === 'long_hair_warrior') {
    // Kaelen: Armored storm trench + beveled plate carrier, mag pouches, shoulder pauldrons & flowing coat tails
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.108, 0.095, 16, 1, true), vestMat);
    collar.position.set(0, 0.555, 0);
    spine.add(collar);

    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.016, 8, 20), armorMetalMat);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.set(0, 0.515, 0.008);
    spine.add(gorget);

    const plateShape = new THREE.Shape();
    plateShape.moveTo(-0.145, -0.11);
    plateShape.lineTo(0.145, -0.11);
    plateShape.lineTo(0.165, 0.04);
    plateShape.lineTo(0.115, 0.14);
    plateShape.lineTo(-0.115, 0.14);
    plateShape.lineTo(-0.165, 0.04);
    plateShape.closePath();
    const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    plateGeo.center();
    disposables.push(plateGeo);

    const chestPlate = new THREE.Mesh(plateGeo, vestMat);
    chestPlate.position.set(0, 0.355, 0.118);
    spine.add(chestPlate);

    const backPlate = new THREE.Mesh(plateGeo, vestMat);
    backPlate.position.set(0, 0.355, -0.108);
    spine.add(backPlate);

    // Three front tactical magazine pouches + brushed buckle latches
    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.042), jacketMat);
      pouch.position.set(i * 0.082, 0.255, 0.155);
      spine.add(pouch);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.014, 0.012), armorMetalMat);
      latch.position.set(i * 0.082, 0.285, 0.178);
      spine.add(latch);
    }

    // Diagonal kinetic bandolier with metallic clasp
    const bandolier = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.45, 0.295), armorMetalMat);
    bandolier.position.set(0, 0.345, 0.008);
    bandolier.rotation.z = 0.58;
    spine.add(bandolier);

    const trimLine = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.43, 0.302), glowMat);
    trimLine.position.set(0, 0.345, 0.008);
    trimLine.rotation.z = 0.58;
    spine.add(trimLine);

    // Layered beveled titanium shoulder pauldrons
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Group();
      pauldron.position.set(side * 0.235, 0.495, 0);
      const upperShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.092, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        armorMetalMat,
      );
      upperShell.scale.set(1.12, 0.78, 1.08);
      upperShell.rotation.z = -side * 0.42;
      pauldron.add(upperShell);

      const lowerFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.072, 0.058, 12, 1, true, Math.PI * 0.15, Math.PI * 0.7),
        vestMat,
      );
      lowerFlange.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
      lowerFlange.position.set(side * 0.024, -0.046, 0);
      pauldron.add(lowerFlange);

      const rimAccent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.115), glowMat);
      rimAccent.position.set(side * 0.058, -0.012, 0);
      rimAccent.rotation.z = -side * 0.35;
      pauldron.add(rimAccent);

      spine.add(pauldron);
    }

    // Split flowing trench coat tails with armored hem trim
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.56, 0.024), jacketMat);
      tail.position.set(side * 0.112, -0.25, -0.114);
      tail.rotation.x = 0.14;
      hips.add(tail);
      coatTails.push(tail);
    }
  } else if (arch === 'horned_bruiser') {
    // Drax: Sculpted V-tapered molten-vented juggernaut cuirass + angled pectoral plates + spiked pauldrons!
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.185, 0.36, 12), vestMat);
    cuirass.scale.set(1.02, 1.0, 0.74);
    cuirass.position.set(0, 0.35, 0.01);
    spine.add(cuirass);

    for (const side of [-1, 1]) {
      const pecPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.055), armorMetalMat);
      pecPlate.position.set(side * 0.095, 0.41, 0.155);
      pecPlate.rotation.y = side * 0.22;
      pecPlate.rotation.x = -0.10;
      spine.add(pecPlate);
    }

    for (let i = -1; i <= 1; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.105, 0.018), glowMat);
      vent.position.set(i * 0.078, 0.31, 0.174);
      spine.add(vent);
    }

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), armorMetalMat);
      pauldron.scale.set(1.15, 0.82, 1.05);
      pauldron.position.set(side * 0.285, 0.48, 0);
      spine.add(pauldron);

      for (let s = 0; s < 3; s++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.11, 8), armorMetalMat);
        spike.position.set(side * (0.31 + s * 0.025), 0.56 - s * 0.03, (s - 1) * 0.045);
        spike.rotation.z = -side * (0.45 + s * 0.28);
        spine.add(spike);
      }
    }
  } else if (arch === 'female_striker') {
    // Valkyra Redesigned: Sculpted stealth tac-corset harness, beveled titanium shoulder guards, utility belt pouches & glowing crimson spine stabilizers
    const harness = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.25, 14), vestMat);
    harness.scale.set(1.06, 1.0, 0.72);
    harness.position.set(0, 0.31, 0.004);
    spine.add(harness);

    const collarGuard = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 18), armorMetalMat);
    collarGuard.rotation.x = Math.PI / 2;
    collarGuard.position.set(0, 0.525, 0.004);
    spine.add(collarGuard);

    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.22), armorMetalMat);
      strap.position.set(side * 0.085, 0.36, 0.008);
      spine.add(strap);

      // Sculpted sleek shoulder guard
      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), armorMetalMat);
      shoulderCap.scale.set(1.15, 0.65, 1.05);
      shoulderCap.position.set(side * 0.215, 0.495, 0);
      spine.add(shoulderCap);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.24, 0.016), glowMat);
      stripe.position.set(side * 0.115, 0.35, -0.106);
      spine.add(stripe);

      // Tactical hip pouch
      const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.092, 0.075), vestMat);
      hipPouch.position.set(side * 0.175, 0.02, 0.03);
      hips.add(hipPouch);
    }

    // Gender-tailored animated cloth elements: split hip sash / tactical scarf-cape for Valkyra & Nyx!
    if (op.id === 'nyx') {
      for (const side of [-1, 1]) {
        const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.56, 0.018), vestMat);
        scarf.position.set(side * 0.075, 0.24, -0.142);
        scarf.rotation.x = 0.18;
        scarf.rotation.z = side * 0.08;
        spine.add(scarf);
        coatTails.push(scarf);
      }
    } else {
      for (const side of [-1, 1]) {
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.40, 0.018), jacketMat);
        sash.position.set(side * 0.118, -0.18, -0.105);
        sash.rotation.x = 0.14;
        sash.rotation.z = side * 0.10;
        hips.add(sash);
        coatTails.push(sash);
      }
    }
  } else if (arch === 'biomech_exo') {
    // Viktor: Titanium Exosuit Chassis + Glowing Arc Chest Reactor Core + Dorsal Spine Thruster!
    const exoShell = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.29), armorMetalMat);
    exoShell.position.set(0, 0.35, 0.01);
    spine.add(exoShell);

    const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.035, 18), glowMat);
    reactorCore.rotation.x = Math.PI / 2;
    reactorCore.position.set(0, 0.38, 0.155);
    spine.add(reactorCore);

    reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 20), vestMat);
    reactorRing.position.set(0, 0.38, 0.162);
    spine.add(reactorRing);

    const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.09), armorMetalMat);
    dorsalSpine.position.set(0, 0.35, -0.165);
    spine.add(dorsalSpine);
    const spineGlow = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.30, 0.02), glowMat);
    spineGlow.position.set(0, 0.35, -0.212);
    spine.add(spineGlow);
  } else {
    // Aether: Ornate gilded arcane mantle + flowing obsidian-violet coat tails + TWIN LEVITATING RUNIC HALOS!
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.14, 16), vestMat);
    mantle.scale.set(1.15, 1.0, 0.72);
    mantle.position.set(0, 0.46, 0);
    spine.add(mantle);

    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.011, 8, 24), armorMetalMat);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.scale.set(1.22, 0.76, 1);
    goldTrim.position.set(0, 0.49, 0);
    spine.add(goldTrim);

    // Grounded sculpted gilded shoulder pauldrons (replaces floating aura halos)
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Group();
      pauldron.position.set(side * 0.255, 0.44, 0.0);

      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        vestMat,
      );
      shell.scale.set(1.15, 0.72, 1.05);
      shell.rotation.z = -side * 0.34;
      pauldron.add(shell);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.008, 8, 20), armorMetalMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.y = side * 0.28;
      trim.position.y = -0.015;
      pauldron.add(trim);

      spine.add(pauldron);
    }

    // Long flowing arcane robe tails
    for (const side of [-1, 1]) {
      const robe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.02), vestMat);
      robe.position.set(side * 0.105, -0.28, -0.115);
      robe.rotation.x = 0.16;
      hips.add(robe);
      coatTails.push(robe);
    }
  }

  // --- 3D CYBERNETIC IMPLANT AUGMENTATION RIGS ---
  if (implantId === 'neural_reflex') {
    // Glowing cranial-to-spine neural reflex collar conduits
    const neuralCollar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 20), armorMetalMat);
    neuralCollar.rotation.x = Math.PI / 2;
    neuralCollar.position.set(0, 0.535, 0);
    spine.add(neuralCollar);
    for (const side of [-1, 1]) {
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), glowMat);
      conduit.position.set(side * 0.068, 0.49, -0.078);
      conduit.rotation.z = side * 0.22;
      spine.add(conduit);
    }
  } else if (implantId === 'subdermal_weave') {
    // Reinforced carbon-titanium subdermal rib & clavicle armor plates
    for (const side of [-1, 1]) {
      const clavPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.045), armorMetalMat);
      clavPlate.position.set(side * 0.095, 0.48, 0.115);
      clavPlate.rotation.z = -side * 0.24;
      spine.add(clavPlate);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.008, 0.048), glowMat);
      seam.position.set(side * 0.095, 0.48, 0.118);
      seam.rotation.z = -side * 0.24;
      spine.add(seam);
    }
  } else if (implantId === 'exo_spine') {
    // Twin dorsal hydraulic servo pistons with glowing core vertebrae
    for (const side of [-1, 1]) {
      const servo = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.34, 10), armorMetalMat);
      servo.position.set(side * 0.056, 0.36, -0.145);
      spine.add(servo);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 8), glowMat);
      rod.position.set(side * 0.056, 0.36, -0.164);
      spine.add(rod);
    }
  }

  // --- SCULPTED 3D PBR BACKPACKS ---
  if (backpackId !== 'none') {
    const bpSpec = BACKPACKS[backpackId] || BACKPACKS.tactical_pack;
    const bpGroup = new THREE.Group();
    bpGroup.position.set(0, 0.34, -0.17);
    const bpBodyMat = new THREE.MeshStandardMaterial({
      color: bpSpec.bodyHex,
      roughness: backpackId === 'carbon_wing' ? 0.32 : 0.62,
      metalness: backpackId === 'carbon_wing' ? 0.62 : 0.24,
    });
    const bpAccentMat = new THREE.MeshStandardMaterial({
      color: bpSpec.accentHex,
      emissive: new THREE.Color(bpSpec.accentHex),
      emissiveIntensity: 0.9,
      roughness: 0.28,
      metalness: 0.45,
    });
    disposables.push(bpBodyMat, bpAccentMat);

    // Shoulder harness straps wrapping cleanly to upper chest
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.30, 0.025), bootMat);
      strap.position.set(side * 0.115, 0.04, 0.09);
      bpGroup.add(strap);
    }

    if (backpackId === 'tactical_pack') {
      const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.14), bpBodyMat);
      bpGroup.add(mainPack);
      const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.155), vestMat);
      topFlap.position.set(0, 0.15, -0.01);
      bpGroup.add(topFlap);
      const frontPouch = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.055), armorMetalMat);
      frontPouch.position.set(0, -0.06, -0.09);
      bpGroup.add(frontPouch);
      for (const side of [-1, 1]) {
        const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10), armorMetalMat);
        canister.position.set(side * 0.155, -0.04, -0.02);
        bpGroup.add(canister);
      }
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.28, 6), armorMetalMat);
      antenna.position.set(0.095, 0.28, -0.03);
      bpGroup.add(antenna);
      const patch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.01), bpAccentMat);
      patch.position.set(0, 0.08, -0.078);
      bpGroup.add(patch);
    } else if (backpackId === 'carbon_wing') {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.12), bpBodyMat);
      bpGroup.add(shell);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.045), armorMetalMat);
        wing.position.set(side * 0.155, 0.07, -0.03);
        wing.rotation.z = side * -0.32;
        wing.rotation.y = side * 0.25;
        bpGroup.add(wing);
        const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.09, 10), bpAccentMat);
        thruster.position.set(side * 0.08, -0.17, -0.03);
        bpGroup.add(thruster);
      }
      const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.02), bpAccentMat);
      spineStrip.position.set(0, 0.02, -0.068);
      bpGroup.add(spineStrip);
    } else if (backpackId === 'med_rig') {
      const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.33, 0.13), bpBodyMat);
      bpGroup.add(caseMesh);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.015), bpAccentMat);
      crossH.position.set(0, 0.04, -0.072);
      bpGroup.add(crossH);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.015), bpAccentMat);
      crossV.position.set(0, 0.04, -0.072);
      bpGroup.add(crossV);
      for (const side of [-1, 1]) {
        const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.20, 10), bpAccentMat);
        vial.position.set(side * 0.15, 0.01, -0.02);
        bpGroup.add(vial);
      }
    } else if (backpackId === 'hazard_pack') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.15), bpBodyMat);
      bpGroup.add(core);
      for (const side of [-1, 1]) {
        const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.30, 12), armorMetalMat);
        cell.position.set(side * 0.095, 0, -0.075);
        bpGroup.add(cell);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.032, 12), bpAccentMat);
        band.position.set(side * 0.095, 0.07, -0.075);
        bpGroup.add(band);
      }
    }

    spine.add(bpGroup);
  }

  // --- SCULPTED HEAD ---
  const { headGroup: head, hairRibbons, upperEyelids, eyeY, ponytailUpper, ponytailLower } = buildSculptedHead(
    op.id,
    skinMat,
    hairMat,
    armorMetalMat,
    glowMat,
    bundle,
    implantId,
    visorTintId,
  );
  head.position.set(0, 0.60, 0.01);
  spine.add(head);

  // Armored PMC Ballistic Helmet, NVG Mount & Tactical Goggles for Enemies (Crisp Soldier Silhouette!)
  if (options.isEnemy) {
    const helmetShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.116, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      vestMat,
    );
    helmetShell.position.set(0, 0.146, -0.004);
    head.add(helmetShell);

    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.024), armorMetalMat);
    nvgMount.position.set(0, 0.214, 0.106);
    head.add(nvgMount);

    const gogglesFrame = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.044, 0.046), armorMetalMat);
    gogglesFrame.position.set(0, 0.136, 0.096);
    head.add(gogglesFrame);

    const gogglesLens = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.028, 0.014), glowMat);
    gogglesLens.position.set(0, 0.136, 0.116);
    head.add(gogglesLens);

    const iffPatch = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.022, 0.012), glowMat);
    iffPatch.position.set(0, 0.42, 0.155);
    spine.add(iffPatch);
  }

  // --- ARTICULATED ARMS WITH SCULPTED PALM & 5 INDIVIDUAL FINGERS (LEFT & RIGHT) ---
  const shoulderX = chestW * 0.56 + 0.03;
  const armThick = isFemale ? 0.044 : arch === 'horned_bruiser' ? 0.068 : 0.055;

  const buildArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderX, 0.49, 0);
    spine.add(arm);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(armThick * 1.18, 12, 10), jacketMat);
    arm.add(deltoid);

    const bicep = new THREE.Mesh(new THREE.CapsuleGeometry(armThick, 0.22, 8, 12), jacketMat);
    bicep.position.y = -0.14;
    arm.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.y = -0.28;
    arm.add(forearm);

    const foreMat = arch === 'biomech_exo' ? armorMetalMat : jacketMat;
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(armThick * 0.85, 0.21, 8, 12), foreMat);
    foreMesh.position.y = -0.13;
    forearm.add(foreMesh);

    // Wrist cuff / tactical watch
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(armThick * 0.72, armThick * 0.74, 0.038, 10), armorMetalMat);
    wristCuff.position.y = -0.228;
    forearm.add(wristCuff);

    // Hydraulic forearm pistons for Viktor Exosuit
    if (arch === 'biomech_exo') {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), glowMat);
      piston.position.set(side * 0.048, -0.12, 0);
      forearm.add(piston);
    }

    // Sculpted Articulated Hand: Palm + Knuckle Guard + Angled Thumb + 4 Curled Fingers!
    const gloveMat = arch === 'horned_bruiser' ? armorMetalMat : bootMat;
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.262, 0.008);
    forearm.add(handGroup);

    const palmW = isFemale ? 0.056 : 0.064;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(palmW, 0.056, 0.028), gloveMat);
    handGroup.add(palm);

    const knuckleGuard = new THREE.Mesh(new THREE.BoxGeometry(palmW * 1.04, 0.016, 0.032), armorMetalMat);
    knuckleGuard.position.set(0, -0.024, 0.003);
    handGroup.add(knuckleGuard);

    // 4 Articulated Curled Fingers (Index, Middle, Ring, Pinky) with fingernail plates
    const nailMat = new THREE.MeshStandardMaterial({ color: '#d6c3b6', roughness: 0.28, metalness: 0.08 });
    const fingerLengths = [0.038, 0.043, 0.040, 0.032];
    for (let f = 0; f < 4; f++) {
      const fx = (-0.5 + (f + 0.5) / 4) * (palmW * 0.92) * side;
      const len = fingerLengths[f];
      const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.0058, len * 0.52, 4, 6), gloveMat);
      prox.position.set(fx, -0.038, 0.008);
      prox.rotation.x = 0.42;
      handGroup.add(prox);

      const dist = new THREE.Mesh(new THREE.CapsuleGeometry(0.0050, len * 0.46, 4, 6), gloveMat);
      dist.position.set(fx, -0.054, 0.024);
      dist.rotation.x = 1.15;
      handGroup.add(dist);

      const nail = new THREE.Mesh(new THREE.BoxGeometry(0.0064, 0.0068, 0.0022), nailMat);
      nail.position.set(fx, -0.058, 0.032);
      nail.rotation.x = 1.15;
      handGroup.add(nail);
    }

    // Articulated Opposable Thumb with fingernail plate
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.034, 4, 6), gloveMat);
    thumb.position.set(-side * (palmW * 0.56), -0.016, 0.024);
    thumb.rotation.z = side * 0.58;
    thumb.rotation.x = 0.72;
    handGroup.add(thumb);
    const thumbNail = new THREE.Mesh(new THREE.BoxGeometry(0.0072, 0.0072, 0.0024), nailMat);
    thumbNail.position.set(-side * (palmW * 0.62), -0.028, 0.035);
    thumbNail.rotation.x = 0.72;
    handGroup.add(thumbNail);

    return { arm, forearm };
  };

  const left = buildArm(-1);
  const right = buildArm(1);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.015, -0.27, 0.055);
  // Weapon mesh points -Z locally; rotate Y by PI so muzzle points +Z (character forward!)
  weaponMount.rotation.set(0.32, Math.PI, 0);
  right.forearm.add(weaponMount);

  // --- ARTICULATED LEGS (LEFT & RIGHT) ---
  const hipOffsetX = isFemale ? 0.095 : arch === 'horned_bruiser' ? 0.125 : 0.108;
  const thighR = isFemale ? 0.068 : arch === 'horned_bruiser' ? 0.092 : 0.078;

  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * hipOffsetX, -0.04, 0);
    hips.add(leg);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(thighR, 0.34, 8, 12), pantsMat);
    thigh.position.y = -0.21;
    leg.add(thigh);

    // Tactical thigh strap holster band
    const thighStrap = new THREE.Mesh(new THREE.TorusGeometry(thighR * 0.99, 0.010, 6, 16), vestMat);
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.set(0, -0.22, 0);
    leg.add(thighStrap);

    // Contoured armored knee pad (cup + metallic cap)
    const kneeBase = new THREE.Mesh(new THREE.CylinderGeometry(thighR * 0.72, thighR * 0.62, 0.088, 8), vestMat);
    kneeBase.scale.set(1.1, 1.0, 0.62);
    kneeBase.position.set(0, -0.415, thighR * 0.88);
    leg.add(kneeBase);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(thighR * 0.52, 10, 8), armorMetalMat);
    kneeCap.scale.set(1.15, 0.92, 0.58);
    kneeCap.position.set(0, -0.415, thighR * 1.12);
    leg.add(kneeCap);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    leg.add(shin);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(thighR * 0.78, 0.34, 8, 12), pantsMat);
    calf.position.y = -0.20;
    shin.add(calf);

    // Sculpted front shin greave plate
    const greave = new THREE.Mesh(
      new THREE.CylinderGeometry(thighR * 0.68, thighR * 0.54, 0.24, 8, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      armorMetalMat,
    );
    greave.position.set(0, -0.22, 0.018);
    shin.add(greave);

    // Multi-part lugged tactical boot (collar + upper + beveled toe cap + tread sole + heel)
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(thighR * 0.72, thighR * 0.76, 0.075, 10), bootMat);
    bootCuff.position.set(0, -0.37, 0.008);
    shin.add(bootCuff);

    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.115, 6, 10), bootMat);
    bootUpper.rotation.x = Math.PI / 2;
    bootUpper.scale.set(1.06, 1.0, 0.82);
    bootUpper.position.set(0, -0.425, 0.058);
    shin.add(bootUpper);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), armorMetalMat);
    toeCap.scale.set(1.02, 0.62, 1.08);
    toeCap.position.set(0, -0.442, 0.132);
    shin.add(toeCap);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.032, 0.255), vestMat);
    bootSole.position.set(0, -0.472, 0.048);
    shin.add(bootSole);

    const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 12), armorMetalMat);
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(0, -0.395, 0.02);
    shin.add(ankleStrap);

    return { leg, shin };
  };

  const leftL = buildLeg(-1);
  const rightL = buildLeg(1);

  // --- PARACHUTE CANOPY RIG ---
  const parachuteGroup = new THREE.Group();
  parachuteGroup.position.set(0, 0.55, -0.1);
  parachuteGroup.visible = false;
  spine.add(parachuteGroup);

  const canopyMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
  disposables.push(canopyMat, lineMat);

  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 1.8, 16, 1, true, 0, Math.PI), canopyMat);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 3.2, 0);
  parachuteGroup.add(canopy);

  for (const sx of [-1.4, -0.5, 0.5, 1.4]) {
    for (const sz of [-0.65, 0.65]) {
      const lineLen = Math.hypot(sx, 3.1, sz);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, lineLen, 4), lineMat);
      line.position.set(sx * 0.5, 1.6, sz * 0.5);
      line.lookAt(sx, 3.2, sz);
      line.rotateX(Math.PI / 2);
      parachuteGroup.add(line);
    }
  }

  // --- AUTHENTIC MULTI-WEAPON CARRYING SYSTEM (1 in hand, secondary slung on back, sidearm holstered on thigh!) ---
  const backSlingMount = new THREE.Group();
  backSlingMount.position.set(0.02, 0.34, -0.165);
  backSlingMount.rotation.set(0, Math.PI / 2, 0.78);
  spine.add(backSlingMount);

  const slingStrap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.46, 0.012), bootMat);
  slingStrap.position.set(0, 0.34, -0.132);
  slingStrap.rotation.z = -0.68;
  spine.add(slingStrap);

  // Drop-Leg Tactical Kydex Holster on Right Outer Thigh
  const thighHolsterMount = new THREE.Group();
  thighHolsterMount.position.set(thighR + 0.025, -0.18, 0.02);
  rightL.leg.add(thighHolsterMount);

  for (const sy of [-0.04, 0.045]) {
    const legStrap = new THREE.Mesh(new THREE.TorusGeometry(thighR * 1.04, 0.009, 6, 16), bootMat);
    legStrap.rotation.x = Math.PI / 2;
    legStrap.position.set(-(thighR + 0.025), sy, -0.02);
    thighHolsterMount.add(legStrap);
  }
  const holsterShell = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.145, 0.095), vestMat);
  thighHolsterMount.add(holsterShell);

  const holsteredSidearm = buildWeapon3D('deagle', options.weaponSkinId);
  holsteredSidearm.root.scale.setScalar(0.68);
  holsteredSidearm.root.rotation.set(Math.PI * 0.48, Math.PI / 2, 0);
  holsteredSidearm.root.position.set(0.008, 0.05, 0.01);
  thighHolsterMount.add(holsteredSidearm.root);

  let currentWeaponId = options.weaponId;
  let currentWeaponSkinId = options.weaponSkinId;
  let currentAttachmentsKey = JSON.stringify(options.weaponAttachments ?? {});
  let weaponRig = buildWeapon3D(currentWeaponId, currentWeaponSkinId, options.weaponAttachments);
  weaponMount.add(weaponRig.root);

  const getSecondaryLongGun = (activeId: WeaponId): WeaponId =>
    activeId === 'm24' || activeId === 'm870' ? 'm4a1' : 'm24';

  let backWeaponId: WeaponId = getSecondaryLongGun(currentWeaponId);
  let backWeaponRig: WeaponRig3D = buildWeapon3D(backWeaponId, currentWeaponSkinId);
  backWeaponRig.root.scale.setScalar(0.76);
  backSlingMount.add(backWeaponRig.root);

  // Sidearm visible in thigh holster only when NOT held in hand!
  holsteredSidearm.root.visible = currentWeaponId !== 'deagle';

  const setWeapon = (weaponId: WeaponId, weaponSkinId: WeaponSkinId, attachments?: WeaponAttachments) => {
    const attKey = JSON.stringify(attachments ?? {});
    if (weaponId === currentWeaponId && weaponSkinId === currentWeaponSkinId && attKey === currentAttachmentsKey) return;
    weaponMount.remove(weaponRig.root);
    weaponRig.dispose();
    currentWeaponId = weaponId;
    currentWeaponSkinId = weaponSkinId;
    currentAttachmentsKey = attKey;
    weaponRig = buildWeapon3D(weaponId, weaponSkinId, attachments);
    weaponMount.add(weaponRig.root);

    // Swap back-slung weapon dynamically so active & stowed weapons never duplicate!
    const nextBackId = getSecondaryLongGun(weaponId);
    if (nextBackId !== backWeaponId || weaponSkinId !== currentWeaponSkinId) {
      backSlingMount.remove(backWeaponRig.root);
      backWeaponRig.dispose();
      backWeaponId = nextBackId;
      backWeaponRig = buildWeapon3D(backWeaponId, weaponSkinId);
      backWeaponRig.root.scale.setScalar(0.76);
      backSlingMount.add(backWeaponRig.root);
    }

    // Hide thigh sidearm when drawn into hand
    holsteredSidearm.root.visible = weaponId !== 'deagle';
  };

  // --- DYNAMIC PROCEDURAL ANIMATION ENGINE ---
  const updatePose = (pose: HumanPoseInput) => {
    const t = pose.time;
    const isMoving = pose.speed > 0.35;

    // Hit flash tint
    if (pose.hitFlash > 0) {
      jacketMat.emissive.set('#991b1b');
      jacketMat.emissiveIntensity = Math.min(1.1, pose.hitFlash * 4.5);
    } else {
      jacketMat.emissive.set('#000000');
      jacketMat.emissiveIntensity = 0;
    }

    weaponRig.setMuzzleFlash(pose.muzzleFlash);

    // Secondary cloth & hair physics: layered wind ripple, velocity lag, bounce & turn sway!
    const windSpeed = 1 + Math.min(2.6, pose.speed * 0.28);
    const speedLift = Math.min(0.58, pose.speed * 0.052);
    hairRibbons.forEach((ribbon, idx) => {
      ribbon.rotation.x = 0.14 + Math.sin(t * 2.9 * windSpeed + idx * 0.85) * 0.12 + speedLift * 0.85;
      ribbon.rotation.z = Math.cos(t * 2.2 * windSpeed + idx * 1.1) * (0.09 + Math.min(0.08, pose.speed * 0.01));
    });
    if (ponytailUpper && ponytailLower) {
      ponytailUpper.rotation.x = 0.18 + speedLift + Math.sin(t * 3.6 * windSpeed) * 0.10;
      ponytailUpper.rotation.z = Math.sin(t * 2.4 * windSpeed) * (0.12 + Math.min(0.08, pose.speed * 0.012));
      ponytailLower.rotation.x = 0.14 + speedLift * 0.42 + Math.sin(t * 4.1 * windSpeed - 0.85) * 0.15;
    }
    coatTails.forEach((tail, idx) => {
      const phase = t * (2.6 + Math.min(3.5, pose.speed * 0.35)) + idx * 1.45;
      tail.rotation.x = 0.14 + speedLift * 0.92 + Math.sin(phase) * (0.075 + Math.min(0.08, pose.speed * 0.01));
      tail.rotation.z = Math.cos(phase * 0.72) * (0.045 + Math.min(0.06, pose.speed * 0.008));
    });
    arcaneHalos.forEach((halo, idx) => {
      halo.position.y = 0.58 + Math.sin(t * 2.4 + idx * Math.PI) * 0.055;
      halo.rotation.z = t * (idx === 0 ? 1.35 : -1.35);
      halo.rotation.y = Math.sin(t * 1.2 + idx) * 0.35;
    });
    if (reactorRing) {
      reactorRing.rotation.z = t * 1.9;
    }

    // Natural eyelid blink every ~3.6 seconds + subtle chest breathing expansion
    const blinkCycle = t % 3.6;
    const blinkAmt = blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) : 0;
    for (const lid of upperEyelids) {
      lid.scale.y = 1 + blinkAmt * 2.5;
      lid.position.y = eyeY + 0.0115 - blinkAmt * 0.009;
    }
    const breathExpand = 1 + Math.sin(t * 2.15) * 0.016;
    spine.scale.set(breathExpand, 1, breathExpand);

    // Ragdoll death pose
    if (!pose.alive) {
      parachuteGroup.visible = false;
      const fall = Math.min(1, pose.deathTimer * 3.8);
      hips.position.y = 0.94 - fall * 0.72;
      hips.rotation.x = pose.ragdollPitch !== undefined ? -pose.ragdollPitch : -fall * 1.48;
      hips.rotation.z = pose.ragdollRoll !== undefined ? pose.ragdollRoll : fall * 0.35;
      left.arm.rotation.set(-0.5, 0, -1.05 * fall);
      right.arm.rotation.set(-0.3, 0, 1.15 * fall);
      leftL.leg.rotation.set(0.25 * fall, 0, -0.28 * fall);
      rightL.leg.rotation.set(-0.2 * fall, 0, 0.32 * fall);
      return;
    }

    // Reset hip orientation and lateral showcase weight shift
    hips.position.x = 0;
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    weaponMount.visible = pose.phase !== 'driving';

    // Parachute visual
    if (pose.phase === 'parachute') {
      parachuteGroup.visible = true;
      const s = Math.max(0.05, pose.parachuteOpen);
      parachuteGroup.scale.set(s, s, s);
      parachuteGroup.rotation.z = pose.parachuteSway;
      hips.position.y = 0.94;
      left.arm.rotation.set(-2.5, 0, -0.3);
      right.arm.rotation.set(-2.5, 0, 0.3);
      left.forearm.rotation.set(-0.4, 0, 0);
      right.forearm.rotation.set(-0.4, 0, 0);
      leftL.leg.rotation.set(0.35, 0, -0.1);
      rightL.leg.rotation.set(0.55, 0, 0.1);
      leftL.shin.rotation.set(0.4, 0, 0);
      rightL.shin.rotation.set(0.5, 0, 0);
      return;
    }
    parachuteGroup.visible = false;

    // Skydive freefall pose
    if (pose.phase === 'skydive') {
      hips.position.y = 0.94;
      hips.rotation.x = 1.25;
      hips.rotation.z = pose.parachuteSway * 0.9;
      left.arm.rotation.set(-0.6, 0, -1.2);
      right.arm.rotation.set(-0.6, 0, 1.2);
      leftL.leg.rotation.set(-0.25, 0, -0.35);
      rightL.leg.rotation.set(-0.25, 0, 0.35);
      return;
    }

    // Driving / Superbike Riding Pose
    if (pose.phase === 'driving') {
      if (pose.ridingBike) {
        // Aerodynamic superbike sport-tuck rider pose leaning into turns
        hips.position.y = 0.72;
        hips.rotation.x = 0.36;
        spine.rotation.x = 0.42;
        spine.rotation.z = -(pose.bikeLean || 0) * 0.35;
        head.rotation.x = -0.58;
        left.arm.rotation.set(-1.28, 0.14, -0.22);
        right.arm.rotation.set(-1.28, -0.14, 0.22);
        left.forearm.rotation.set(-0.38, 0, 0);
        right.forearm.rotation.set(-0.38, 0, 0);
        leftL.leg.rotation.set(-0.92, 0.26, -0.26);
        rightL.leg.rotation.set(-0.92, -0.26, 0.26);
        leftL.shin.rotation.set(1.52, 0, 0);
        rightL.shin.rotation.set(1.52, 0, 0);
      } else {
        hips.position.y = 0.56;
        left.arm.rotation.set(-1.1, 0, -0.15);
        right.arm.rotation.set(-1.1, 0, 0.15);
        left.forearm.rotation.set(-0.55, 0, 0);
        right.forearm.rotation.set(-0.55, 0, 0);
        leftL.leg.rotation.set(-1.35, 0, 0);
        rightL.leg.rotation.set(-1.35, 0, 0);
        leftL.shin.rotation.set(1.3, 0, 0);
        rightL.shin.rotation.set(1.3, 0, 0);
      }
      return;
    }

    // Special Move Surge Pose!
    if (pose.specialPulse && pose.specialPulse > 0.05) {
      const sp = Math.sin(pose.specialPulse * Math.PI);
      hips.position.y = 0.94 + sp * 0.16;
      spine.rotation.x = -sp * 0.28;
      left.arm.rotation.set(-1.8 * sp, 0, -1.1 * sp);
      right.arm.rotation.set(-1.8 * sp, 0, 1.1 * sp);
      left.forearm.rotation.set(-0.4, 0, 0);
      right.forearm.rotation.set(-0.4, 0, 0);
      leftL.leg.rotation.set(-0.22 * sp, 0, -0.18 * sp);
      rightL.leg.rotation.set(0.22 * sp, 0, 0.18 * sp);
      return;
    }

    // --- REDESIGNED FLUID EMOTES (Party, Show Off, Champion, Sigma, Salute, Shadowbox) ---
    if (pose.emote && pose.emote !== 'none' && !isMoving) {
      hips.position.y = 0.94;
      if (pose.emote === 'victory') {
        // Champion: Triumphant double fist-pump & heroic chest lift
        const pulse = Math.sin(t * 4.8);
        const hop = Math.max(0, Math.sin(t * 2.4)) * 0.10;
        hips.position.y = 0.94 + hop;
        spine.rotation.x = -0.16;
        spine.rotation.y = Math.sin(t * 2.4) * 0.16;
        head.rotation.x = -0.10;
        left.arm.rotation.set(-2.55 + pulse * 0.28, 0.15, -0.44);
        left.forearm.rotation.set(-0.55 + pulse * 0.18, 0, 0);
        right.arm.rotation.set(-2.45 - pulse * 0.24, -0.15, 0.42);
        right.forearm.rotation.set(-0.48 - pulse * 0.15, 0, 0);
        leftL.leg.rotation.set(-0.16, 0, -0.14);
        rightL.leg.rotation.set(0.16, 0, 0.14);
        leftL.shin.rotation.set(0.14, 0, 0);
        rightL.shin.rotation.set(0.14, 0, 0);
        return;
      }
      if (pose.emote === 'flex') {
        // Show Off: Sweeping shoulder turn + double bicep power lock + confident head tilt
        const swell = Math.sin(t * 3.4) * 0.16;
        hips.rotation.y = Math.sin(t * 1.7) * 0.22;
        spine.rotation.y = Math.sin(t * 1.7) * 0.28;
        spine.rotation.x = -0.14;
        head.rotation.y = -Math.sin(t * 1.7) * 0.24;
        left.arm.rotation.set(-0.48, 0.12, -1.48 - swell);
        left.forearm.rotation.set(-1.92, 0.18, 0);
        right.arm.rotation.set(-0.48, -0.12, 1.48 + swell);
        right.forearm.rotation.set(-1.92, -0.18, 0);
        leftL.leg.rotation.set(0.08, 0, -0.18);
        rightL.leg.rotation.set(-0.08, 0, 0.18);
        return;
      }
      if (pose.emote === 'party') {
        // Party: Fluid club groove with synced hip sway, shoulder roll, alternating raised fists & knee bounce
        const beat = t * 6.2;
        const bounce = Math.abs(Math.sin(beat));
        hips.position.y = 0.89 + bounce * 0.09;
        hips.rotation.y = Math.sin(beat * 0.5) * 0.36;
        spine.rotation.z = Math.sin(beat * 0.5) * 0.16;
        spine.rotation.x = 0.06 + bounce * 0.06;
        head.rotation.z = -Math.sin(beat * 0.5) * 0.12;
        left.arm.rotation.set(-1.85 + Math.sin(beat) * 0.55, 0.22, -0.58 - Math.cos(beat) * 0.22);
        left.forearm.rotation.set(-0.95 + Math.sin(beat) * 0.35, 0, 0);
        right.arm.rotation.set(-1.85 - Math.sin(beat) * 0.55, -0.22, 0.58 + Math.cos(beat) * 0.22);
        right.forearm.rotation.set(-0.95 - Math.sin(beat) * 0.35, 0, 0);
        leftL.leg.rotation.set(-bounce * 0.22 + Math.sin(beat * 0.5) * 0.18, 0, -0.14);
        rightL.leg.rotation.set(-bounce * 0.22 - Math.sin(beat * 0.5) * 0.18, 0, 0.14);
        leftL.shin.rotation.set(bounce * 0.38, 0, 0);
        rightL.shin.rotation.set(bounce * 0.38, 0, 0);
        return;
      }
      if (pose.emote === 'sigma') {
        // Sigma: Cold composed arms-crossed chin-up stance with subtle rhythmic gaze lock
        const breath = Math.sin(t * 1.9) * 0.016;
        const nod = Math.sin(t * 1.2) * 0.04;
        hips.position.y = 0.95 + breath;
        hips.rotation.y = 0.12;
        spine.rotation.y = -0.26;
        spine.rotation.x = -0.08;
        head.rotation.y = 0.24;
        head.rotation.x = -0.13 + nod;
        left.arm.rotation.set(-0.88, 0.62, -0.16);
        left.forearm.rotation.set(-1.48, 0.38, 0);
        right.arm.rotation.set(-0.88, -0.62, 0.16);
        right.forearm.rotation.set(-1.38, -0.38, 0);
        leftL.leg.rotation.set(0.06, 0, -0.14);
        rightL.leg.rotation.set(-0.09, 0, 0.17);
        return;
      }
      if (pose.emote === 'celebrate') {
        // Celebrate: Joyful leap & fist pump spin
        const hop = Math.abs(Math.sin(t * 5.6));
        hips.position.y = 0.94 + hop * 0.22;
        hips.rotation.y = Math.sin(t * 2.8) * 0.42;
        spine.rotation.x = -0.14;
        spine.rotation.z = Math.sin(t * 5.6) * 0.12;
        head.rotation.x = -0.14;
        left.arm.rotation.set(-2.65 + hop * 0.4, 0.2, -0.52);
        left.forearm.rotation.set(-0.45, 0, 0);
        right.arm.rotation.set(-2.65 + hop * 0.4, -0.2, 0.52);
        right.forearm.rotation.set(-0.45, 0, 0);
        leftL.leg.rotation.set(-hop * 0.35, 0, -0.16);
        rightL.leg.rotation.set(-hop * 0.35, 0, 0.16);
        leftL.shin.rotation.set(hop * 0.55, 0, 0);
        rightL.shin.rotation.set(hop * 0.55, 0, 0);
        return;
      }
      if (pose.emote === 'dance') {
        // Dance: Fluid freestyle step-kick & alternating shoulder waves
        const step = t * 7.0;
        const swing = Math.sin(step);
        const half = Math.sin(step * 0.5);
        hips.position.y = 0.91 + Math.abs(swing) * 0.08;
        hips.rotation.y = half * 0.48;
        spine.rotation.y = -half * 0.32;
        spine.rotation.z = swing * 0.14;
        head.rotation.y = half * 0.22;
        left.arm.rotation.set(-1.15 + swing * 0.65, 0.38, -0.82 - half * 0.28);
        left.forearm.rotation.set(-1.2 + Math.cos(step) * 0.45, 0, 0);
        right.arm.rotation.set(-1.15 - swing * 0.65, -0.38, 0.82 - half * 0.28);
        right.forearm.rotation.set(-1.2 - Math.cos(step) * 0.45, 0, 0);
        leftL.leg.rotation.set(Math.max(-0.55, swing * 0.48), 0, -0.12);
        rightL.leg.rotation.set(Math.max(-0.55, -swing * 0.48), 0, 0.12);
        leftL.shin.rotation.set(Math.max(0.08, -swing * 0.55), 0, 0);
        rightL.shin.rotation.set(Math.max(0.08, swing * 0.55), 0, 0);
        return;
      }
      if (pose.emote === 'salute') {
        spine.rotation.y = 0;
        left.arm.rotation.set(0.08, 0, -0.1);
        left.forearm.rotation.set(-0.12, 0, 0);
        right.arm.rotation.set(-2.05, 0, 0.42);
        right.forearm.rotation.set(-1.55, 0, -0.22);
        leftL.leg.rotation.set(0, 0, -0.04);
        rightL.leg.rotation.set(0, 0, 0.04);
        return;
      }
      if (pose.emote === 'laugh') {
        // Laugh: Confident head-back chuckles with rhythmic shoulder bounce
        const chuckle = Math.sin(t * 14.0);
        const sway = Math.sin(t * 3.5);
        hips.position.y = 0.92 + Math.abs(chuckle) * 0.025;
        spine.rotation.x = -0.14 + chuckle * 0.06;
        spine.rotation.y = sway * 0.16;
        head.rotation.x = -0.26 + chuckle * 0.11;
        head.rotation.y = sway * 0.12;
        left.arm.rotation.set(-0.52 + chuckle * 0.12, 0.35, -0.32);
        left.forearm.rotation.set(-1.15, 0.25, 0);
        right.arm.rotation.set(-0.48 - chuckle * 0.12, -0.32, 0.36);
        right.forearm.rotation.set(-1.05, -0.22, 0);
        leftL.leg.rotation.set(-0.08, 0, -0.12);
        rightL.leg.rotation.set(0.08, 0, 0.12);
        return;
      }
      if (pose.emote === 'shadowbox') {
        const combo = t * 7.8;
        const jab = Math.max(0, Math.sin(combo));
        const cross = Math.max(0, Math.sin(combo + Math.PI));
        hips.position.y = 0.90 + Math.abs(Math.cos(combo)) * 0.04;
        spine.rotation.y = (cross - jab) * 0.45;
        left.arm.rotation.set(-1.2 - jab * 0.6, 0.2, -0.25);
        left.forearm.rotation.set(-1.4 + jab * 1.15, 0, 0);
        right.arm.rotation.set(-1.2 - cross * 0.65, -0.2, 0.25);
        right.forearm.rotation.set(-1.4 + cross * 1.15, 0, 0);
        leftL.leg.rotation.set(-0.22, 0, -0.15);
        rightL.leg.rotation.set(0.24, 0, 0.15);
        leftL.shin.rotation.set(0.25, 0, 0);
        rightL.shin.rotation.set(0.25, 0, 0);
        return;
      }
    }

    // --- SHOWCASE LOBBY STANCE (Distinct Heroic Stance + Lively Breathing, Weight Shift & Glance!) ---
    if (pose.phase === 'showcase') {
      const breath = Math.sin(t * 2.05) * 0.018;
      const sway = Math.sin(t * 0.72) * 0.022;
      const glance = Math.sin(t * 0.48) * 0.12 + Math.sin(t * 1.13) * 0.03;
      const nod = Math.sin(t * 1.32) * 0.026;
      const shoulderLift = Math.sin(t * 2.05 - 0.35) * 0.032;

      hips.position.x = sway;
      hips.position.y = 0.94 + breath;
      spine.rotation.z = -sway * 1.45;
      spine.rotation.x = Math.sin(t * 2.05) * 0.018;

      if (arch === 'horned_bruiser') {
        hips.rotation.y = Math.sin(t * 0.55) * 0.05;
        spine.rotation.y = -0.14 + sway * 1.8;
        head.rotation.set(nod, 0.14 + glance, 0);
        leftL.leg.rotation.set(0.06, 0, -0.16);
        rightL.leg.rotation.set(-0.08, 0, 0.16);
        left.arm.rotation.set(-0.18 + shoulderLift, 0.12, -0.22 - shoulderLift * 0.5);
        left.forearm.rotation.set(-0.42 + breath * 1.6, 0.18, 0);
        right.arm.rotation.set(-0.26 - shoulderLift * 0.6, -0.28, 0.14);
        right.forearm.rotation.set(-0.52, -0.25, 0);
      } else if (arch === 'female_striker') {
        hips.rotation.y = 0.16 + Math.sin(t * 0.6) * 0.06;
        spine.rotation.y = -0.14 + sway * 1.6;
        head.rotation.set(nod, -0.02 + glance, -sway * 0.8);
        leftL.leg.rotation.set(-0.06, 0, -0.09);
        rightL.leg.rotation.set(0.10, 0, 0.11);
        left.arm.rotation.set(-0.24 + shoulderLift, 0.24, -0.14 - shoulderLift * 0.4);
        left.forearm.rotation.set(-0.48 + breath * 1.8, 0.28, 0);
        right.arm.rotation.set(-0.30 - shoulderLift * 0.5, -0.26, 0.12);
        right.forearm.rotation.set(-0.56, -0.24, 0);
      } else if (arch === 'arcane_mystic') {
        hips.position.y = 0.96 + Math.sin(t * 2.15) * 0.032;
        hips.rotation.y = Math.sin(t * 0.52) * 0.06;
        spine.rotation.y = -0.16 + sway * 1.5;
        head.rotation.set(nod, 0.16 + glance, 0);
        leftL.leg.rotation.set(0.04, 0, -0.11);
        rightL.leg.rotation.set(-0.06, 0, 0.11);
        left.arm.rotation.set(-0.16 + shoulderLift * 1.2, 0.10, -0.22 - shoulderLift * 0.6);
        left.forearm.rotation.set(-0.38, 0.16, 0);
        right.arm.rotation.set(-0.28 - shoulderLift * 0.8, -0.24, 0.12);
        right.forearm.rotation.set(-0.52, -0.22, 0);
      } else {
        hips.rotation.y = Math.sin(t * 0.55) * 0.05;
        spine.rotation.y = -0.18 + sway * 1.6;
        head.rotation.set(nod, 0.18 + glance, -sway * 0.6);
        leftL.leg.rotation.set(0.08, 0, -0.11);
        rightL.leg.rotation.set(-0.10, 0, 0.13);
        left.arm.rotation.set(-0.26 + shoulderLift, 0.28, -0.12 - shoulderLift * 0.4);
        left.forearm.rotation.set(-0.48 + breath * 1.8, 0.34, 0);
        right.arm.rotation.set(-0.32 - shoulderLift * 0.6, -0.28, 0.10);
        right.forearm.rotation.set(-0.56, -0.26, 0);
      }
      leftL.shin.rotation.set(0.06 - sway * 0.8, 0, 0);
      rightL.shin.rotation.set(0.08 + sway * 0.8, 0, 0);
      return;
    }

    // --- ON-FOOT COMBAT LOCOMOTION, JUMPING, CROUCH, PRONE, MELEE, ADS & RELOAD ---
    if (pose.prone) {
      const crawl = isMoving ? Math.sin(t * 7.5) * 0.24 : 0;
      hips.position.y = 0.24;
      hips.rotation.x = 1.28;
      spine.rotation.x = -0.35;
      head.rotation.x = -0.82 - pose.pitch * 0.4;
      leftL.leg.rotation.set(0.1 + crawl, 0, -0.14);
      rightL.leg.rotation.set(0.1 - crawl, 0, 0.14);
      leftL.shin.rotation.set(0.15, 0, 0);
      rightL.shin.rotation.set(0.15, 0, 0);
      right.arm.rotation.set(-1.42, -0.18, 0.12);
      right.forearm.rotation.set(-0.52, 0, 0);
      left.arm.rotation.set(-1.35 + crawl, 0.35, -0.12);
      left.forearm.rotation.set(-0.62, 0, 0);
      return;
    }

    const crouchDrop = pose.crouching ? 0.26 : 0;
    const strideFreq = pose.speed > 8.5 ? 11.5 : 8.5;
    const strideAmp = isMoving ? Math.min(0.85, pose.speed * 0.085) : 0;
    const bob = isMoving && pose.grounded ? Math.abs(Math.sin(t * strideFreq)) * 0.055 : Math.sin(t * 2.1) * 0.012;

    hips.position.y = 0.94 - crouchDrop + bob;
    spine.rotation.x = (pose.crouching ? 0.22 : isMoving ? 0.11 : 0.02) - pose.pitch * 0.25;
    head.rotation.x = -pose.pitch * 0.55;

    if (!pose.grounded) {
      // Crisp airborne jump tuck
      leftL.leg.rotation.set(-0.55, 0, -0.12);
      rightL.leg.rotation.set(-0.22, 0, 0.12);
      leftL.shin.rotation.set(0.85, 0, 0);
      rightL.shin.rotation.set(0.45, 0, 0);
    } else if (isMoving) {
      const s = Math.sin(t * strideFreq);
      leftL.leg.rotation.set(s * strideAmp, 0, -0.05);
      rightL.leg.rotation.set(-s * strideAmp, 0, 0.05);
      leftL.shin.rotation.set(Math.max(0.06, -s * strideAmp * 0.95) + crouchDrop * 1.4, 0, 0);
      rightL.shin.rotation.set(Math.max(0.06, s * strideAmp * 0.95) + crouchDrop * 1.4, 0, 0);
    } else {
      leftL.leg.rotation.set(-crouchDrop * 1.5, 0, -0.08);
      rightL.leg.rotation.set(-crouchDrop * 1.5, 0, 0.08);
      leftL.shin.rotation.set(crouchDrop * 2.6, 0, 0);
      rightL.shin.rotation.set(crouchDrop * 2.6, 0, 0);
    }

    // Weapon holding, melee slash, ADS, recoil kick, and reload animation
    const aimPitch = pose.pitch * 0.65;
    const recoilKick = pose.recoil * 1.45;
    if (pose.meleeTimer && pose.meleeTimer > 0) {
      const sw = Math.sin((pose.meleeTimer / 0.42) * Math.PI);
      spine.rotation.y = sw * 0.65;
      right.arm.rotation.set(-1.35 - sw * 0.6, -0.35 + sw * 0.9, 0.45);
      right.forearm.rotation.set(-0.45, 0, 0);
      left.arm.rotation.set(-0.72, 0.42, -0.32);
      left.forearm.rotation.set(-0.95, 0, 0);
    } else if (pose.reloadProgress > 0) {
      const rp = Math.sin(pose.reloadProgress * Math.PI);
      right.arm.rotation.set(-0.72 - rp * 0.20, -0.20, 0.14);
      right.forearm.rotation.set(-0.65, 0, 0);
      left.arm.rotation.set(-0.55 - rp * 0.45, 0.42, -0.10);
      left.forearm.rotation.set(-0.82 + rp * 0.35, 0, 0);
      weaponRig.magGroup.position.set(
        weaponRig.magHomePos.x,
        weaponRig.magHomePos.y - rp * 0.18,
        weaponRig.magHomePos.z + (currentWeaponId === 'm870' ? rp * 0.12 : 0),
      );
    } else if (pose.ads) {
      weaponRig.magGroup.position.copy(weaponRig.magHomePos);
      right.arm.rotation.set(-0.92 - aimPitch - recoilKick, -0.22, 0.06);
      right.forearm.rotation.set(-0.55, 0, 0);
      left.arm.rotation.set(-0.84 - aimPitch - recoilKick * 0.8, 0.48, -0.08);
      left.forearm.rotation.set(-0.68, 0, 0);
    } else {
      weaponRig.magGroup.position.copy(weaponRig.magHomePos);
      right.arm.rotation.set(-0.74 - aimPitch - recoilKick, -0.20, 0.10);
      right.forearm.rotation.set(-0.58, 0, 0);
      left.arm.rotation.set(-0.68 - aimPitch - recoilKick * 0.7, 0.44, -0.10);
      left.forearm.rotation.set(-0.66, 0, 0);
    }
  };

  const dispose = () => {
    weaponRig.dispose();
    backWeaponRig.dispose();
    holsteredSidearm.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    hips,
    spine,
    head,
    leftArm: left.arm,
    leftForearm: left.forearm,
    rightArm: right.arm,
    rightForearm: right.forearm,
    leftLeg: leftL.leg,
    leftShin: leftL.shin,
    rightLeg: rightL.leg,
    rightShin: rightL.shin,
    weaponMount,
    parachuteGroup,
    weaponRig,
    operatorId: op.id,
    skinId: skin.id,
    implantId,
    visorTintId,
    weaponId: currentWeaponId,
    weaponSkinId: currentWeaponSkinId,
    setWeapon,
    updatePose,
    dispose,
  };
}

/**
 * Builds a standalone 3D PBR backpack model for dedicated 360° Preview Only inspection.
 */
export function buildStandaloneBackpack3D(backpackId: BackpackId): {
  root: THREE.Group;
  dispose: () => void;
} {
  const root = new THREE.Group();
  const activeId: BackpackId = backpackId === 'none' ? 'tactical_pack' : backpackId;
  const bpSpec = BACKPACKS[activeId] || BACKPACKS.tactical_pack;
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bpSpec.bodyHex,
    roughness: activeId === 'carbon_wing' ? 0.28 : 0.56,
    metalness: activeId === 'carbon_wing' ? 0.68 : 0.26,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#2b3445',
    roughness: 0.34,
    metalness: 0.72,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: '#121720',
    roughness: 0.76,
    metalness: 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: bpSpec.accentHex,
    emissive: new THREE.Color(bpSpec.accentHex),
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.5,
  });
  disposables.push(bodyMat, metalMat, strapMat, accentMat);

  const bpGroup = new THREE.Group();
  bpGroup.scale.setScalar(2.4);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.32, 0.028), strapMat);
    strap.position.set(side * 0.115, 0.03, 0.095);
    bpGroup.add(strap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.026, 0.036), metalMat);
    buckle.position.set(side * 0.115, -0.04, 0.095);
    bpGroup.add(buckle);
  }

  if (activeId === 'tactical_pack') {
    const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.15), bodyMat);
    bpGroup.add(mainPack);
    const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.09, 0.165), strapMat);
    topFlap.position.set(0, 0.16, -0.01);
    bpGroup.add(topFlap);
    const frontPouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.06), metalMat);
    frontPouch.position.set(0, -0.06, -0.095);
    bpGroup.add(frontPouch);
    for (const side of [-1, 1]) {
      const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.19, 12), metalMat);
      canister.position.set(side * 0.165, -0.04, -0.02);
      bpGroup.add(canister);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.3, 8), metalMat);
    antenna.position.set(0.1, 0.3, -0.03);
    bpGroup.add(antenna);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.012), accentMat);
    patch.position.set(0, 0.085, -0.082);
    bpGroup.add(patch);
  } else if (activeId === 'carbon_wing') {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.13), bodyMat);
    bpGroup.add(shell);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.048), metalMat);
      wing.position.set(side * 0.165, 0.07, -0.03);
      wing.rotation.z = side * -0.32;
      wing.rotation.y = side * 0.25;
      bpGroup.add(wing);
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.1, 12), accentMat);
      thruster.position.set(side * 0.085, -0.18, -0.03);
      bpGroup.add(thruster);
    }
    const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.3, 0.022), accentMat);
    spineStrip.position.set(0, 0.02, -0.072);
    bpGroup.add(spineStrip);
  } else if (activeId === 'med_rig') {
    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.35, 0.14), bodyMat);
    bpGroup.add(caseMesh);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.016), accentMat);
    crossH.position.set(0, 0.04, -0.076);
    bpGroup.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 0.016), accentMat);
    crossV.position.set(0, 0.04, -0.076);
    bpGroup.add(crossV);
    for (const side of [-1, 1]) {
      const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 12), accentMat);
      vial.position.set(side * 0.16, 0.01, -0.02);
      bpGroup.add(vial);
    }
  } else {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.16), bodyMat);
    bpGroup.add(core);
    for (const side of [-1, 1]) {
      const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 14), metalMat);
      cell.position.set(side * 0.1, 0, -0.08);
      bpGroup.add(cell);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.034, 14), accentMat);
      band.position.set(side * 0.1, 0.075, -0.08);
      bpGroup.add(band);
    }
  }

  bpGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      disposables.push(m.geometry);
    }
  });

  bpGroup.rotation.y = Math.PI * 0.82;
  root.add(bpGroup);

  return {
    root,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

