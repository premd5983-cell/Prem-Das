import * as THREE from 'three';
import {
  DEFAULT_WEAPON_ATTACHMENTS,
  WEAPON_SKINS,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
} from '@/lib/world/types';

export interface WeaponRig3D {
  root: THREE.Group;
  magGroup: THREE.Group;
  muzzleFlash: THREE.Mesh;
  muzzlePos: THREE.Vector3;
  magHomePos: THREE.Vector3;
  weaponId: WeaponId;
  setMuzzleFlash: (intensity: number | boolean) => void;
  dispose: () => void;
}

/**
 * Builds an articulated, multi-part realistic 3D tactical firearm with PBR gunmetal finishes,
 * customizable attachments (suppressor/compensator, holo/8x optics, foregrip/laser),
 * Picatinny rails, and a detachable magazine group for 3D reload sequences.
 */
export function buildWeapon3D(
  weaponId: WeaponId,
  skinId: WeaponSkinId,
  attachments: WeaponAttachments = DEFAULT_WEAPON_ATTACHMENTS,
): WeaponRig3D {
  const skin = WEAPON_SKINS[skinId] || WEAPON_SKINS.matte_carbon;
  const root = new THREE.Group();
  root.name = `weapon_${weaponId}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.bodyHex,
      metalness: skin.metalness,
      roughness: skin.roughness,
    }),
  );
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.accentHex,
      metalness: 0.84,
      roughness: 0.28,
    }),
  );
  const barrelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1f25',
      metalness: 0.92,
      roughness: 0.22,
    }),
  );
  const gripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#14171c',
      metalness: 0.12,
      roughness: 0.78,
    }),
  );
  const lensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#1e5078',
      metalness: 0.2,
      roughness: 0.05,
      clearcoat: 1.0,
      reflectivity: 1.0,
    }),
  );
  const laserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 2.8,
      roughness: 0.2,
    }),
  );
  const flashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffbe6b',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const addPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot?: [number, number, number],
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const magGroup = new THREE.Group();
  root.add(magGroup);

  let muzzleZ = -0.68;
  let muzzleY = 0.035;
  let railTopY = 0.068;
  let foregripZ = -0.26;
  const magHomePos = new THREE.Vector3(0, -0.075, -0.06);

  if (weaponId === 'm4a1') {
    addPart(root, new THREE.BoxGeometry(0.052, 0.075, 0.26), bodyMat, [0, 0.02, 0.0]);
    addPart(root, new THREE.BoxGeometry(0.032, 0.016, 0.44), railMat, [0, 0.064, -0.1]);
    addPart(root, new THREE.BoxGeometry(0.054, 0.056, 0.28), railMat, [0, 0.026, -0.26]);
    addPart(root, new THREE.CylinderGeometry(0.011, 0.012, 0.24, 12), barrelMat, [0, 0.032, -0.50], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.018, 0.018, 0.18, 10), railMat, [0, 0.028, 0.20], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.046, 0.115, 0.12), gripMat, [0, -0.005, 0.28]);
    addPart(root, new THREE.BoxGeometry(0.034, 0.11, 0.044), gripMat, [0, -0.065, 0.075], [0.28, 0, 0]);
    magHomePos.set(0, -0.085, -0.065);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.028, 0.15, 0.06), railMat, [0, 0, 0], [-0.16, 0, 0]);
    muzzleZ = -0.64;
    muzzleY = 0.032;
    railTopY = 0.072;
    foregripZ = -0.28;
  } else if (weaponId === 'mp5sd') {
    addPart(root, new THREE.BoxGeometry(0.046, 0.072, 0.24), bodyMat, [0, 0.02, 0.0]);
    addPart(root, new THREE.CylinderGeometry(0.026, 0.026, 0.30, 14), gripMat, [0, 0.024, -0.26], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.020, 0.020, 0.12, 12), barrelMat, [0, 0.024, -0.46], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.042, 0.095, 0.032), gripMat, [0, 0.0, 0.25]);
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.14, 8), railMat, [-0.018, 0.022, 0.17], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.14, 8), railMat, [0.018, 0.022, 0.17], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.032, 0.10, 0.042), gripMat, [0, -0.06, 0.065], [0.24, 0, 0]);
    magHomePos.set(0, -0.09, -0.07);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.022, 0.165, 0.036), barrelMat, [0, 0, 0], [-0.22, 0, 0]);
    muzzleZ = -0.53;
    muzzleY = 0.024;
    railTopY = 0.060;
    foregripZ = -0.24;
  } else if (weaponId === 'm24') {
    addPart(root, new THREE.BoxGeometry(0.052, 0.068, 0.42), bodyMat, [0, 0.012, -0.04]);
    addPart(root, new THREE.BoxGeometry(0.048, 0.115, 0.24), bodyMat, [0, -0.005, 0.25]);
    addPart(root, new THREE.BoxGeometry(0.044, 0.032, 0.11), gripMat, [0, 0.06, 0.23]);
    addPart(root, new THREE.CylinderGeometry(0.012, 0.016, 0.56, 14), barrelMat, [0, 0.034, -0.50], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.20, 8), railMat, [-0.032, -0.018, -0.36], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.007, 0.007, 0.20, 8), railMat, [0.032, -0.018, -0.36], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), barrelMat, [0.042, 0.025, 0.04], [0, 0, Math.PI / 2]);
    magHomePos.set(0, -0.055, -0.05);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.034, 0.075, 0.078), barrelMat, [0, 0, 0]);
    muzzleZ = -0.79;
    muzzleY = 0.034;
    railTopY = 0.056;
    foregripZ = -0.22;
  } else if (weaponId === 'm870') {
    addPart(root, new THREE.BoxGeometry(0.052, 0.072, 0.25), bodyMat, [0, 0.018, 0.0]);
    addPart(root, new THREE.BoxGeometry(0.046, 0.11, 0.26), gripMat, [0, -0.018, 0.24], [-0.1, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.016, 0.017, 0.54, 12), barrelMat, [0, 0.036, -0.39], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.014, 0.014, 0.44, 12), railMat, [0, 0.004, -0.34], [Math.PI / 2, 0, 0]);
    magHomePos.set(0, -0.002, -0.28);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.052, 0.048, 0.16), gripMat, [0, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.028, 0.014, 0.18), railMat, [0, 0.06, -0.02]);
    muzzleZ = -0.66;
    muzzleY = 0.036;
    railTopY = 0.066;
    foregripZ = -0.28;
  } else if (weaponId === 'ak47') {
    // AK-47V Warlord: stamped steel receiver, rich walnut laminate furniture, gas tube, iconic curved 7.62 mag, tall front sight post
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b3819', metalness: 0.08, roughness: 0.56 }),
    );
    addPart(root, new THREE.BoxGeometry(0.052, 0.072, 0.30), bodyMat, [0, 0.018, -0.02]);
    addPart(root, new THREE.BoxGeometry(0.044, 0.032, 0.24), barrelMat, [0, 0.066, -0.02]);
    // Walnut buttstock angled slightly down
    addPart(root, new THREE.BoxGeometry(0.044, 0.105, 0.24), woodMat, [0, -0.012, 0.24], [-0.14, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.046, 0.118, 0.024), gripMat, [0, -0.028, 0.36], [-0.14, 0, 0]);
    // Wood handguard + upper gas tube
    addPart(root, new THREE.BoxGeometry(0.056, 0.060, 0.22), woodMat, [0, 0.016, -0.27]);
    addPart(root, new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10), barrelMat, [0, 0.056, -0.29], [Math.PI / 2, 0, 0]);
    // Heavy barrel + slanted AK muzzle brake + tall triangular front sight
    addPart(root, new THREE.CylinderGeometry(0.012, 0.014, 0.36, 12), barrelMat, [0, 0.026, -0.51], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.014, 0.052, 0.028), barrelMat, [0, 0.052, -0.62]);
    addPart(root, new THREE.BoxGeometry(0.032, 0.105, 0.042), woodMat, [0, -0.064, 0.08], [0.30, 0, 0]);
    // Iconic deeply curved 7.62x39mm banana magazine (2 angled segments)
    magHomePos.set(0, -0.072, -0.08);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.030, 0.11, 0.064), railMat, [0, 0.0, 0], [-0.18, 0, 0]);
    addPart(magGroup, new THREE.BoxGeometry(0.030, 0.11, 0.062), railMat, [0, -0.092, -0.038], [-0.46, 0, 0]);
    muzzleZ = -0.69;
    muzzleY = 0.026;
    railTopY = 0.082;
    foregripZ = -0.29;
  } else if (weaponId === 'scar_h') {
    // SCAR-H Mark 17: bulky monolithic flat-dark-earth upper, UGG folding boot stock, quad rails, heavy 7.62x51mm straight mag
    const fdeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#a89068', metalness: 0.24, roughness: 0.54 }),
    );
    addPart(root, new THREE.BoxGeometry(0.062, 0.092, 0.48), fdeMat, [0, 0.032, -0.10]);
    addPart(root, new THREE.BoxGeometry(0.054, 0.046, 0.28), bodyMat, [0, -0.028, -0.02]);
    addPart(root, new THREE.BoxGeometry(0.042, 0.016, 0.50), railMat, [0, 0.082, -0.10]);
    // Side Picatinny rails
    for (const side of [-1, 1]) {
      addPart(root, new THREE.BoxGeometry(0.014, 0.024, 0.22), railMat, [side * 0.036, 0.028, -0.24]);
    }
    // Signature folding adjustable cheek-rest "boot" stock
    addPart(root, new THREE.BoxGeometry(0.048, 0.072, 0.20), fdeMat, [0, 0.022, 0.24]);
    addPart(root, new THREE.BoxGeometry(0.050, 0.132, 0.075), fdeMat, [0, -0.012, 0.33]);
    addPart(root, new THREE.BoxGeometry(0.052, 0.136, 0.024), gripMat, [0, -0.014, 0.37]);
    // Heavy fluted barrel + gas block
    addPart(root, new THREE.CylinderGeometry(0.014, 0.016, 0.32, 12), barrelMat, [0, 0.036, -0.49], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.030, 0.052, 0.048), barrelMat, [0, 0.056, -0.37]);
    addPart(root, new THREE.BoxGeometry(0.034, 0.108, 0.042), gripMat, [0, -0.072, 0.07], [0.25, 0, 0]);
    magHomePos.set(0, -0.095, -0.075);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.034, 0.145, 0.072), fdeMat, [0, 0, 0]);
    muzzleZ = -0.65;
    muzzleY = 0.036;
    railTopY = 0.090;
    foregripZ = -0.26;
  } else if (weaponId === 'vector') {
    // KRISS Vector .45: unmistakable boxy downward Super-V recoil housing, ultra-compact skeleton stock, low barrel axis
    addPart(root, new THREE.BoxGeometry(0.056, 0.068, 0.34), bodyMat, [0, 0.036, -0.04]);
    // Signature vertical-drop Super-V bolt shroud ahead of magazine well
    addPart(root, new THREE.BoxGeometry(0.052, 0.165, 0.115), railMat, [0, -0.044, -0.175], [0.16, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.036, 0.016, 0.38), railMat, [0, 0.074, -0.06]);
    // Short recessed barrel low on receiver + square shroud
    addPart(root, new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), barrelMat, [0, 0.022, -0.28], [Math.PI / 2, 0, 0]);
    // Compact side-folding skeletonized stock
    addPart(root, new THREE.BoxGeometry(0.028, 0.022, 0.18), gripMat, [0, 0.048, 0.21]);
    addPart(root, new THREE.BoxGeometry(0.028, 0.022, 0.17), gripMat, [0, -0.008, 0.20], [-0.28, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.038, 0.102, 0.030), gripMat, [0, 0.016, 0.30]);
    addPart(root, new THREE.BoxGeometry(0.034, 0.098, 0.042), gripMat, [0, -0.042, 0.09], [0.22, 0, 0]);
    // Extended straight .45 ACP Glock-style stick magazine
    magHomePos.set(0, -0.11, -0.055);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.026, 0.21, 0.038), barrelMat, [0, 0, 0], [-0.26, 0, 0]);
    muzzleZ = -0.37;
    muzzleY = 0.022;
    railTopY = 0.082;
    foregripZ = -0.22;
  } else if (weaponId === 'awm') {
    // AWM Zenith .338: iconic olive-drab thumbhole chassis, massive fluted long barrel, twin-chamber muzzle brake, heavy bipod
    const oliveMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#4c5c3e', metalness: 0.18, roughness: 0.58 }),
    );
    addPart(root, new THREE.BoxGeometry(0.058, 0.078, 0.52), oliveMat, [0, 0.010, -0.06]);
    addPart(root, new THREE.BoxGeometry(0.050, 0.125, 0.28), oliveMat, [0, -0.010, 0.28]);
    // Cheek riser + rubber recoil buttpad
    addPart(root, new THREE.BoxGeometry(0.046, 0.036, 0.12), gripMat, [0, 0.066, 0.26]);
    addPart(root, new THREE.BoxGeometry(0.052, 0.132, 0.026), gripMat, [0, -0.010, 0.42]);
    // Heavy machined receiver + bolt handle
    addPart(root, new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12), barrelMat, [0, 0.048, -0.04], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.008, 0.008, 0.072, 8), railMat, [0.044, 0.036, 0.04], [0, 0, Math.PI / 2]);
    addPart(root, new THREE.SphereGeometry(0.014, 8, 8), gripMat, [0.082, 0.036, 0.04]);
    // Long free-floated heavy .338 barrel + twin-chamber rectangular muzzle brake
    addPart(root, new THREE.CylinderGeometry(0.014, 0.019, 0.68, 14), barrelMat, [0, 0.048, -0.49], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.BoxGeometry(0.046, 0.036, 0.095), barrelMat, [0, 0.048, -0.84]);
    // Folded heavy tactical bipod legs
    for (const side of [-1, 1]) {
      addPart(root, new THREE.CylinderGeometry(0.009, 0.009, 0.25, 8), railMat, [side * 0.038, -0.022, -0.42], [Math.PI / 2, 0, 0]);
    }
    magHomePos.set(0, -0.068, -0.06);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.038, 0.095, 0.092), barrelMat, [0, 0, 0]);
    muzzleZ = -0.89;
    muzzleY = 0.048;
    railTopY = 0.070;
    foregripZ = -0.26;
  } else {
    addPart(root, new THREE.BoxGeometry(0.036, 0.052, 0.24), bodyMat, [0, 0.036, -0.06]);
    addPart(root, new THREE.BoxGeometry(0.034, 0.024, 0.18), railMat, [0, 0.004, -0.03]);
    addPart(root, new THREE.BoxGeometry(0.032, 0.105, 0.046), gripMat, [0, -0.055, 0.035], [0.22, 0, 0]);
    magHomePos.set(0, -0.065, 0.035);
    magGroup.position.copy(magHomePos);
    addPart(magGroup, new THREE.BoxGeometry(0.024, 0.095, 0.036), barrelMat, [0, 0, 0], [0.22, 0, 0]);
    muzzleZ = -0.19;
    muzzleY = 0.038;
    railTopY = 0.064;
    foregripZ = -0.11;
  }

  // --- VISIBLE 3D WEAPON ATTACHMENTS ---
  // 1. Muzzle Attachment
  if (attachments.muzzle === 'suppressor') {
    const supLen = weaponId === 'deagle' ? 0.14 : 0.20;
    addPart(
      root,
      new THREE.CylinderGeometry(0.022, 0.022, supLen, 14),
      gripMat,
      [0, muzzleY, muzzleZ - supLen * 0.5],
      [Math.PI / 2, 0, 0],
    );
    muzzleZ -= supLen;
  } else if (attachments.muzzle === 'compensator') {
    addPart(root, new THREE.BoxGeometry(0.032, 0.028, 0.068), railMat, [0, muzzleY, muzzleZ - 0.034]);
    muzzleZ -= 0.068;
  } else {
    addPart(
      root,
      new THREE.CylinderGeometry(0.015, 0.014, 0.045, 10),
      barrelMat,
      [0, muzzleY, muzzleZ - 0.02],
      [Math.PI / 2, 0, 0],
    );
    muzzleZ -= 0.04;
  }

  // 2. Optic Attachment (sniper rifles always get high-mag scope or upgraded 8x)
  const effectiveOptic = weaponId === 'm24' || weaponId === 'awm' ? 'sniper_8x' : attachments.optic;
  if (effectiveOptic === 'sniper_8x') {
    addPart(root, new THREE.CylinderGeometry(0.019, 0.019, 0.28, 14), barrelMat, [0, railTopY + 0.032, -0.05], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CylinderGeometry(0.028, 0.020, 0.08, 14), barrelMat, [0, railTopY + 0.032, -0.21], [Math.PI / 2, 0, 0]);
    addPart(root, new THREE.CircleGeometry(0.024, 14), lensMat, [0, railTopY + 0.032, -0.252], [0, Math.PI, 0]);
    addPart(root, new THREE.BoxGeometry(0.024, 0.028, 0.022), railMat, [0, railTopY + 0.008, -0.11]);
    addPart(root, new THREE.BoxGeometry(0.024, 0.028, 0.022), railMat, [0, railTopY + 0.008, 0.02]);
  } else if (effectiveOptic === 'holo') {
    const holoZ = weaponId === 'deagle' ? -0.02 : -0.02;
    addPart(root, new THREE.BoxGeometry(0.036, 0.036, 0.064), railMat, [0, railTopY + 0.018, holoZ]);
    addPart(root, new THREE.PlaneGeometry(0.026, 0.024), lensMat, [0, railTopY + 0.020, holoZ - 0.033], [0, Math.PI, 0]);
  }

  // 3. Underbarrel Grip / Tactical Laser Attachment
  if (weaponId !== 'deagle' && attachments.grip === 'angled') {
    addPart(root, new THREE.BoxGeometry(0.028, 0.068, 0.038), gripMat, [0, -0.028, foregripZ], [-0.28, 0, 0]);
  } else if (attachments.grip === 'laser') {
    const laserX = weaponId === 'deagle' ? 0 : 0.032;
    const laserY = weaponId === 'deagle' ? -0.016 : 0.024;
    addPart(root, new THREE.BoxGeometry(0.022, 0.022, 0.062), railMat, [laserX, laserY, foregripZ]);
    addPart(
      root,
      new THREE.CylinderGeometry(0.004, 0.004, 0.014, 8),
      laserMat,
      [laserX, laserY, foregripZ - 0.036],
      [Math.PI / 2, 0, 0],
    );
  }

  // Starburst muzzle flash mesh (hidden until firing frame)
  const flashGeo = trackGeo(new THREE.OctahedronGeometry(0.09, 0));
  flashGeo.scale(1.0, 1.0, 2.2);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, muzzleY, muzzleZ - 0.05);
  muzzleFlash.visible = false;
  root.add(muzzleFlash);

  const setMuzzleFlash = (intensity: number | boolean) => {
    const val = typeof intensity === 'boolean' ? (intensity ? 1.0 : 0) : intensity;
    const active = val > 0.04;
    muzzleFlash.visible = active;
    if (active) {
      const s = (attachments.muzzle === 'suppressor' ? 0.45 : 0.75) + Math.min(1.3, val) * 0.65;
      muzzleFlash.scale.set(s, s, s * 1.15);
      muzzleFlash.rotation.z += 1.37;
      flashMat.opacity = Math.min(1, 0.55 + val * 0.45);
    }
  };

  return {
    root,
    magGroup,
    muzzleFlash,
    muzzlePos: new THREE.Vector3(0, muzzleY, muzzleZ),
    magHomePos,
    weaponId,
    setMuzzleFlash,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
