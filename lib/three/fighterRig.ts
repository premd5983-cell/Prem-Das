import * as THREE from 'three';
import { FIGHTERS, FighterId, FighterState, MOVES } from '../combat/types';
import {
  ProceduralTextureSet,
  createContactShadowTexture,
  createFabricTextureSet,
  createSkinTextureSet,
} from './textures';

export interface FighterRig {
  id: FighterId;
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  shoulderL: THREE.Group;
  elbowL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  hipL: THREE.Group;
  kneeL: THREE.Group;
  ankleL: THREE.Group;
  hipR: THREE.Group;
  kneeR: THREE.Group;
  ankleR: THREE.Group;
  shadowMesh: THREE.Mesh;
  skinMaterial: THREE.MeshPhysicalMaterial;
  topMaterial: THREE.MeshStandardMaterial;
  blinkTimer: number;
  blinkDuration: number;
  dispose: () => void;
}

function makeLatheProfile(points: Array<[number, number]>, segments = 20): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically proportioned, composite multi-part 3D human fighter rig
 * with sculpted musculature, subsurface-like PBR skin, corneal eye highlights,
 * tactile fabric clothing, taped knuckles/gloves, and detailed combat boots.
 */
export function buildFighterRig(
  id: FighterId,
  maxAnisotropy: number,
  castShadow: boolean,
): FighterRig {
  const profile = FIGHTERS[id];
  const v = profile.visual;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const skinTex: ProceduralTextureSet = track(
    createSkinTextureSet(v, maxAnisotropy, id === 'marcus' ? 11 : id === 'elena' ? 22 : 33),
  );
  const topTex: ProceduralTextureSet = track(
    createFabricTextureSet(v.topColor, v.topAccent, maxAnisotropy, id === 'marcus' ? 44 : 55),
  );
  const pantsTex: ProceduralTextureSet = track(
    createFabricTextureSet(v.pantsColor, '#2e333a', maxAnisotropy, 66),
  );
  const shadowTex = track(createContactShadowTexture());

  // Physically based materials with deliberate roughness/metalness contrast across parts
  const skinMaterial = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e6cfc0'),
      map: skinTex.map,
      bumpMap: skinTex.bumpMap,
      bumpScale: 0.011,
      roughnessMap: skinTex.roughnessMap,
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity: 0.45,
      sheen: 0.45,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(v.skinSubsurface),
      clearcoat: 0.22,
      clearcoatRoughness: 0.28,
    }),
  );

  const topMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: topTex.map,
      bumpMap: topTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: topTex.roughnessMap,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );

  const pantsMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pantsTex.map,
      bumpMap: pantsTex.bumpMap,
      bumpScale: 0.014,
      roughnessMap: pantsTex.roughnessMap,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );

  const leatherMaterial = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.bootColor),
      roughness: 0.36,
      metalness: 0.08,
    }),
  );

  const metalMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c848e,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const wrapMaterial = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.wrapColor),
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const hairMaterial = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.hairColor),
      roughness: 0.44, // Damp hair sheen
      metalness: 0.05,
    }),
  );

  const eyeScleraMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeae6e1,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  const irisMat = track(
    new THREE.MeshStandardMaterial({
      color: id === 'elena' ? 0x241712 : id === 'viktor' ? 0x3b4d5c : 0x3a473e,
      roughness: 0.14,
      metalness: 0.1,
    }),
  );

  const rubberSoleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x101215,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const addShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Root pivoted at ground center (y = 0)
  const root = new THREE.Group();
  root.scale.set(v.heightScale, v.heightScale, v.heightScale);

  // Soft radial contact shadow flush on concrete (y = 0.015)
  const shadowGeo = track(new THREE.CircleGeometry(0.68, 28));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  // --- PELVIS & HIPS ---
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const pelvisGeo = track(
    makeLatheProfile([
      [0.14 * v.torsoScale, -0.1],
      [0.17 * v.torsoScale, -0.02],
      [0.165 * v.torsoScale, 0.09],
      [0.145 * v.torsoScale, 0.14],
    ]),
  );
  const pelvisMesh = addShadow(new THREE.Mesh(pelvisGeo, pantsMaterial));
  pelvisMesh.scale.set(1.12, 1, 0.82);
  hips.add(pelvisMesh);

  // Tactical leather belt + brushed steel buckle
  const beltGeo = track(new THREE.CylinderGeometry(0.168 * v.torsoScale, 0.172 * v.torsoScale, 0.055, 20));
  const beltMesh = addShadow(new THREE.Mesh(beltGeo, leatherMaterial));
  beltMesh.scale.set(1.12, 1, 0.84);
  beltMesh.position.y = 0.1;
  hips.add(beltMesh);

  const buckleGeo = track(new THREE.BoxGeometry(0.068, 0.06, 0.03));
  const buckleMesh = addShadow(new THREE.Mesh(buckleGeo, metalMaterial));
  buckleMesh.position.set(0, 0.1, 0.142 * v.torsoScale);
  hips.add(buckleMesh);

  // --- SPINE / ABDOMEN ---
  const spine = new THREE.Group();
  spine.position.y = 0.12;
  hips.add(spine);

  const abdomenGeo = track(
    makeLatheProfile([
      [0.145 * v.torsoScale, 0.0],
      [0.152 * v.torsoScale, 0.1],
      [0.168 * v.torsoScale, 0.21],
    ]),
  );
  const abdomenMesh = addShadow(new THREE.Mesh(abdomenGeo, topMaterial));
  abdomenMesh.scale.set(1.1, 1, 0.78);
  spine.add(abdomenMesh);

  // --- CHEST / RIBCAGE / TACTICAL VEST ---
  const chest = new THREE.Group();
  chest.position.y = 0.2;
  spine.add(chest);

  const chestGeo = track(
    makeLatheProfile([
      [0.168 * v.torsoScale, 0.0],
      [0.195 * v.shoulderScale, 0.11],
      [0.215 * v.shoulderScale, 0.22],
      [0.175 * v.shoulderScale, 0.3],
      [0.08 * v.torsoScale, 0.33],
    ]),
  );
  const chestMesh = addShadow(new THREE.Mesh(chestGeo, topMaterial));
  chestMesh.scale.set(1.18, 1, 0.78);
  chest.add(chestMesh);

  // Sculpted pectoral / tactical vest armor & leather straps
  const plateGeo = track(new THREE.BoxGeometry(0.28 * v.torsoScale, 0.24, 0.045));
  const plateMesh = addShadow(new THREE.Mesh(plateGeo, v.build === 'athletic' ? topMaterial : leatherMaterial));
  plateMesh.position.set(0, 0.15, 0.135 * v.torsoScale);
  chest.add(plateMesh);

  // Shoulder straps & collar detail
  const strapGeo = track(new THREE.BoxGeometry(0.052, 0.16, 0.24));
  for (const side of [-1, 1]) {
    const strap = addShadow(new THREE.Mesh(strapGeo, leatherMaterial));
    strap.position.set(side * 0.115 * v.shoulderScale, 0.24, 0.01);
    strap.rotation.z = side * -0.15;
    chest.add(strap);
  }

  // Exposed muscular collarbone / upper traps skin
  const trapGeo = track(
    makeLatheProfile([
      [0.125 * v.torsoScale, 0.0],
      [0.092 * v.torsoScale, 0.05],
      [0.068, 0.09],
    ]),
  );
  const trapMesh = addShadow(new THREE.Mesh(trapGeo, skinMaterial));
  trapMesh.scale.set(1.25, 1, 0.9);
  trapMesh.position.y = 0.28;
  chest.add(trapMesh);

  // --- NECK & ANATOMICAL HEAD ---
  const neck = new THREE.Group();
  neck.position.y = 0.34;
  chest.add(neck);

  const neckGeo = track(
    makeLatheProfile([
      [0.066, 0.0],
      [0.058, 0.05],
      [0.062, 0.1],
    ]),
  );
  const neckMesh = addShadow(new THREE.Mesh(neckGeo, skinMaterial));
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.1;
  neck.add(head);

  // Cranium + tapered realistic jawline
  const headGeo = track(
    makeLatheProfile([
      [0.032, 0.0],
      [0.072, 0.035],
      [0.095, 0.095],
      [0.104, 0.16],
      [0.094, 0.22],
      [0.052, 0.255],
      [0.005, 0.265],
    ], 24),
  );
  const headMesh = addShadow(new THREE.Mesh(headGeo, skinMaterial));
  headMesh.scale.set(0.92, 1.02, 1.06);
  head.add(headMesh);

  // Brow ridge & nose bridge
  const browGeo = track(new THREE.BoxGeometry(0.115, 0.022, 0.034));
  const browMesh = addShadow(new THREE.Mesh(browGeo, skinMaterial));
  browMesh.position.set(0, 0.155, 0.094);
  head.add(browMesh);

  const noseGeo = track(new THREE.ConeGeometry(0.017, 0.052, 8));
  const noseMesh = addShadow(new THREE.Mesh(noseGeo, skinMaterial));
  noseMesh.position.set(0, 0.118, 0.108);
  noseMesh.rotation.x = 0.35;
  head.add(noseMesh);

  // Ears
  const earGeo = track(new THREE.SphereGeometry(0.022, 10, 10));
  for (const side of [-1, 1]) {
    const ear = addShadow(new THREE.Mesh(earGeo, skinMaterial));
    ear.scale.set(0.45, 1.25, 0.8);
    ear.position.set(side * 0.094, 0.125, 0.0);
    head.add(ear);
  }

  // Realistic Eyes (sclera + iris + eyelids for natural blinking)
  const eyeGeo = track(new THREE.SphereGeometry(0.014, 12, 12));
  const irisGeo = track(new THREE.CircleGeometry(0.0075, 12));
  const lidGeo = track(new THREE.SphereGeometry(0.0155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const eyelids: THREE.Mesh[] = [];

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.034, 0.136, 0.09);
    const sclera = new THREE.Mesh(eyeGeo, eyeScleraMat);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.z = 0.0138;
    eyeGroup.add(iris);

    const lid = new THREE.Mesh(lidGeo, skinMaterial);
    lid.rotation.x = -0.55; // Open eyelid rest angle
    eyeGroup.add(lid);
    eyelids.push(lid);

    head.add(eyeGroup);
  }

  // Eyebrows
  const eyebrowGeo = track(new THREE.BoxGeometry(0.036, 0.008, 0.012));
  for (const side of [-1, 1]) {
    const eb = new THREE.Mesh(eyebrowGeo, hairMaterial);
    eb.position.set(side * 0.034, 0.158, 0.104);
    eb.rotation.z = side * -0.1;
    head.add(eb);
  }

  // Hair Crown & Back Taper (wraps the entire upper cranium & temples cleanly with zero bald clip)
  const hairCapGeo = track(
    new THREE.SphereGeometry(0.114, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
  );
  const hairCap = addShadow(new THREE.Mesh(hairCapGeo, hairMaterial));
  hairCap.scale.set(0.96, 1.04, 1.09);
  hairCap.position.set(0, 0.165, -0.012);
  hairCap.rotation.x = -0.24; // Tilts hairline slightly back above brow and covers back of skull
  head.add(hairCap);

  // Back of head hair nape volume
  const hairBackGeo = track(new THREE.SphereGeometry(0.106, 18, 12));
  const hairBack = addShadow(new THREE.Mesh(hairBackGeo, hairMaterial));
  hairBack.scale.set(0.92, 0.95, 0.85);
  hairBack.position.set(0, 0.142, -0.032);
  head.add(hairBack);

  if (id === 'elena') {
    // Pulled-back wet combat hair bun/ponytail
    const tailGeo = track(
      makeLatheProfile([
        [0.038, 0.0],
        [0.048, -0.05],
        [0.034, -0.14],
        [0.014, -0.23],
      ]),
    );
    const tail = addShadow(new THREE.Mesh(tailGeo, hairMaterial));
    tail.position.set(0, 0.148, -0.108);
    tail.rotation.x = 0.35;
    head.add(tail);
  }

  // Beard / Jaw Hair Volume for Marcus & Viktor
  if (v.beardStyle !== 'none') {
    const beardGeo = track(
      makeLatheProfile([
        [0.036, 0.0],
        [0.075, 0.03],
        [0.095, 0.082],
        [0.074, 0.104],
      ], 16),
    );
    const beard = addShadow(new THREE.Mesh(beardGeo, hairMaterial));
    beard.scale.set(0.95, 0.96, 1.09);
    beard.position.set(0, -0.002, 0.012);
    head.add(beard);
  }

  // --- ARTICULATED ARMS BUILDER ---
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235 * v.shoulderScale, 0.25, 0);
    chest.add(shoulder);

    // Deltoid shoulder cap
    const deltoidGeo = track(new THREE.SphereGeometry(0.076 * v.shoulderScale, 16, 12));
    const deltoid = addShadow(
      new THREE.Mesh(deltoidGeo, id === 'viktor' ? topMaterial : skinMaterial),
    );
    deltoid.scale.set(1.06, 1.18, 1.02);
    shoulder.add(deltoid);

    // Sculpted Bicep / Tricep taper
    const upperArmGeo = track(
      makeLatheProfile([
        [0.06 * v.torsoScale, 0.0],
        [0.068 * v.torsoScale, -0.11],
        [0.06 * v.torsoScale, -0.22],
        [0.048 * v.torsoScale, -0.3],
      ]),
    );
    const upperArm = addShadow(
      new THREE.Mesh(upperArmGeo, id === 'viktor' ? topMaterial : skinMaterial),
    );
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);

    // Elbow joint
    const elbowJointGeo = track(new THREE.SphereGeometry(0.047 * v.torsoScale, 12, 10));
    const elbowJoint = addShadow(
      new THREE.Mesh(elbowJointGeo, id === 'viktor' ? topMaterial : skinMaterial),
    );
    elbow.add(elbowJoint);

    // Muscular Forearm taper
    const forearmGeo = track(
      makeLatheProfile([
        [0.046 * v.torsoScale, 0.0],
        [0.05 * v.torsoScale, -0.08],
        [0.038 * v.torsoScale, -0.2],
        [0.031 * v.torsoScale, -0.27],
      ]),
    );
    const forearm = addShadow(new THREE.Mesh(forearmGeo, skinMaterial));
    elbow.add(forearm);

    // Taped Wrist & Knuckle Wraps + Sculpted Fist
    const wristWrapGeo = track(new THREE.CylinderGeometry(0.036, 0.039, 0.095, 14));
    const wristWrap = addShadow(new THREE.Mesh(wristWrapGeo, wrapMaterial));
    wristWrap.position.y = -0.245;
    elbow.add(wristWrap);

    const fistGroup = new THREE.Group();
    fistGroup.position.y = -0.315;
    elbow.add(fistGroup);

    const palmGeo = track(new THREE.BoxGeometry(0.062, 0.072, 0.078));
    const palm = addShadow(new THREE.Mesh(palmGeo, wrapMaterial));
    fistGroup.add(palm);

    const knucklesGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.064, 10));
    const knuckles = addShadow(new THREE.Mesh(knucklesGeo, skinMaterial));
    knuckles.rotation.z = Math.PI / 2;
    knuckles.position.set(0, -0.022, 0.028);
    fistGroup.add(knuckles);

    const thumbGeo = track(new THREE.CapsuleGeometry(0.015, 0.035, 6, 8));
    const thumb = addShadow(new THREE.Mesh(thumbGeo, wrapMaterial));
    thumb.position.set(-side * 0.034, -0.008, 0.025);
    thumb.rotation.z = side * 0.5;
    fistGroup.add(thumb);

    return { shoulder, elbow };
  };

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // --- ARTICULATED LEGS BUILDER ---
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115 * v.torsoScale, -0.04, 0);
    hips.add(hip);

    // Sculpted Quadricep / Hamstring
    const thighGeo = track(
      makeLatheProfile([
        [0.092 * v.torsoScale, 0.0],
        [0.098 * v.torsoScale, -0.14],
        [0.08 * v.torsoScale, -0.32],
        [0.064 * v.torsoScale, -0.44],
      ]),
    );
    const thigh = addShadow(new THREE.Mesh(thighGeo, pantsMaterial));
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    // Tactical Knee Pad
    const kneePadGeo = track(new THREE.BoxGeometry(0.098, 0.11, 0.055));
    const kneePad = addShadow(new THREE.Mesh(kneePadGeo, leatherMaterial));
    kneePad.position.set(0, 0, 0.052);
    knee.add(kneePad);

    // Sculpted Calf / Shin
    const shinGeo = track(
      makeLatheProfile([
        [0.062 * v.torsoScale, 0.0],
        [0.072 * v.torsoScale, -0.12],
        [0.054 * v.torsoScale, -0.28],
        [0.046 * v.torsoScale, -0.4],
      ]),
    );
    const shin = addShadow(new THREE.Mesh(shinGeo, pantsMaterial));
    knee.add(shin);

    // Detailed Multi-Part Tactical Combat Boot (flush with y = 0 at rest)
    const ankle = new THREE.Group();
    ankle.position.y = -0.4;
    knee.add(ankle);

    const bootCollarGeo = track(new THREE.CylinderGeometry(0.052, 0.058, 0.095, 14));
    const bootCollar = addShadow(new THREE.Mesh(bootCollarGeo, leatherMaterial));
    bootCollar.position.y = -0.015;
    ankle.add(bootCollar);

    const bootVampGeo = track(new THREE.BoxGeometry(0.095, 0.068, 0.215));
    const bootVamp = addShadow(new THREE.Mesh(bootVampGeo, leatherMaterial));
    bootVamp.position.set(0, -0.068, 0.052);
    ankle.add(bootVamp);

    const bootSoleGeo = track(new THREE.BoxGeometry(0.102, 0.026, 0.228));
    const bootSole = addShadow(new THREE.Mesh(bootSoleGeo, rubberSoleMat));
    bootSole.position.set(0, -0.108, 0.052);
    ankle.add(bootSole);

    return { hip, knee, ankle };
  };

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  return {
    id,
    root,
    hips,
    spine,
    chest,
    neck,
    head,
    eyelidL: eyelids[0],
    eyelidR: eyelids[1],
    shoulderL: armL.shoulder,
    elbowL: armL.elbow,
    shoulderR: armR.shoulder,
    elbowR: armR.elbow,
    hipL: legL.hip,
    kneeL: legL.knee,
    ankleL: legL.ankle,
    hipR: legR.hip,
    kneeR: legR.knee,
    ankleR: legR.ankle,
    shadowMesh,
    skinMaterial,
    topMaterial,
    blinkTimer: 1.5 + Math.random() * 2.5,
    blinkDuration: 0,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Updates full-body biomechanical skeletal posture, breathing, blinking,
 * walk cycle gait sync, attack curves, hit reactions, and KO collapses.
 */
export function updateFighterRigPose(
  rig: FighterRig,
  state: FighterState,
  opponentX: number,
  elapsedTime: number,
  dt: number,
) {
  const damp = (curr: number, target: number, lambda: number) =>
    THREE.MathUtils.damp(curr, target, lambda, dt);

  // Position & Facing orientation (+X = Math.PI/2, -X = -Math.PI/2)
  rig.root.position.set(state.x, state.y, state.z);
  const targetYaw = state.facing === 1 ? Math.PI * 0.48 : -Math.PI * 0.48;
  rig.root.rotation.y = damp(rig.root.rotation.y, targetYaw, 16);

  // Keep contact shadow anchored to ground y = 0.015 even during jump
  rig.shadowMesh.position.y = 0.015 - state.y / rig.root.scale.y;
  const shadowScale = Math.max(0.55, 1 - state.y * 0.16);
  rig.shadowMesh.scale.set(shadowScale, shadowScale, 1);

  // Hit flash & heavy windup rim telegraph emissive tint
  if (state.hitFlashTimer > 0) {
    rig.skinMaterial.emissive.setHex(0x883322);
    rig.skinMaterial.emissiveIntensity = 0.85;
    rig.topMaterial.emissive.setHex(0x552218);
    rig.topMaterial.emissiveIntensity = 0.6;
  } else if (state.parryFlashTimer > 0) {
    rig.skinMaterial.emissive.setHex(0xaa8833);
    rig.skinMaterial.emissiveIntensity = 0.65;
    rig.topMaterial.emissive.setHex(0x997722);
    rig.topMaterial.emissiveIntensity = 0.55;
  } else if (state.telegraphActive) {
    rig.skinMaterial.emissive.setHex(0x5a3210);
    rig.skinMaterial.emissiveIntensity = 0.42;
    rig.topMaterial.emissive.setHex(0x3a2008);
    rig.topMaterial.emissiveIntensity = 0.35;
  } else {
    rig.skinMaterial.emissiveIntensity = damp(rig.skinMaterial.emissiveIntensity, 0, 14);
    rig.topMaterial.emissiveIntensity = damp(rig.topMaterial.emissiveIntensity, 0, 14);
  }

  // Natural blinking every 3–5 seconds
  rig.blinkTimer -= dt;
  if (rig.blinkTimer <= 0) {
    rig.blinkDuration = 0.13;
    rig.blinkTimer = 2.6 + Math.random() * 2.8;
  }
  if (rig.blinkDuration > 0) {
    rig.blinkDuration = Math.max(0, rig.blinkDuration - dt);
  }
  const lidAngle = rig.blinkDuration > 0 ? 0.38 : -0.55;
  rig.eyelidL.rotation.x = damp(rig.eyelidL.rotation.x, lidAngle, 35);
  rig.eyelidR.rotation.x = damp(rig.eyelidR.rotation.x, lidAngle, 35);

  // Target pose angles (orthodoxy boxing/MMA fighting stance as default baseline)
  const breath = Math.sin(elapsedTime * 2.8 + (state.slot === 'p1' ? 0 : 1.7));
  let hipY = 0.94 + breath * 0.012;
  let hipRotX = 0.04;
  let hipRotY = -0.22; // Slight bladed stance
  let hipRotZ = 0;

  let spineRotX = 0.08 + breath * 0.015;
  let spineRotY = 0.18;
  let chestRotX = 0.04;
  let chestRotY = 0.06;

  // Head tracks opponent gently
  let headRotX = -0.06;
  let headRotY = THREE.MathUtils.clamp((opponentX - state.x) * state.facing * 0.04, -0.22, 0.22);

  // Guarded fists near cheekbones
  let shLX = -1.18 + breath * 0.04;
  let shLY = 0.26;
  let shLZ = 0.22;
  let elLX = -1.55;

  let shRX = -1.05 - breath * 0.04;
  let shRY = -0.28;
  let shRZ = -0.25;
  let elRX = -1.72;

  // Athletic staggered leg stance
  let hipLX = -0.26;
  let kneeLX = 0.44;
  let ankLX = -0.18;

  let hipRX = 0.22;
  let kneeRX = 0.32;
  let ankRX = -0.45;

  let blendSpeed = 16;

  // --- MOVEMENT & COMBAT POSE OVERRIDES ---
  if (state.action === 'walk_fwd' || state.action === 'walk_back') {
    const stride = state.distanceWalked * 4.8;
    const s = Math.sin(stride);
    const c = Math.cos(stride);
    const dir = state.action === 'walk_fwd' ? 1 : -1;

    hipY = 0.92 + Math.abs(s) * 0.032;
    spineRotX = 0.14 * dir;
    hipRotY = -0.18 + s * 0.12;
    chestRotY = -s * 0.14;

    hipLX = -0.15 + s * 0.48;
    kneeLX = 0.34 + Math.max(0, -c) * 0.55;
    ankLX = -hipLX - kneeLX * 0.7;

    hipRX = -0.15 - s * 0.48;
    kneeRX = 0.34 + Math.max(0, c) * 0.55;
    ankRX = -hipRX - kneeRX * 0.7;

    shLX = -1.12 - s * 0.18;
    shRX = -1.08 + s * 0.18;
  } else if (state.action === 'jump') {
    hipY = 0.96;
    spineRotX = 0.2;
    hipLX = -0.82;
    kneeLX = 1.25;
    hipRX = -0.35;
    kneeRX = 0.85;
    shLX = -1.4;
    shRX = -1.35;
  } else if (state.action === 'block') {
    hipY = 0.86;
    spineRotX = 0.24;
    hipRotY = -0.1;
    // Tight high shell guard protecting jaw & temple
    shLX = -1.72;
    shLY = 0.58;
    shLZ = 0.06;
    elLX = -1.95;
    shRX = -1.68;
    shRY = -0.58;
    shRZ = -0.06;
    elRX = -1.95;
    hipLX = -0.42;
    kneeLX = 0.78;
    hipRX = 0.18;
    kneeRX = 0.55;
    blendSpeed = 24;
  } else if (state.action === 'dodge') {
    hipY = 0.66;
    spineRotX = 0.62;
    hipRotY = -0.45;
    hipLX = -0.9;
    kneeLX = 1.45;
    hipRX = 0.35;
    kneeRX = 0.95;
    shLX = -0.95;
    shRX = -0.95;
    blendSpeed = 26;
  } else if (state.action === 'hitstun' || state.action === 'parried') {
    const recoil = Math.sin(Math.min(1, state.actionTime * 6) * Math.PI * 0.7);
    hipY = 0.88;
    spineRotX = -0.38 * recoil;
    headRotX = -0.48 * recoil;
    chestRotY = state.action === 'parried' ? -0.6 : -0.35;
    shLX = -0.55;
    shLZ = 0.72;
    elLX = -0.65;
    shRX = -0.45;
    shRZ = -0.78;
    elRX = -0.6;
    hipLX = -0.25;
    kneeLX = 0.45;
    blendSpeed = 24;
  } else if (state.action === 'knockdown') {
    hipY = 0.42;
    hipRotX = -1.15;
    spineRotX = -0.25;
    headRotX = 0.25;
    shLX = -0.3;
    shLZ = 0.95;
    elLX = -0.4;
    shRX = -0.3;
    shRZ = -0.95;
    elRX = -0.4;
    hipLX = -0.45;
    kneeLX = 0.5;
    hipRX = -0.2;
    kneeRX = 0.3;
    blendSpeed = 14;
  } else if (state.action === 'ko') {
    // Full grounded collapse onto wet concrete
    hipY = 0.16;
    hipRotX = -1.52;
    hipRotY = 0.25;
    spineRotX = -0.06;
    headRotX = -0.1;
    shLX = -0.2;
    shLZ = 1.15;
    elLX = -0.35;
    shRX = -0.45;
    shRZ = -1.05;
    elRX = -0.4;
    hipLX = -0.15;
    kneeLX = 0.28;
    hipRX = 0.12;
    kneeRX = 0.18;
    blendSpeed = 10;
  } else if (state.action === 'victory') {
    hipY = 0.96;
    spineRotX = -0.08;
    hipRotY = 0.0;
    shLX = -1.1;
    elLX = -1.4;
    shRX = -2.75; // Raised right fist
    shRZ = -0.25;
    elRX = -0.35;
    hipLX = -0.15;
    kneeLX = 0.22;
    hipRX = 0.15;
    kneeRX = 0.22;
    blendSpeed = 10;
  } else if (state.action === 'attack' && state.moveId) {
    const spec = MOVES[state.moveId];
    const t = state.actionTime;
    const isWindup = t < spec.windup;
    const isActive = t >= spec.windup && t <= spec.windup + spec.active;
    const phaseProg = isWindup
      ? t / Math.max(0.01, spec.windup)
      : isActive
        ? (t - spec.windup) / Math.max(0.01, spec.active)
        : (t - spec.windup - spec.active) / Math.max(0.01, spec.recovery);
    blendSpeed = 28;

    if (state.moveId === 'jab1') {
      const ext = isWindup ? -0.3 * phaseProg : isActive ? 1.0 : 1 - phaseProg;
      spineRotY = 0.48 * ext;
      chestRotY = 0.35 * ext;
      shLX = -1.18 - 0.38 * ext;
      shLY = 0.15 * ext;
      elLX = -1.55 + 1.42 * ext; // Full extension jab
      shRX = -1.3;
      elRX = -1.9;
    } else if (state.moveId === 'jab2') {
      const ext = isWindup ? -0.4 * phaseProg : isActive ? 1.0 : 1 - phaseProg;
      spineRotY = -0.62 * ext;
      chestRotY = -0.45 * ext;
      spineRotX = 0.2 * ext;
      shRX = -1.05 - 0.55 * ext;
      shRY = -0.1 * ext;
      elRX = -1.72 + 1.58 * ext; // Rear power cross
      shLX = -1.35;
      elLX = -1.85;
    } else if (state.moveId === 'hook') {
      const ext = isWindup ? -0.55 * phaseProg : isActive ? 1.0 : 1 - phaseProg;
      hipY = 0.88;
      spineRotY = 0.88 * ext;
      chestRotY = 0.55 * ext;
      shLX = -1.45;
      shLY = -0.35 + 1.25 * ext;
      shLZ = 0.85 * Math.abs(ext);
      elLX = -1.25;
      hipLX = -0.38;
      kneeLX = 0.62;
    } else if (state.moveId === 'heavy') {
      if (isWindup) {
        // Clear biomechanical windup telegraph
        hipY = 0.84;
        spineRotX = -0.18 * phaseProg;
        spineRotY = -0.78 * phaseProg;
        shRX = -2.25 * phaseProg - 0.4;
        shRZ = -0.65 * phaseProg;
        elRX = -1.25;
      } else {
        const ext = isActive ? 1.0 : 1 - phaseProg;
        hipY = 0.84;
        spineRotX = 0.42 * ext;
        spineRotY = 0.92 * ext;
        shRX = -1.52 * ext - 0.6;
        shRY = 0.45 * ext;
        elRX = -0.22;
        hipLX = -0.45;
        kneeLX = 0.72;
      }
    } else if (state.moveId === 'kick') {
      if (isWindup) {
        hipY = 0.92;
        hipRotY = -0.55 * phaseProg;
        hipRX = -0.85 * phaseProg;
        kneeRX = 1.65 * phaseProg;
      } else {
        const ext = isActive ? 1.0 : 1 - phaseProg;
        hipY = 0.95;
        hipRotZ = 0.35 * ext;
        hipRotY = -0.95 * ext;
        spineRotX = -0.24 * ext;
        hipRX = -1.68 * ext; // High roundhouse kick extension
        kneeRX = 0.14 + (1 - ext) * 0.8;
        ankRX = 0.45 * ext;
        hipLX = -0.12;
        kneeLX = 0.18;
        shLX = -0.85;
        shRX = -0.75;
      }
    } else if (state.moveId === 'grapple') {
      const ext = isWindup ? -0.25 * phaseProg : isActive ? 1.0 : 1 - phaseProg;
      hipY = 0.82;
      spineRotX = 0.45 * ext;
      shLX = -1.48 * ext - 0.3;
      shLY = 0.35;
      elLX = -0.55;
      shRX = -1.48 * ext - 0.3;
      shRY = -0.35;
      elRX = -0.55;
    } else if (state.moveId === 'finisher') {
      if (isWindup) {
        hipY = 0.78;
        spineRotX = 0.32;
        spineRotY = -0.95 * phaseProg;
        shRX = -2.5;
        shRZ = -0.6;
        elRX = -1.4;
      } else {
        const ext = isActive ? 1.0 : 1 - phaseProg;
        hipY = 0.88;
        spineRotX = 0.48 * ext;
        spineRotY = 1.15 * ext;
        shRX = -1.65;
        shRY = 0.55 * ext;
        elRX = -0.15;
        shLX = -1.55;
        elLX = -0.25;
        hipRX = -0.95 * ext;
        kneeRX = 1.1 * ext;
      }
    }
  }

  // Apply exponentially damped rotations to every joint
  rig.hips.position.y = damp(rig.hips.position.y, hipY, blendSpeed);
  rig.hips.rotation.x = damp(rig.hips.rotation.x, hipRotX, blendSpeed);
  rig.hips.rotation.y = damp(rig.hips.rotation.y, hipRotY, blendSpeed);
  rig.hips.rotation.z = damp(rig.hips.rotation.z, hipRotZ, blendSpeed);

  rig.spine.rotation.x = damp(rig.spine.rotation.x, spineRotX, blendSpeed);
  rig.spine.rotation.y = damp(rig.spine.rotation.y, spineRotY, blendSpeed);
  rig.chest.rotation.x = damp(rig.chest.rotation.x, chestRotX, blendSpeed);
  rig.chest.rotation.y = damp(rig.chest.rotation.y, chestRotY, blendSpeed);

  rig.head.rotation.x = damp(rig.head.rotation.x, headRotX, blendSpeed);
  rig.head.rotation.y = damp(rig.head.rotation.y, headRotY, blendSpeed);

  rig.shoulderL.rotation.x = damp(rig.shoulderL.rotation.x, shLX, blendSpeed);
  rig.shoulderL.rotation.y = damp(rig.shoulderL.rotation.y, shLY, blendSpeed);
  rig.shoulderL.rotation.z = damp(rig.shoulderL.rotation.z, shLZ, blendSpeed);
  rig.elbowL.rotation.x = damp(rig.elbowL.rotation.x, elLX, blendSpeed);

  rig.shoulderR.rotation.x = damp(rig.shoulderR.rotation.x, shRX, blendSpeed);
  rig.shoulderR.rotation.y = damp(rig.shoulderR.rotation.y, shRY, blendSpeed);
  rig.shoulderR.rotation.z = damp(rig.shoulderR.rotation.z, shRZ, blendSpeed);
  rig.elbowR.rotation.x = damp(rig.elbowR.rotation.x, elRX, blendSpeed);

  rig.hipL.rotation.x = damp(rig.hipL.rotation.x, hipLX, blendSpeed);
  rig.kneeL.rotation.x = damp(rig.kneeL.rotation.x, kneeLX, blendSpeed);
  rig.ankleL.rotation.x = damp(rig.ankleL.rotation.x, ankLX, blendSpeed);

  rig.hipR.rotation.x = damp(rig.hipR.rotation.x, hipRX, blendSpeed);
  rig.kneeR.rotation.x = damp(rig.kneeR.rotation.x, kneeRX, blendSpeed);
  rig.ankleR.rotation.x = damp(rig.ankleR.rotation.x, ankRX, blendSpeed);
}
