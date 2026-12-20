import * as THREE from 'three';
import { VEHICLE_SKINS, VehicleId, VehicleSkinId } from '@/lib/world/types';

export interface VehicleVisualState {
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  suspensionCompression: number;
  tireSquash: number;
  crashTimer: number;
  damagePct: number;
  drifting: boolean;
  boosting: boolean;
  braking?: boolean;
  headlightsOn?: boolean;
  doorOpenProgress?: number;
}

export interface VehicleRig3D {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  driverDoorPivot: THREE.Group | null;
  frontWheelPivots: THREE.Group[];
  wheelMeshes: THREE.Group[];
  headlightMeshes: THREE.Mesh[];
  taillightMeshes: THREE.Mesh[];
  specId: VehicleId;
  skinId: VehicleSkinId;
  updateVisuals: (state: VehicleVisualState) => void;
  dispose: () => void;
}

/**
 * Generates a realistic radial off-road / sport tire tread bump & diffuse texture
 * so tires look rubberized and treaded rather than smooth plastic cylinders.
 */
function createTireTreadTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;

  const diff = document.createElement('canvas');
  diff.width = 256;
  diff.height = 256;
  const ctx = diff.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = 256;
  bump.height = 256;
  const bCtx = bump.getContext('2d');
  if (!ctx || !bCtx) return null;

  ctx.fillStyle = '#14161a';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, 256, 256);

  // Diagonal aggressive lug blocks
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#1d2025';
    ctx.fillRect(10, y + 2, 72, 10);
    ctx.fillRect(92, y + 6, 72, 10);
    ctx.fillRect(174, y + 2, 72, 10);

    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(10, y + 2, 72, 10);
    bCtx.fillRect(92, y + 6, 72, 10);
    bCtx.fillRect(174, y + 2, 72, 10);
  }

  const map = new THREE.CanvasTexture(diff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 5);

  return { map, bumpMap };
}

/**
 * Extrudes a 2D automotive side profile (X = along -Z forward, Y = up) with smooth beveled edges
 * and centers it cleanly along the vehicle X width axis.
 */
function createExtrudedVehicleProfile(
  points: Array<[number, number]>,
  width: number,
  bevelThickness = 0.08,
  bevelSize = 0.055,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevelThickness * 2,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 4,
  });

  // Shift extruded Z depth so it is centered at 0, then rotate +PI/2 around Y so profile +X faces -Z (vehicle forward)
  geo.translate(0, 0, -(width - bevelThickness * 2) / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted curved wheel-arch fender flare using ExtrudeGeometry.
 */
function createFenderArchGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = (i / steps) * Math.PI;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ultra-realistic sculpted 3D vehicle (Raptor Armored 4x4 Tactical SUV or
 * Interceptor GT-R Pursuit Coupe) with beveled automotive ExtrudeGeometry bodywork,
 * multi-slat grille, tubular steel bullbar, recessed LED headlamps, Brembo brake calipers,
 * treaded off-road/sport tires, and clearcoat metallic lacquer.
 */
export function buildVehicle3D(specId: VehicleId, skinId: VehicleSkinId): VehicleRig3D {
  const skin = VEHICLE_SKINS[skinId];
  const root = new THREE.Group();
  root.name = `vehicle_${specId}`;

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

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: skin.bodyHex,
      metalness: skin.clearcoat > 0.7 ? 0.86 : 0.60,
      roughness: skin.clearcoat > 0.7 ? 0.13 : 0.32,
      clearcoat: Math.max(0.92, skin.clearcoat),
      clearcoatRoughness: skin.clearcoat > 0.7 ? 0.04 : 0.18,
      reflectivity: 1.0,
      envMapIntensity: 1.65,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skin.trimHex,
      metalness: 0.74,
      roughness: 0.28,
      envMapIntensity: 1.35,
    }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0e1218',
      metalness: 0.90,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e0e8f4',
      metalness: 0.98,
      roughness: 0.08,
      envMapIntensity: 1.65,
    }),
  );
  const caliperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#e0241b',
      metalness: 0.58,
      roughness: 0.18,
      clearcoat: 0.95,
      clearcoatRoughness: 0.09,
    }),
  );
  const rotorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#949eab',
      metalness: 0.95,
      roughness: 0.22,
      envMapIntensity: 1.45,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#050d18',
      metalness: 0.42,
      roughness: 0.025,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      reflectivity: 1.0,
      envMapIntensity: 2.05,
    }),
  );

  const treadBundle = createTireTreadTextures();
  if (treadBundle) textures.push(treadBundle.map, treadBundle.bumpMap);
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: treadBundle?.map,
      bumpMap: treadBundle?.bumpMap,
      bumpScale: 0.018,
      color: treadBundle ? '#ffffff' : '#131519',
      metalness: 0.06,
      roughness: 0.86,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e8f4ff',
      emissiveIntensity: 3.1,
      roughness: 0.05,
    }),
  );
  const drlAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffbe4d',
      emissive: '#ff9d1c',
      emissiveIntensity: 2.35,
      roughness: 0.10,
    }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ff2222',
      emissive: '#e61010',
      emissiveIntensity: 2.6,
      roughness: 0.08,
    }),
  );

  // Soft ground contact shadow under vehicle chassis
  if (typeof document !== 'undefined') {
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
      grad.addColorStop(0, 'rgba(0,0,0,0.78)');
      grad.addColorStop(0.68, 'rgba(0,0,0,0.38)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    textures.push(shadowTex);
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const shadowMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(specId === 'phantom_bike' ? 1.5 : 3.3, specId === 'phantom_bike' ? 3.2 : 6.0)),
      shadowMat,
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.025;
    root.add(shadowMesh);
  }

  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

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
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const headlightMeshes: THREE.Mesh[] = [];
  const taillightMeshes: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Group[] = [];
  let driverDoorPivot: THREE.Group | null = null;

  // Damage smoke/ember glow core (intensifies as vehicle takes bullets/crashes!)
  const damageGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ff5518',
      emissive: '#ff4208',
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
      roughness: 0.4,
    }),
  );

  const isBike = specId === 'phantom_bike';
  const isSuv = specId === 'raptor';
  const isBuggy = specId === 'apex_buggy';
  const isSedan = specId === 'vanguard_sedan';
  const wheelRadius = isBike ? 0.34 : isSuv ? 0.49 : isBuggy ? 0.44 : isSedan ? 0.40 : 0.39;
  const wheelWidth = isBike ? 0.19 : isSuv ? 0.35 : isBuggy ? 0.34 : isSedan ? 0.28 : 0.29;
  const trackHalfW = isSuv ? 1.06 : isBuggy ? 1.04 : 0.98;
  const frontZ = isBike ? -0.84 : isSuv ? -1.56 : isBuggy ? -1.42 : isSedan ? -1.54 : -1.48;
  const rearZ = isBike ? 0.80 : isSuv ? 1.52 : isBuggy ? 1.38 : isSedan ? 1.50 : 1.44;

  // Vehicle faces -Z so it aligns cleanly with simulation dirX = -sin(yaw), dirZ = -cos(yaw)
  if (isBike) {
    // --- PHANTOM ZX-9 TACTICAL SUPERBIKE (Composite Multi-Part Motorcycle) ---
    const goldForkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4a13e', metalness: 0.9, roughness: 0.2 }),
    );
    const seatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#14151a', metalness: 0.08, roughness: 0.85 }),
    );

    // Sculpted aerodynamic main fairing & fuel tank (beveled ExtrudeGeometry)
    const fairingGeo = createExtrudedVehicleProfile(
      [
        [1.04, 0.72],  // sharp nose cowl
        [0.82, 1.04],  // upper windscreen brow
        [0.34, 0.98],  // sculpted fuel tank peak
        [-0.08, 0.84], // tank waist
        [-0.66, 0.84], // rider saddle deck
        [-1.08, 1.02], // aggressive upward tail cowling
        [-0.95, 0.76], // under-tail
        [-0.45, 0.46], // lower belly pan rear
        [0.52, 0.42],  // lower belly pan front
        [0.92, 0.58],  // front intake chin
      ],
      0.56,
      0.06,
      0.045,
    );
    addPart(chassisGroup, fairingGeo, paintMat, [0, 0, 0]);

    // Exposed twin-spar aluminum trellis frame & dark supercharged engine block
    addPart(chassisGroup, new THREE.BoxGeometry(0.42, 0.36, 0.68), darkMetalMat, [0, 0.56, -0.04]);
    for (const side of [-1, 1]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.05, 0.14, 0.78), trimMat, [side * 0.24, 0.68, -0.02], [0.16, 0, 0]);
      // Side aero winglets
      addPart(chassisGroup, new THREE.BoxGeometry(0.18, 0.03, 0.22), darkMetalMat, [side * 0.34, 0.72, -0.68], [0, side * 0.24, side * -0.18]);
    }

    // Smoked aerodynamic windscreen & sculpted leather rider saddle
    addPart(chassisGroup, new THREE.BoxGeometry(0.40, 0.30, 0.04), glassMat, [0, 1.06, -0.74], [0.85, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(0.36, 0.10, 0.58), seatMat, [0, 0.86, 0.34], [-0.08, 0, 0]);

    // Rear twin-sided swingarm & underslung titanium exhaust muffler
    for (const side of [-1, 1]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.09, 0.78), darkMetalMat, [side * 0.16, 0.38, 0.46], [0.06, 0, 0]);
    }
    addPart(chassisGroup, new THREE.CylinderGeometry(0.065, 0.055, 0.56, 12), chromeMat, [0.24, 0.46, 0.48], [Math.PI / 2 - 0.22, 0, 0]);
    addPart(chassisGroup, new THREE.CylinderGeometry(0.052, 0.052, 0.08, 12), darkMetalMat, [0.24, 0.53, 0.76], [Math.PI / 2 - 0.22, 0, 0]);

    // Twin razor LED headlights & glowing tail strip
    for (const hx of [-0.14, 0.14]) {
      const hl = addPart(chassisGroup, new THREE.BoxGeometry(0.14, 0.05, 0.06), headlightMat, [hx, 0.78, -1.03], [0, hx < 0 ? 0.28 : -0.28, 0]);
      headlightMeshes.push(hl);
    }
    const tl = addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.045, 0.06), taillightMat, [0, 0.96, 1.08]);
    taillightMeshes.push(tl);

    // Damage ember hood core
    addPart(chassisGroup, new THREE.SphereGeometry(0.22, 10, 8), damageGlowMat, [0, 0.62, -0.25]);

    // Steerable Front Fork Assembly + Clip-On Handlebars + Front Wheel
    const frontForkPivot = new THREE.Group();
    frontForkPivot.position.set(0, wheelRadius, frontZ);
    chassisGroup.add(frontForkPivot);
    frontWheelPivots.push(frontForkPivot);

    // Inverted gold telescopic front forks + triple clamp + handlebars
    for (const side of [-1, 1]) {
      addPart(frontForkPivot, new THREE.CylinderGeometry(0.026, 0.022, 0.78, 10), goldForkMat, [side * 0.13, 0.34, 0.16], [-0.40, 0, 0]);
      // Clip-on handlebars + rubber grips
      addPart(frontForkPivot, new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), seatMat, [side * 0.24, 0.68, 0.30], [0, side * 0.22, Math.PI / 2]);
    }
    addPart(frontForkPivot, new THREE.BoxGeometry(0.30, 0.05, 0.12), darkMetalMat, [0, 0.66, 0.28]);
    // Front fender
    addPart(frontForkPivot, new THREE.BoxGeometry(0.22, 0.04, 0.42), paintMat, [0, 0.34, -0.02], [0.22, 0, 0]);

    // Bike Tires (front & rear)
    const bikeTireGeo = trackGeo(new THREE.TorusGeometry(wheelRadius - 0.06, 0.095, 14, 28));
    bikeTireGeo.rotateY(Math.PI / 2);
    const bikeRimGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.64, wheelRadius * 0.64, 0.14, 20));
    bikeRimGeo.rotateZ(Math.PI / 2);
    const bikeRotorGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.48, wheelRadius * 0.48, 0.03, 18));
    bikeRotorGeo.rotateZ(Math.PI / 2);
    const bikeSpokeGeo = trackGeo(new THREE.BoxGeometry(0.15, wheelRadius * 1.15, 0.032));

    const buildBikeWheel = (parent: THREE.Object3D, isRear: boolean) => {
      const spin = new THREE.Group();
      parent.add(spin);
      wheelMeshes.push(spin);

      const tire = new THREE.Mesh(bikeTireGeo, tireMat);
      tire.scale.set(isRear ? 1.28 : 1.0, 1, 1);
      tire.castShadow = true;
      spin.add(tire);
      spin.add(new THREE.Mesh(bikeRimGeo, darkMetalMat));
      spin.add(new THREE.Mesh(bikeRotorGeo, rotorMat));
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(bikeSpokeGeo, chromeMat);
        sp.rotation.x = (s * Math.PI) / 3;
        spin.add(sp);
      }
      const cal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.10)), caliperMat);
      cal.position.set(0.09, -0.04, isRear ? -0.14 : 0.14);
      parent.add(cal);
    };

    buildBikeWheel(frontForkPivot, false);
    const rearWheelAnchor = new THREE.Group();
    rearWheelAnchor.position.set(0, wheelRadius, rearZ);
    chassisGroup.add(rearWheelAnchor);
    buildBikeWheel(rearWheelAnchor, true);
  } else if (isSuv) {
    // --- RAPTOR ARMORED 4x4 TACTICAL SUV (Sculpted Beveled Extrusion) ---
    // Sculpted lower armored body tub (profile +X -> vehicle -Z forward)
    const lowerBodyGeo = createExtrudedVehicleProfile(
      [
        [2.36, 0.56],  // front skid nose bottom
        [2.40, 0.92],  // lower front fascia
        [2.32, 1.24],  // upper front brow
        [0.92, 1.32],  // hood cowl base
        [-2.24, 1.32], // beltline to tailgate
        [-2.35, 1.05], // rear quarter
        [-2.30, 0.56], // rear bumper bottom
        [-1.95, 0.48], // undercarriage rear
        [1.95, 0.48],  // undercarriage front
      ],
      2.12,
      0.09,
      0.06,
    );
    addPart(chassisGroup, lowerBodyGeo, paintMat, [0, 0, 0]);

    // Sculpted tapered greenhouse cabin roof (slightly narrower than beltline for realistic tumblehome)
    const cabinGeo = createExtrudedVehicleProfile(
      [
        [0.96, 1.28],   // A-pillar base
        [0.44, 1.90],   // Windshield header
        [-1.68, 1.90],  // Roofline to D-pillar
        [-2.08, 1.28],  // Sloped rear hatch
      ],
      1.86,
      0.08,
      0.05,
    );
    addPart(chassisGroup, cabinGeo, paintMat, [0, 0, 0]);

    // Raised sculpted hood power-dome + twin cooling vents
    const hoodDomeGeo = createExtrudedVehicleProfile(
      [
        [2.22, 1.26],
        [2.05, 1.37],
        [1.08, 1.40],
        [0.96, 1.28],
      ],
      1.36,
      0.06,
      0.04,
    );
    addPart(chassisGroup, hoodDomeGeo, paintMat, [0, 0, 0]);
    for (const vx of [-0.46, 0.46]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.28, 0.045, 0.42), darkMetalMat, [vx, 1.39, -1.52], [0.05, 0, 0]);
    }

    // Ballistic tinted windshield, panoramic side windows, and rear hatch glass (aligned flush with A/D pillars)
    addPart(chassisGroup, new THREE.BoxGeometry(1.66, 0.64, 0.06), glassMat, [0, 1.60, -0.71], [0.69, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.90, 0.44, 2.02), glassMat, [0, 1.59, 0.50]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.60, 0.54, 0.06), glassMat, [0, 1.59, 1.88], [-0.56, 0, 0]);
    // Matte B-pillar and C-pillar window dividers
    addPart(chassisGroup, new THREE.BoxGeometry(1.92, 0.48, 0.14), darkMetalMat, [0, 1.59, 0.12]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.92, 0.48, 0.16), darkMetalMat, [0, 1.59, 1.04]);

    // Armored lower rocker skid chassis & aluminum front skid plate
    addPart(chassisGroup, new THREE.BoxGeometry(1.92, 0.24, 4.45), darkMetalMat, [0, 0.44, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.26, 0.36, 0.12), trimMat, [0, 0.48, -2.32], [0.52, 0, 0]);

    // Recessed multi-slat tactical radiator grille + surround bezel
    addPart(chassisGroup, new THREE.BoxGeometry(1.36, 0.46, 0.12), darkMetalMat, [0, 1.00, -2.37]);
    for (let s = 0; s < 4; s++) {
      addPart(chassisGroup, new THREE.BoxGeometry(1.28, 0.042, 0.15), trimMat, [0, 0.85 + s * 0.10, -2.39]);
    }
    // 3 Signature Raptor amber grille marker LEDs
    for (const gx of [-0.22, 0, 0.22]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.10, 0.032, 0.04), drlAmberMat, [gx, 1.19, -2.44]);
    }

    // Sculpted tubular steel bullbar (TubeGeometry) + armored bumper + crimson tow hooks
    const bullCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.72, 0.68, -2.44),
      new THREE.Vector3(-0.62, 1.18, -2.52),
      new THREE.Vector3(0.0, 1.24, -2.55),
      new THREE.Vector3(0.62, 1.18, -2.52),
      new THREE.Vector3(0.72, 0.68, -2.44),
    ]);
    addPart(chassisGroup, new THREE.TubeGeometry(bullCurve, 24, 0.044, 10, false), trimMat, [0, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(2.14, 0.22, 0.24), darkMetalMat, [0, 0.64, -2.42]);
    for (const tx of [-0.52, 0.52]) {
      addPart(chassisGroup, new THREE.TorusGeometry(0.055, 0.018, 8, 14), caliperMat, [tx, 0.56, -2.52], [Math.PI / 2, 0, 0]);
    }

    // Flared sculpted wheel-arch fender flares, steel running boards, and mirrors
    const archGeo = createFenderArchGeometry(0.64, 0.52, 0.22);
    for (const side of [-1, 1]) {
      addPart(chassisGroup, archGeo.clone(), darkMetalMat, [side * 1.07, 0.52, frontZ]);
      addPart(chassisGroup, archGeo.clone(), darkMetalMat, [side * 1.07, 0.52, rearZ]);
      // Side armored running step bars
      addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.075, 1.88), darkMetalMat, [side * 1.12, 0.45, 0.0]);
      // Door handles & sculpted side mirrors
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.04, 0.16), darkMetalMat, [side * 1.08, 1.16, -0.25]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.04, 0.16), darkMetalMat, [side * 1.08, 1.16, 0.62]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.15, 0.13), trimMat, [side * 1.10, 1.44, -0.68]);
    }
    archGeo.dispose();

    // Expedition roof rack + curved LED lightbar + tactical whip antenna
    for (const rx of [-0.74, 0.74]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.025, 0.025, 2.02, 8), darkMetalMat, [rx, 1.98, 0.56], [Math.PI / 2, 0, 0]);
    }
    for (const rz of [-0.36, 0.56, 1.48]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.02, 0.02, 1.50, 8), darkMetalMat, [0, 1.98, rz], [0, 0, Math.PI / 2]);
    }
    addPart(chassisGroup, new THREE.BoxGeometry(1.36, 0.085, 0.11), darkMetalMat, [0, 2.02, -0.44]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.26, 0.055, 0.06), headlightMat, [0, 2.02, -0.48]);
    addPart(chassisGroup, new THREE.CylinderGeometry(0.008, 0.012, 1.05, 6), darkMetalMat, [-0.82, 2.38, 1.58], [-0.14, 0, 0]);

    // Rear full-size armored spare wheel carrier + dual chrome exhaust tips
    addPart(chassisGroup, new THREE.CylinderGeometry(0.44, 0.44, 0.28, 22), tireMat, [0, 1.12, 2.46], [Math.PI / 2, 0, 0]);
    addPart(chassisGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.30, 16), chromeMat, [0, 1.12, 2.46], [Math.PI / 2, 0, 0]);
    for (const ex of [-0.66, 0.66]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.062, 0.062, 0.34, 12), chromeMat, [ex, 0.48, 2.36], [Math.PI / 2, 0, 0]);
    }

    // Recessed twin-projector LED Headlights + Amber C-clamp DRLs & Vertical LED Taillights
    for (const hx of [-0.84, 0.84]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.36, 0.22, 0.12), darkMetalMat, [hx, 1.04, -2.35]);
      const hl = addPart(chassisGroup, new THREE.BoxGeometry(0.28, 0.12, 0.06), headlightMat, [hx, 1.04, -2.40]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.32, 0.032, 0.05), drlAmberMat, [hx, 1.13, -2.41]);
      headlightMeshes.push(hl);
    }
    for (const tx of [-0.94, 0.94]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.42, 0.10), darkMetalMat, [tx, 1.06, 2.33]);
      const tl = addPart(chassisGroup, new THREE.BoxGeometry(0.16, 0.34, 0.06), taillightMat, [tx, 1.06, 2.37]);
      taillightMeshes.push(tl);
    }
  } else if (!isBuggy && !isSedan) {
    // --- INTERCEPTOR GT-R PURSUIT COUPE (Sculpted Widebody Fastback) ---
    const coupeBodyGeo = createExtrudedVehicleProfile(
      [
        [2.28, 0.32],  // carbon front splitter lip
        [2.32, 0.62],  // low aerodynamic nose
        [2.10, 0.86],  // front fender peak
        [0.92, 0.96],  // hood cowl
        [0.24, 1.36],  // fastback roof apex
        [-0.86, 1.34], // rear roof slope
        [-1.92, 0.98], // rear decklid ducktail
        [-2.26, 0.92], // tail fascia top
        [-2.28, 0.42], // rear diffuser lip
        [-1.85, 0.28], // flat floor rear
        [1.85, 0.28],  // flat floor front
      ],
      2.02,
      0.09,
      0.06,
    );
    addPart(chassisGroup, coupeBodyGeo, paintMat, [0, 0, 0]);

    // Carbon front splitter, side skirts, and rear diffuser
    addPart(chassisGroup, new THREE.BoxGeometry(2.04, 0.06, 0.42), darkMetalMat, [0, 0.27, -2.14]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.94, 0.22, 0.20), darkMetalMat, [0, 0.40, 2.24]);
    for (const side of [-1, 1]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.14, 0.08, 2.15), darkMetalMat, [side * 1.01, 0.28, 0.0]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.22, 0.10, 0.14), paintMat, [side * 1.02, 0.98, -0.58]);
    }

    // Fastback tinted glass canopy (raked windshield + side glass + rear louvre glass)
    addPart(chassisGroup, new THREE.BoxGeometry(1.56, 0.58, 0.06), glassMat, [0, 1.16, -0.60], [0.96, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.78, 0.32, 1.48), glassMat, [0, 1.15, 0.24]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.52, 0.70, 0.06), glassMat, [0, 1.15, 1.34], [-1.14, 0, 0]);

    // Front recessed intercooler intake grille + twin hood NACA ducts
    addPart(chassisGroup, new THREE.BoxGeometry(1.48, 0.26, 0.12), darkMetalMat, [0, 0.50, -2.29]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.26, 0.16, 0.08), chromeMat, [0, 0.46, -2.28]);

    // Carbon fiber GT swan-neck rear wing spoiler
    addPart(chassisGroup, new THREE.BoxGeometry(1.94, 0.055, 0.34), trimMat, [0, 1.30, 2.02], [0.10, 0, 0]);
    for (const sx of [-0.64, 0.64]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.34, 0.22), darkMetalMat, [sx, 1.10, 2.02]);
    }
    for (const ex of [-0.96, 0.96]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.035, 0.18, 0.38), trimMat, [ex, 1.30, 2.02]);
    }

    // Quad titanium exhaust tips
    for (const ex of [-0.64, -0.46, 0.46, 0.64]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.048, 0.048, 0.26, 12), chromeMat, [ex, 0.36, 2.32], [Math.PI / 2, 0, 0]);
    }

    // Sharp swept LED Headlights & Iconic Twin Circular GT-R LED Taillights
    for (const hx of [-0.72, 0.72]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.44, 0.13, 0.12), darkMetalMat, [hx, 0.76, -2.24], [0, hx < 0 ? 0.18 : -0.18, 0]);
      const hl = addPart(chassisGroup, new THREE.BoxGeometry(0.38, 0.075, 0.06), headlightMat, [hx, 0.76, -2.28], [0, hx < 0 ? 0.18 : -0.18, 0]);
      headlightMeshes.push(hl);
    }
    for (const tx of [-0.74, -0.52, 0.52, 0.74]) {
      const tl = addPart(chassisGroup, new THREE.TorusGeometry(0.078, 0.022, 8, 18), taillightMat, [tx, 0.78, 2.28]);
      taillightMeshes.push(tl);
    }
    // Articulated Opening Driver Door (Left Side, hinged at A-pillar!)
    driverDoorPivot = new THREE.Group();
    driverDoorPivot.position.set(-1.02, 0.72, -0.58);
    chassisGroup.add(driverDoorPivot);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.08, 0.56, 1.05), paintMat, [0, 0, 0.52]);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.06, 0.30, 0.88), glassMat, [0.02, 0.40, 0.52]);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.07, 0.04, 0.16), darkMetalMat, [-0.04, 0.14, 0.82]);

    // Engine bay damage glow core
    addPart(chassisGroup, new THREE.BoxGeometry(1.05, 0.18, 0.65), damageGlowMat, [0, 0.94, -1.55]);
  } else if (isBuggy) {
    // --- APEX NOMAD DESERT ROLL-CAGE BUGGY ---
    const tubGeo = createExtrudedVehicleProfile(
      [
        [1.92, 0.48],
        [1.76, 0.86],
        [0.82, 0.92],
        [0.42, 0.82],
        [-0.78, 0.86],
        [-1.78, 1.04],
        [-1.94, 0.56],
        [-1.58, 0.38],
        [1.62, 0.38],
      ],
      1.66,
      0.06,
      0.04,
    );
    addPart(chassisGroup, tubGeo, paintMat, [0, 0, 0]);
    // Open steel tubular roll cage & roof light bar
    for (const sx of [-0.68, 0.68]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.045, 0.045, 1.72, 10), trimMat, [sx, 1.62, 0.08], [Math.PI / 2, 0, 0]);
      addPart(chassisGroup, new THREE.CylinderGeometry(0.042, 0.042, 1.04, 10), trimMat, [sx, 1.24, -0.78], [0.58, 0, 0]);
      addPart(chassisGroup, new THREE.CylinderGeometry(0.042, 0.042, 1.12, 10), trimMat, [sx, 1.28, 0.88], [-0.42, 0, 0]);
    }
    addPart(chassisGroup, new THREE.BoxGeometry(1.26, 0.10, 0.12), darkMetalMat, [0, 1.70, -0.62]);
    const barLed = addPart(chassisGroup, new THREE.BoxGeometry(1.12, 0.055, 0.04), headlightMat, [0, 1.70, -0.69]);
    headlightMeshes.push(barLed);
    // Bucket seats + rear spare off-road tire + twin exhausts
    for (const sx of [-0.38, 0.38]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.46, 0.62, 0.14), darkMetalMat, [sx, 1.02, 0.25], [-0.22, 0, 0]);
      addPart(chassisGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), chromeMat, [sx * 0.8, 0.62, 1.98], [Math.PI / 2, 0, 0]);
    }
    addPart(chassisGroup, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18), tireMat, [0, 1.18, 1.48], [0.35, 0, Math.PI / 2]);
    for (const hx of [-0.54, 0.54]) {
      const hl = addPart(chassisGroup, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), headlightMat, [hx, 0.78, -1.90], [Math.PI / 2, 0, 0]);
      headlightMeshes.push(hl);
    }
    const tl = addPart(chassisGroup, new THREE.BoxGeometry(1.32, 0.06, 0.05), taillightMat, [0, 0.96, 1.92]);
    taillightMeshes.push(tl);
    addPart(chassisGroup, new THREE.BoxGeometry(0.95, 0.16, 0.58), damageGlowMat, [0, 0.94, 1.12]);
  } else if (isSedan) {
    // --- VANGUARD M8 TACTICAL — Redesigned Unique Armored Command Fastback Sedan ---
    const bronzeTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#b48a4a', metalness: 0.82, roughness: 0.28 }),
    );
    const louverMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141820', metalness: 0.45, roughness: 0.42 }),
    );

    // Distinct sculpted long-hood, high-shoulder armored executive fastback profile
    const lowerHullGeo = createExtrudedVehicleProfile(
      [
        [2.38, 0.30],  // aggressive chin splitter
        [2.44, 0.62],  // bold upright nose bumper
        [2.34, 0.98],  // tall squared executive brow
        [1.06, 1.08],  // high beltline hood cowl
        [-2.20, 1.12], // muscular rising shoulder line
        [-2.38, 0.92], // chopped Kamm-tail rear fascia
        [-2.34, 0.42], // sculpted diffuser pocket
        [-1.92, 0.28], // armored flat belly rear
        [1.92, 0.28],  // armored flat belly front
      ],
      2.06,
      0.08,
      0.05,
    );
    addPart(chassisGroup, lowerHullGeo, paintMat, [0, 0, 0]);

    // Tapered ballistic greenhouse cabin with distinct fastback rear sweep (narrower for strong muscular haunches)
    const fastbackGeo = createExtrudedVehicleProfile(
      [
        [0.98, 1.06],   // steeply raked A-pillar base
        [0.28, 1.56],   // crisp roof header
        [-0.86, 1.54],  // long executive passenger roof
        [-1.96, 1.10],  // sweeping fastback C-pillar deck
      ],
      1.78,
      0.07,
      0.045,
    );
    addPart(chassisGroup, fastbackGeo, darkMetalMat, [0, 0, 0]);

    // Sculpted center hood armor ridge & dual extractor heat-vents
    const hoodRidgeGeo = createExtrudedVehicleProfile(
      [
        [2.26, 0.98],
        [2.08, 1.09],
        [1.12, 1.14],
        [0.98, 1.06],
      ],
      1.18,
      0.05,
      0.03,
    );
    addPart(chassisGroup, hoodRidgeGeo, paintMat, [0, 0, 0]);
    for (const vx of [-0.52, 0.52]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.04, 0.56), louverMat, [vx, 1.08, -1.56], [0.06, 0, 0]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.025, 0.58), bronzeTrimMat, [vx * 1.32, 1.09, -1.54], [0.06, 0, 0]);
    }

    // Flushed ballistic windshield, panoramic armored side windows, and matte louvered rear fastback glass
    addPart(chassisGroup, new THREE.BoxGeometry(1.56, 0.62, 0.06), glassMat, [0, 1.31, -0.63], [0.88, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.80, 0.34, 1.56), glassMat, [0, 1.30, 0.24]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.82, 0.38, 0.14), darkMetalMat, [0, 1.30, 0.14]); // thick B-pillar armor
    addPart(chassisGroup, new THREE.BoxGeometry(1.48, 0.72, 0.05), glassMat, [0, 1.32, 1.38], [-1.14, 0, 0]);
    // Signature 5-slat tactical armored rear window louvers
    for (let lv = 0; lv < 5; lv++) {
      addPart(
        chassisGroup,
        new THREE.BoxGeometry(1.46, 0.032, 0.14),
        louverMat,
        [0, 1.48 - lv * 0.072, 1.04 + lv * 0.16],
        [-0.24, 0, 0],
      );
    }

    // Bold widebody flared fender arches & bronze accent rocker blades
    const sedanArchGeo = createFenderArchGeometry(0.56, 0.44, 0.19);
    for (const side of [-1, 1]) {
      addPart(chassisGroup, sedanArchGeo.clone(), paintMat, [side * 1.04, 0.46, frontZ]);
      addPart(chassisGroup, sedanArchGeo.clone(), paintMat, [side * 1.04, 0.46, rearZ]);
      // Side armored aero skirts + bronze pinstripe
      addPart(chassisGroup, new THREE.BoxGeometry(0.18, 0.11, 2.26), darkMetalMat, [side * 1.06, 0.34, 0.0]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.04, 0.03, 2.28), bronzeTrimMat, [side * 1.15, 0.36, 0.0]);
      // Side intake gill vents behind front wheels
      for (let g = 0; g < 3; g++) {
        addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.22, 0.08), louverMat, [side * 1.04, 0.76, -0.96 + g * 0.13]);
      }
      // Sculpted aerodynamic wing mirrors & flush door handles
      addPart(chassisGroup, new THREE.BoxGeometry(0.24, 0.11, 0.14), bronzeTrimMat, [side * 1.06, 1.08, -0.58]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.04, 0.035, 0.18), chromeMat, [side * 1.05, 0.94, -0.10]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.04, 0.035, 0.18), chromeMat, [side * 1.05, 0.96, 0.72]);
    }
    sedanArchGeo.dispose();

    // Aggressive deep-recessed armored front splitter + twin bronze-ringed honeycomb grille + amber fang DRLs
    addPart(chassisGroup, new THREE.BoxGeometry(2.14, 0.08, 0.34), darkMetalMat, [0, 0.29, -2.30]);
    addPart(chassisGroup, new THREE.BoxGeometry(2.16, 0.025, 0.08), bronzeTrimMat, [0, 0.32, -2.47]);
    // Split twin vertical hex armor grille with horizontal slats
    for (const gx of [-0.36, 0.36]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.58, 0.44, 0.12), louverMat, [gx, 0.64, -2.41]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.62, 0.035, 0.14), bronzeTrimMat, [gx, 0.87, -2.42]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.62, 0.035, 0.14), bronzeTrimMat, [gx, 0.41, -2.42]);
      for (let s = 0; s < 3; s++) {
        addPart(chassisGroup, new THREE.BoxGeometry(0.54, 0.028, 0.13), trimMat, [gx, 0.52 + s * 0.11, -2.42]);
      }
    }
    // Center bronze armor spine & front bull-plate tow shackles
    addPart(chassisGroup, new THREE.BoxGeometry(0.10, 0.50, 0.15), darkMetalMat, [0, 0.64, -2.42]);
    for (const hx of [-0.82, 0.82]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.42, 0.14, 0.12), darkMetalMat, [hx, 0.84, -2.34], [0, hx < 0 ? 0.16 : -0.16, 0]);
      const hl = addPart(chassisGroup, new THREE.BoxGeometry(0.36, 0.065, 0.06), headlightMat, [hx, 0.84, -2.38], [0, hx < 0 ? 0.16 : -0.16, 0]);
      addPart(chassisGroup, new THREE.BoxGeometry(0.06, 0.18, 0.05), drlAmberMat, [hx + (hx < 0 ? -0.15 : 0.15), 0.72, -2.39]);
      headlightMeshes.push(hl);
    }

    // Executive Command Roof Pack: low-profile stealth lightbar + sharkfin radar pod + twin whip antennas
    addPart(chassisGroup, new THREE.BoxGeometry(1.18, 0.07, 0.22), darkMetalMat, [0, 1.59, -0.12]);
    addPart(chassisGroup, new THREE.BoxGeometry(0.46, 0.04, 0.06), drlAmberMat, [-0.28, 1.59, -0.22]);
    addPart(chassisGroup, new THREE.BoxGeometry(0.46, 0.04, 0.06), headlightMat, [0.28, 1.59, -0.22]);
    addPart(chassisGroup, new THREE.BoxGeometry(0.10, 0.14, 0.34), paintMat, [0, 1.61, 0.66], [0.22, 0, 0]);
    for (const ax of [-0.46, 0.46]) {
      addPart(chassisGroup, new THREE.CylinderGeometry(0.007, 0.010, 0.68, 6), darkMetalMat, [ax, 1.88, 0.72], [-0.18, 0, 0]);
    }

    // Sculpted rear diffuser + vertical aero strakes + quad stacked titanium exhausts + twin-blade ducktail wing
    addPart(chassisGroup, new THREE.BoxGeometry(2.02, 0.24, 0.18), louverMat, [0, 0.38, 2.34]);
    for (const fx of [-0.42, -0.14, 0.14, 0.42]) {
      addPart(chassisGroup, new THREE.BoxGeometry(0.04, 0.22, 0.22), bronzeTrimMat, [fx, 0.36, 2.36]);
    }
    for (const ex of [-0.72, 0.72]) {
      for (const ey of [0.34, 0.44]) {
        addPart(chassisGroup, new THREE.BoxGeometry(0.14, 0.065, 0.24), chromeMat, [ex, ey, 2.38]);
      }
    }
    // Signature split-blade full-width LED tail bar + aggressive integrated ducktail wing
    const tl = addPart(chassisGroup, new THREE.BoxGeometry(1.88, 0.06, 0.05), taillightMat, [0, 0.90, 2.36]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.88, 0.025, 0.05), drlAmberMat, [0, 0.83, 2.36]);
    taillightMeshes.push(tl);
    addPart(chassisGroup, new THREE.BoxGeometry(1.94, 0.06, 0.28), darkMetalMat, [0, 1.12, 2.22], [0.22, 0, 0]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.96, 0.025, 0.06), bronzeTrimMat, [0, 1.16, 2.35]);

    // Articulated opening armored driver door
    driverDoorPivot = new THREE.Group();
    driverDoorPivot.position.set(-1.04, 0.76, -0.62);
    chassisGroup.add(driverDoorPivot);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.09, 0.62, 1.10), paintMat, [0, 0, 0.55]);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.07, 0.05, 1.10), bronzeTrimMat, [-0.04, -0.18, 0.55]);
    addPart(driverDoorPivot, new THREE.BoxGeometry(0.06, 0.34, 0.92), glassMat, [0.02, 0.46, 0.55]);
    addPart(chassisGroup, new THREE.BoxGeometry(1.12, 0.18, 0.68), damageGlowMat, [0, 1.00, -1.55]);
  }

  // --- 4 ARTICULATED HIGH-DETAIL FORGED WHEELS (Cars Only) ---
  if (!isBike) {
    if (isSuv) {
      // Articulated Opening Driver Door for Raptor SUV
      driverDoorPivot = new THREE.Group();
      driverDoorPivot.position.set(-1.08, 0.92, -0.78);
      chassisGroup.add(driverDoorPivot);
      addPart(driverDoorPivot, new THREE.BoxGeometry(0.09, 0.68, 1.08), paintMat, [0, 0, 0.54]);
      addPart(driverDoorPivot, new THREE.BoxGeometry(0.06, 0.42, 0.92), glassMat, [0.02, 0.52, 0.54]);
      addPart(driverDoorPivot, new THREE.BoxGeometry(0.07, 0.05, 0.18), darkMetalMat, [-0.04, 0.18, 0.86]);
      addPart(chassisGroup, new THREE.BoxGeometry(1.18, 0.22, 0.72), damageGlowMat, [0, 1.32, -1.62]);
    }

    const wheelPositions: Array<{ x: number; z: number; front: boolean }> = [
      { x: -trackHalfW, z: frontZ, front: true },
      { x: trackHalfW, z: frontZ, front: true },
      { x: -trackHalfW, z: rearZ, front: false },
      { x: trackHalfW, z: rearZ, front: false },
    ];

    const tireGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 28));
    tireGeo.rotateZ(Math.PI / 2);
    const rimOuterGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.65, wheelRadius * 0.65, wheelWidth + 0.015, 22));
    rimOuterGeo.rotateZ(Math.PI / 2);
    const rimInnerGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.56, wheelRadius * 0.56, wheelWidth + 0.025, 20));
    rimInnerGeo.rotateZ(Math.PI / 2);
    const rotorGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.48, wheelRadius * 0.48, 0.04, 20));
    rotorGeo.rotateZ(Math.PI / 2);
    const hubGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius * 0.19, wheelRadius * 0.19, wheelWidth + 0.04, 14));
    hubGeo.rotateZ(Math.PI / 2);
    const spokeGeo = trackGeo(new THREE.BoxGeometry(wheelWidth + 0.025, wheelRadius * 1.18, 0.052));
    const caliperGeo = trackGeo(new THREE.BoxGeometry(0.09, wheelRadius * 0.44, 0.15));

    for (const wp of wheelPositions) {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, wheelRadius, wp.z);
      root.add(pivot);
      if (wp.front) frontWheelPivots.push(pivot);

      const caliper = new THREE.Mesh(caliperGeo, caliperMat);
      caliper.position.set(wp.x < 0 ? -0.02 : 0.02, 0.02, wp.front ? 0.14 : -0.14);
      pivot.add(caliper);

      const spinGroup = new THREE.Group();
      pivot.add(spinGroup);
      wheelMeshes.push(spinGroup);

      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      spinGroup.add(tire);

      spinGroup.add(new THREE.Mesh(rimOuterGeo, chromeMat));
      spinGroup.add(new THREE.Mesh(rimInnerGeo, darkMetalMat));
      spinGroup.add(new THREE.Mesh(rotorGeo, rotorMat));
      spinGroup.add(new THREE.Mesh(hubGeo, chromeMat));

      for (let s = 0; s < 3; s++) {
        const spoke = new THREE.Mesh(spokeGeo, chromeMat);
        spoke.rotation.x = (s * Math.PI) / 3;
        spinGroup.add(spoke);
      }
    }
  }

  const basePaintColor = new THREE.Color(skin.bodyHex);
  const scorchedColor = new THREE.Color('#1a1412');

  const updateVisuals = (state: VehicleVisualState) => {
    for (const pivot of frontWheelPivots) {
      pivot.rotation.y = state.steerAngle;
    }
    for (const wheel of wheelMeshes) {
      wheel.rotation.x = state.wheelSpin;
      const squash = Math.max(0.86, 1 - state.tireSquash * 0.14);
      wheel.scale.set(1, squash, 1);
    }
    const jitter = state.crashTimer > 0 ? Math.sin(state.crashTimer * 65) * 0.05 : 0;
    chassisGroup.position.y = state.suspensionCompression * 0.35 + jitter;
    chassisGroup.rotation.z = isBike ? state.roll : state.roll * 0.35;
    chassisGroup.rotation.x = isBike ? state.pitch * 0.55 : state.pitch * 0.35;
    const brakeHot = Boolean(state.braking || state.drifting || state.speed < -0.45);
    taillightMat.emissiveIntensity = brakeHot ? 5.6 : 1.85;
    const hlOn = state.headlightsOn !== false;
    for (const hl of headlightMeshes) {
      const m = hl.material as THREE.MeshStandardMaterial;
      if (m && typeof m.emissiveIntensity === 'number') {
        m.emissiveIntensity = hlOn ? 3.5 : 0.08;
      }
    }

    // Articulated driver door swing animation during vehicle entry/exit!
    if (driverDoorPivot) {
      const open = Math.max(0, Math.min(1, state.doorOpenProgress ?? 0));
      driverDoorPivot.rotation.y = -open * 1.15;
    }

    // Progressive ballistic/crash damage visuals (paint scorch + engine ember glow)
    const dmgFrac = Math.max(0, Math.min(1, state.damagePct / 100));
    paintMat.color.copy(basePaintColor).lerp(scorchedColor, dmgFrac * 0.52);
    paintMat.roughness = (skin.clearcoat > 0.7 ? 0.22 : 0.44) + dmgFrac * 0.38;
    if (dmgFrac > 0.4) {
      const heat = (dmgFrac - 0.4) / 0.6;
      damageGlowMat.opacity = heat * 0.82;
      damageGlowMat.emissiveIntensity = 0.8 + heat * 2.8;
    } else {
      damageGlowMat.opacity = 0;
      damageGlowMat.emissiveIntensity = 0;
    }
  };

  return {
    root,
    chassisGroup,
    driverDoorPivot,
    frontWheelPivots,
    wheelMeshes,
    headlightMeshes,
    taillightMeshes,
    specId,
    skinId,
    updateVisuals,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
