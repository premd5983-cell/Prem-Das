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

  // 2. Optic Attachment (sniper always gets high-mag scope or upgraded 8x)
  const effectiveOptic = weaponId === 'm24' ? 'sniper_8x' : attachments.optic;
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
