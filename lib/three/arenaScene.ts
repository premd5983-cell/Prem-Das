import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENAS, ArenaId, CombatEvent, FighterId, GameScreenState, MatchState } from '../combat/types';
import { FighterRig, buildFighterRig, updateFighterRigPose } from './fighterRig';
import { createCityFacadeTexture, createWetFloorMaps } from './textures';

export type CameraPreset = 'cinema' | 'closeup' | 'broadcast';

interface ImpactParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  isSpark: boolean;
}

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
  len: number;
}

const IMPACT_POOL_SIZE = 120;
const WEATHER_POOL_SIZE = 280;

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyColor = new THREE.Color();
const _lookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FightingArenaRenderer {
  readonly isSoftwareGl: boolean;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private container: HTMLElement;
  private envTexture: THREE.Texture;
  private maxAnisotropy: number;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private accentLightL!: THREE.PointLight;
  private accentLightR!: THREE.PointLight;

  private arenaGroup = new THREE.Group();
  private arenaDisposables: Array<{ dispose: () => void }> = [];
  private currentArenaId: ArenaId | null = null;

  private p1Rig: FighterRig | null = null;
  private p2Rig: FighterRig | null = null;

  // Pooled weather & combat particle instanced meshes
  private weatherMesh!: THREE.InstancedMesh;
  private weatherDrops: RainDrop[] = [];
  private weatherMode: 'heavy_rain' | 'storm_mist' | 'ember_haze' = 'heavy_rain';

  private impactMesh!: THREE.InstancedMesh;
  private impactPool: ImpactParticle[] = [];
  private impactCursor = 0;

  private sharedAsphaltTex: THREE.Texture;
  private sharedSteelTex: THREE.Texture;
  private wetFloorMaps: ReturnType<typeof createWetFloorMaps>;

  private cameraPreset: CameraPreset = 'cinema';
  private camPos = new THREE.Vector3(0, 2.25, 6.2);
  private camLook = new THREE.Vector3(0, 1.25, 0);
  private elapsed = 0;

  private disposed = false;

  constructor(container: HTMLElement, initialArena: ArenaId, p1Id: FighterId, p2Id: FighterId) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = ARENAS[initialArena].exposure * 0.92;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 160);
    this.camera.position.copy(this.camPos);

    // Mandatory studio environment map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Load local generated photorealistic textures (zero external URLs)
    const loader = new THREE.TextureLoader();
    this.sharedAsphaltTex = loader.load('/images/tex_wet_asphalt.jpg');
    this.sharedAsphaltTex.colorSpace = THREE.SRGBColorSpace;
    this.sharedAsphaltTex.wrapS = this.sharedAsphaltTex.wrapT = THREE.RepeatWrapping;
    this.sharedAsphaltTex.repeat.set(8, 8);
    this.sharedAsphaltTex.anisotropy = this.maxAnisotropy;

    this.sharedSteelTex = loader.load('/images/tex_brushed_steel.jpg');
    this.sharedSteelTex.colorSpace = THREE.SRGBColorSpace;
    this.sharedSteelTex.wrapS = this.sharedSteelTex.wrapT = THREE.RepeatWrapping;
    this.sharedSteelTex.repeat.set(3, 2);
    this.sharedSteelTex.anisotropy = this.maxAnisotropy;

    this.wetFloorMaps = createWetFloorMaps(this.maxAnisotropy);

    this.setupLights();
    this.scene.add(this.arenaGroup);
    this.setupParticlePools();

    this.setArena(initialArena);
    this.setFighters(p1Id, p2Id);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private setupLights() {
    // Warm Directional Key Light (single shadow caster with tight frustum)
    this.keyLight = new THREE.DirectionalLight(0xffd29d, 2.9);
    this.keyLight.position.set(5.5, 9.5, 6.2);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 28;
    const d = 9.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Cool Sky / Wet Concrete Ground Hemisphere Fill
    this.hemiLight = new THREE.HemisphereLight(0x5c7fa3, 0x16191f, 1.15);
    this.scene.add(this.hemiLight);

    // Crisp Cinematic Rim Backlight (separates silhouette against rain/fog)
    this.rimLight = new THREE.DirectionalLight(0x7eb6ff, 2.4);
    this.rimLight.position.set(-4.5, 5.2, -7.5);
    this.scene.add(this.rimLight);

    // Unshadowed Practical Floodlamp Bounce Accents
    this.accentLightL = new THREE.PointLight(0xff9d47, 14, 18, 1.6);
    this.accentLightL.position.set(-6.2, 4.4, -3.5);
    this.scene.add(this.accentLightL);

    this.accentLightR = new THREE.PointLight(0x78b0ff, 11, 18, 1.6);
    this.accentLightR.position.set(6.2, 4.4, -3.5);
    this.scene.add(this.accentLightR);
  }

  private setupParticlePools() {
    // 1. Weather Streaks / Embers Pool
    const weatherGeo = new THREE.BoxGeometry(0.014, 0.44, 0.014);
    const weatherMat = new THREE.MeshBasicMaterial({
      color: 0xc2d8ee,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.weatherMesh = new THREE.InstancedMesh(weatherGeo, weatherMat, WEATHER_POOL_SIZE);
    this.weatherMesh.frustumCulled = false;
    for (let i = 0; i < WEATHER_POOL_SIZE; i++) {
      this.weatherDrops.push({
        x: (Math.random() - 0.5) * 24,
        y: Math.random() * 11,
        z: (Math.random() - 0.5) * 14,
        speed: 13 + Math.random() * 6,
        len: 0.7 + Math.random() * 0.7,
      });
    }
    this.scene.add(this.weatherMesh);

    // 2. Combat Impact Spray / Sparks Pool
    const impactGeo = new THREE.OctahedronGeometry(0.045, 0);
    const impactMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.impactMesh = new THREE.InstancedMesh(impactGeo, impactMat, IMPACT_POOL_SIZE);
    this.impactMesh.frustumCulled = false;
    for (let i = 0; i < IMPACT_POOL_SIZE; i++) {
      this.impactPool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        scale: 1,
        isSpark: false,
      });
      _dummyMatrix.makeScale(0, 0, 0);
      this.impactMesh.setMatrixAt(i, _dummyMatrix);
      this.impactMesh.setColorAt(i, _dummyColor.setHex(0xffffff));
    }
    this.impactMesh.instanceMatrix.needsUpdate = true;
    if (this.impactMesh.instanceColor) this.impactMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.impactMesh);
  }

  setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
  }

  setFighters(p1Id: FighterId, p2Id: FighterId) {
    if (this.p1Rig && this.p1Rig.id !== p1Id) {
      this.scene.remove(this.p1Rig.root);
      this.p1Rig.dispose();
      this.p1Rig = null;
    }
    if (this.p2Rig && this.p2Rig.id !== p2Id) {
      this.scene.remove(this.p2Rig.root);
      this.p2Rig.dispose();
      this.p2Rig = null;
    }

    if (!this.p1Rig) {
      this.p1Rig = buildFighterRig(p1Id, this.maxAnisotropy, !this.isSoftwareGl);
      this.scene.add(this.p1Rig.root);
    }
    if (!this.p2Rig) {
      this.p2Rig = buildFighterRig(p2Id, this.maxAnisotropy, !this.isSoftwareGl);
      this.scene.add(this.p2Rig.root);
    }
  }

  setArena(arenaId: ArenaId) {
    if (this.currentArenaId === arenaId) return;
    this.currentArenaId = arenaId;

    // Clean previous arena geometry
    while (this.arenaGroup.children.length > 0) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    this.arenaDisposables.forEach((d) => d.dispose());
    this.arenaDisposables = [];

    const cfg = ARENAS[arenaId];
    this.weatherMode = cfg.weatherMode;

    // Configure lighting, fog & exposure continuity
    this.scene.background = new THREE.Color(cfg.bgColor);
    this.scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    this.renderer.toneMappingExposure = cfg.exposure;

    this.keyLight.color.setHex(cfg.keyColor);
    this.keyLight.intensity = cfg.keyIntensity * 0.85;
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity * 0.62;
    this.rimLight.color.setHex(cfg.rimColor);
    this.rimLight.intensity = cfg.rimIntensity * 1.15;
    this.accentLightL.color.setHex(cfg.accentLightColor);
    this.accentLightR.color.setHex(cfg.rimColor);

    const weatherMat = this.weatherMesh.material as THREE.MeshBasicMaterial;
    if (cfg.weatherMode === 'ember_haze') {
      weatherMat.color.setHex(0xff8a3c);
      weatherMat.opacity = 0.72;
    } else if (cfg.weatherMode === 'storm_mist') {
      weatherMat.color.setHex(0xd4e4f2);
      weatherMat.opacity = 0.28;
    } else {
      weatherMat.color.setHex(0xc8dcf0);
      weatherMat.opacity = 0.36;
    }

    const track = <T extends { dispose: () => void }>(item: T): T => {
      this.arenaDisposables.push(item);
      return item;
    };

    // --- 1. WET CONCRETE / ASPHALT FLOOR WITH PUDDLE REFLECTIONS ---
    const floorGeo = track(new THREE.PlaneGeometry(56, 44));
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff, // Never darken mapped textures
        map: this.sharedAsphaltTex,
        roughnessMap: this.wetFloorMaps.roughnessMap,
        bumpMap: this.wetFloorMaps.bumpMap,
        bumpScale: 0.032,
        roughness: 0.54,
        metalness: 0.16,
        envMapIntensity: 0.65,
      }),
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.arenaGroup.add(floor);

    // Arena center painted ring & hazard stripes (offset Y + 0.02 to prevent Z-fighting)
    const ringGeo = track(new THREE.RingGeometry(4.4, 4.62, 48));
    const ringMat = track(
      new THREE.MeshStandardMaterial({
        color: arenaId === 'foundry' ? 0xb86628 : 0xc6983b,
        roughness: 0.52,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.arenaGroup.add(ring);

    const innerRingGeo = track(new THREE.RingGeometry(1.75, 1.85, 36));
    const innerRing = new THREE.Mesh(innerRingGeo, ringMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    this.arenaGroup.add(innerRing);

    // Shared architectural materials
    const darkSteelMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.sharedSteelTex,
        roughness: 0.42,
        metalness: 0.72,
      }),
    );
    const concreteMat = track(
      new THREE.MeshStandardMaterial({
        color: arenaId === 'foundry' ? 0x26211e : 0x242a32,
        roughness: 0.84,
        metalness: 0.08,
      }),
    );
    const hazardMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xb9852e,
        roughness: 0.6,
        metalness: 0.18,
      }),
    );
    const bulbWarmMat = track(
      new THREE.MeshBasicMaterial({ color: cfg.accentLightColor }),
    );
    const bulbCoolMat = track(
      new THREE.MeshBasicMaterial({ color: cfg.rimColor }),
    );
    const beaconRedMat = track(new THREE.MeshBasicMaterial({ color: 0xe6392e }));

    // --- 2. COMPOSITE MULTI-PART FLOODLIGHT TOWERS (4 corners) ---
    const postGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 12));
    const baseGeo = track(new THREE.BoxGeometry(0.65, 0.35, 0.65));
    const hoodGeo = track(new THREE.BoxGeometry(0.95, 0.32, 0.42));
    const lensGeo = track(new THREE.PlaneGeometry(0.84, 0.22));
    const crossBarGeo = track(new THREE.BoxGeometry(1.1, 0.09, 0.12));

    const towerCoords: Array<[number, number, boolean]> = [
      [-7.4, -4.6, true],
      [7.4, -4.6, false],
      [-7.8, 3.8, false],
      [7.8, 3.8, true],
    ];
    for (const [tx, tz, warm] of towerCoords) {
      const tower = new THREE.Group();
      tower.position.set(tx, 0, tz);

      const base = new THREE.Mesh(baseGeo, concreteMat);
      base.position.y = 0.175;
      tower.add(base);

      const post = new THREE.Mesh(postGeo, darkSteelMat);
      post.position.y = 2.7;
      tower.add(post);

      const bar = new THREE.Mesh(crossBarGeo, darkSteelMat);
      bar.position.y = 5.35;
      tower.add(bar);

      const hood = new THREE.Mesh(hoodGeo, darkSteelMat);
      hood.position.set(0, 5.42, tz < 0 ? 0.18 : -0.18);
      hood.rotation.x = tz < 0 ? 0.38 : -0.38;
      tower.add(hood);

      const lens = new THREE.Mesh(lensGeo, warm ? bulbWarmMat : bulbCoolMat);
      lens.position.set(0, -0.02, tz < 0 ? 0.22 : -0.22);
      if (tz > 0) lens.rotation.y = Math.PI;
      hood.add(lens);

      // Subtle volumetric floodlamp cone haze
      const coneGeo = track(new THREE.ConeGeometry(2.6, 5.8, 16, 1, true));
      const coneMat = track(
        new THREE.MeshBasicMaterial({
          color: warm ? cfg.accentLightColor : cfg.rimColor,
          transparent: true,
          opacity: 0.045,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      );
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(tx < 0 ? 0.7 : -0.7, 2.75, tz < 0 ? 1.15 : -1.15);
      cone.rotation.x = tz < 0 ? -0.34 : 0.34;
      cone.rotation.z = tx < 0 ? 0.18 : -0.18;
      tower.add(cone);

      this.arenaGroup.add(tower);
    }

    // --- 3. PERIMETER SAFETY GUARDRAILS & CONCRETE CURBS (open-air vista behind!) ---
    const curbGeo = track(new THREE.BoxGeometry(16.6, 0.28, 0.45));
    const backCurb = new THREE.Mesh(curbGeo, concreteMat);
    backCurb.position.set(0, 0.14, -4.8);
    this.arenaGroup.add(backCurb);

    const railBarGeo = track(new THREE.BoxGeometry(16.4, 0.06, 0.06));
    const railTop = new THREE.Mesh(railBarGeo, hazardMat);
    railTop.position.set(0, 1.15, -4.8);
    this.arenaGroup.add(railTop);
    const railMid = new THREE.Mesh(railBarGeo, darkSteelMat);
    railMid.position.set(0, 0.65, -4.8);
    this.arenaGroup.add(railMid);

    const stanchionGeo = track(new THREE.BoxGeometry(0.08, 1.15, 0.08));
    for (let x = -7.6; x <= 7.6; x += 1.9) {
      const st = new THREE.Mesh(stanchionGeo, darkSteelMat);
      st.position.set(x, 0.575, -4.8);
      this.arenaGroup.add(st);
    }

    // --- 4. ARENA-SPECIFIC HERO LANDMARKS & DISTANT SKYLINE ---
    if (arenaId === 'helipad') {
      // Composite HVAC Rooftop Unit (left background)
      const hvac = new THREE.Group();
      hvac.position.set(-5.6, 0, -6.8);
      const hvacBody = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.85, 2.2)), darkSteelMat);
      hvacBody.position.y = 0.925;
      hvac.add(hvacBody);
      const fanRing = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.62, 0.62, 0.28, 18)),
        concreteMat,
      );
      fanRing.position.set(-0.7, 1.98, 0);
      hvac.add(fanRing);
      const duct = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.55, 1.4)), darkSteelMat);
      duct.position.set(1.85, 0.55, 0);
      hvac.add(duct);
      this.arenaGroup.add(hvac);

      // Tall Radio Communications Mast Landmark (right background)
      const mast = new THREE.Group();
      mast.position.set(5.4, 0, -7.8);
      const mastBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.1, 1.5)), concreteMat);
      mastBase.position.y = 0.55;
      mast.add(mastBase);
      const mastShaft = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.09, 0.32, 14.5, 8)),
        darkSteelMat,
      );
      mastShaft.position.y = 7.25;
      mast.add(mastShaft);
      const dish = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.75, 0.2, 0.28, 16)),
        concreteMat,
      );
      dish.rotation.x = Math.PI / 2.2;
      dish.position.set(-0.45, 7.6, 0.35);
      mast.add(dish);
      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), beaconRedMat);
      beacon.position.y = 14.6;
      mast.add(beacon);
      this.arenaGroup.add(mast);
    } else if (arenaId === 'dockyard') {
      // Weathered Shipping Containers & Harbor Gantry Crane
      const containerMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x2a3b47,
          roughness: 0.62,
          metalness: 0.38,
        }),
      );
      const rustMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x4f3024,
          roughness: 0.72,
          metalness: 0.25,
        }),
      );
      const c1 = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 2.45, 2.2)), containerMat);
      c1.position.set(-5.2, 1.225, -7.2);
      this.arenaGroup.add(c1);
      const c2 = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 2.45, 2.2)), rustMat);
      c2.position.set(-4.8, 3.68, -7.2);
      c2.rotation.y = 0.06;
      this.arenaGroup.add(c2);

      // Harbor Crane Silhouette
      const crane = new THREE.Group();
      crane.position.set(5.2, 0, -9.2);
      const legA = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 11.5, 0.45)), darkSteelMat);
      legA.position.set(-1.1, 5.75, 0);
      crane.add(legA);
      const legB = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 11.5, 0.45)), darkSteelMat);
      legB.position.set(1.1, 5.75, 0);
      crane.add(legB);
      const boom = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.55, 0.65)), hazardMat);
      boom.position.set(-2.5, 10.6, 0.8);
      boom.rotation.z = 0.14;
      crane.add(boom);
      this.arenaGroup.add(crane);
    } else {
      // Underground Foundry: Heavy Steel I-Beams & Glowing Furnace Vents
      const beamGeo = track(new THREE.BoxGeometry(0.75, 11, 0.85));
      for (const bx of [-7.5, -2.5, 2.5, 7.5]) {
        const pillar = new THREE.Mesh(beamGeo, darkSteelMat);
        pillar.position.set(bx, 5.5, -6.4);
        this.arenaGroup.add(pillar);
      }
      const catwalk = new THREE.Mesh(track(new THREE.BoxGeometry(19, 0.35, 1.8)), darkSteelMat);
      catwalk.position.set(0, 5.8, -6.2);
      this.arenaGroup.add(catwalk);

      const furnaceGlowMat = track(
        new THREE.MeshBasicMaterial({ color: 0xff6b24 }),
      );
      for (const fx of [-5.0, 0, 5.0]) {
        const grateFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.1, 0.4)), concreteMat);
        grateFrame.position.set(fx, 1.5, -7.2);
        this.arenaGroup.add(grateFrame);
        const furnaceCore = new THREE.Mesh(track(new THREE.PlaneGeometry(2.1, 1.6)), furnaceGlowMat);
        furnaceCore.position.set(fx, 1.5, -6.98);
        this.arenaGroup.add(furnaceCore);
      }
    }

    // Distant Skyline Silhouettes with Realistic Procedural Lit Window Facades
    const facadeTex = track(createCityFacadeTexture(arenaId === 'foundry'));
    const skyTowerMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: facadeTex,
        emissive: new THREE.Color(arenaId === 'foundry' ? 0x542c14 : 0x263547),
        emissiveMap: facadeTex,
        emissiveIntensity: 0.75,
        roughness: 0.85,
        metalness: 0.18,
      }),
    );
    const skylineSpecs: Array<[number, number, number, number, number]> = [
      [-19, -24, 5.5, 24, 5.5],
      [-11.5, -28, 6.2, 34, 6.2],
      [-3.5, -31, 5.2, 26, 5.2],
      [4.5, -27, 6.8, 38, 6.4],
      [13.5, -25, 5.8, 29, 5.8],
      [21.5, -29, 6.0, 23, 6.0],
    ];
    for (const [sx, sz, sw, sh, sd] of skylineSpecs) {
      const bldg = new THREE.Mesh(track(new THREE.BoxGeometry(sw, sh, sd)), skyTowerMat);
      bldg.position.set(sx, sh * 0.5 - 3, sz);
      this.arenaGroup.add(bldg);
    }
  }

  emitCombatVfx(events: CombatEvent[]) {
    for (const ev of events) {
      if (
        ev.type === 'hit_light' ||
        ev.type === 'hit_heavy' ||
        ev.type === 'hit_finisher' ||
        ev.type === 'grapple' ||
        ev.type === 'ko'
      ) {
        const count =
          ev.type === 'ko' || ev.type === 'hit_finisher'
            ? 28
            : ev.type === 'hit_heavy' || ev.type === 'grapple'
              ? 18
              : 9;
        this.spawnBurst(ev.x, ev.y, ev.z, count, ev.type === 'hit_heavy' || ev.type === 'ko');
      } else if (ev.type === 'block' || ev.type === 'parry') {
        this.spawnBurst(ev.x, ev.y, ev.z, ev.type === 'parry' ? 22 : 10, true);
      } else if (ev.type === 'footstep' || ev.type === 'land') {
        this.spawnBurst(ev.x, 0.05, ev.z, ev.type === 'land' ? 10 : 4, false);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, count: number, isSpark: boolean) {
    for (let i = 0; i < count; i++) {
      const p = this.impactPool[this.impactCursor];
      this.impactCursor = (this.impactCursor + 1) % IMPACT_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const spd = (isSpark ? 2.5 : 1.1) + Math.random() * (isSpark ? 5.2 : 2.4);
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.15;
      p.y = y + (Math.random() - 0.5) * 0.15;
      p.z = z + (Math.random() - 0.5) * 0.15;
      p.vx = Math.cos(angle) * spd;
      p.vy = 1.2 + Math.random() * (isSpark ? 3.8 : 2.1);
      p.vz = Math.sin(angle) * spd * 0.8;
      p.maxLife = 0.24 + Math.random() * 0.28;
      p.life = p.maxLife;
      p.scale = isSpark ? 0.7 + Math.random() * 0.8 : 0.45 + Math.random() * 0.55;
      p.isSpark = isSpark;
    }
  }

  private updateParticles(dt: number) {
    // Update falling rain streaks / rising embers
    const isEmber = this.weatherMode === 'ember_haze';
    for (let i = 0; i < WEATHER_POOL_SIZE; i++) {
      const d = this.weatherDrops[i];
      if (isEmber) {
        d.y += d.speed * 0.14 * dt;
        d.x += Math.sin(this.elapsed * 1.4 + i) * 0.45 * dt;
        if (d.y > 10) {
          d.y = 0.1;
          d.x = (Math.random() - 0.5) * 22;
        }
        _dummyPos.set(d.x, d.y, d.z);
        _dummyQuat.identity();
        _dummyScale.set(2.2, 0.14, 2.2);
      } else {
        d.y -= d.speed * dt;
        d.x -= 1.3 * dt; // Slight wind slant
        if (d.y < 0) {
          d.y = 9.5 + Math.random() * 3;
          d.x = (Math.random() - 0.5) * 24;
          d.z = (Math.random() - 0.5) * 14;
        }
        _dummyPos.set(d.x, d.y, d.z);
        _dummyQuat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.09);
        _dummyScale.set(1, d.len, 1);
      }
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.weatherMesh.setMatrixAt(i, _dummyMatrix);
    }
    this.weatherMesh.instanceMatrix.needsUpdate = true;

    // Update impact droplets & sparks
    let anyChanged = false;
    for (let i = 0; i < IMPACT_POOL_SIZE; i++) {
      const p = this.impactPool[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummyMatrix.makeScale(0, 0, 0);
        this.impactMesh.setMatrixAt(i, _dummyMatrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.02, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      const sc = p.scale * ratio;
      _dummyPos.set(p.x, p.y, p.z);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc * (p.isSpark ? 1.8 : 1.0), sc);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.impactMesh.setMatrixAt(i, _dummyMatrix);
      _dummyColor.setHex(p.isSpark ? 0xffc66e : 0xb8d4eb);
      this.impactMesh.setColorAt(i, _dummyColor);
    }
    if (anyChanged) {
      this.impactMesh.instanceMatrix.needsUpdate = true;
      if (this.impactMesh.instanceColor) this.impactMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateCamera(match: MatchState, screenState: GameScreenState, dt: number) {
    if (screenState === 'title') {
      // Live cinematic rooftop hero showcase: look slightly left of arena center
      // so both fighters stand prominently in the right 60% of the viewport
      // while leaving clean 35-40% negative space on the left for Title UI
      const orbit = Math.sin(this.elapsed * 0.28) * 0.65;
      _desiredCamPos.set(-1.75 + orbit * 0.45, 1.85 + Math.sin(this.elapsed * 0.35) * 0.06, 6.1);
      _lookTarget.set(-1.35, 1.18, 0.0);
    } else {
      const midX = (match.p1.x + match.p2.x) * 0.5;
      const sep = Math.abs(match.p2.x - match.p1.x);

      let baseDist = 5.4 + sep * 0.42;
      let baseHeight = 1.95;
      let targetFov = 42;

      if (this.cameraPreset === 'closeup') {
        baseDist = 4.2 + sep * 0.36;
        baseHeight = 1.68;
        targetFov = 36;
      } else if (this.cameraPreset === 'broadcast') {
        baseDist = 6.9 + sep * 0.45;
        baseHeight = 2.4;
        targetFov = 46;
      }

      if (match.cameraFocusMode === 'finisher' || match.cameraFocusMode === 'ko') {
        baseDist *= 0.72;
        baseHeight = 1.55;
        targetFov = 34;
      }

      const desiredZ = THREE.MathUtils.clamp(baseDist, 3.8, 9.2);
      const subtleAngleOffset =
        match.cameraFocusMode === 'ko' ? Math.sin(this.elapsed * 2.2) * 0.9 : 0;

      _desiredCamPos.set(
        THREE.MathUtils.clamp(midX * 0.88, -5.0, 5.0) + subtleAngleOffset,
        baseHeight,
        desiredZ,
      );
      _lookTarget.set(
        THREE.MathUtils.clamp(midX, -5.2, 5.2),
        1.18 + Math.max(match.p1.y, match.p2.y) * 0.28,
        0,
      );

      const newFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      if (Math.abs(newFov - this.camera.fov) > 0.05) {
        this.camera.fov = newFov;
        this.camera.updateProjectionMatrix();
      }
    }

    const camLambda = screenState === 'title' ? 3.5 : 8.5;
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _desiredCamPos.x, camLambda, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _desiredCamPos.y, camLambda, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _desiredCamPos.z, camLambda, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _lookTarget.x, camLambda, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _lookTarget.y, camLambda, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _lookTarget.z, camLambda, dt);

    // Decaying trauma * trauma rotational/positional micro-shake (never excessive)
    const shakeMag = match.cameraTrauma * match.cameraTrauma * 0.14;
    const shakeX = shakeMag > 0.001 ? Math.sin(this.elapsed * 58) * shakeMag : 0;
    const shakeY = shakeMag > 0.001 ? Math.cos(this.elapsed * 73) * shakeMag * 0.7 : 0;

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook.x, this.camLook.y, this.camLook.z);
  }

  renderFrame(match: MatchState, screenState: GameScreenState, dt: number) {
    if (this.disposed) return;
    this.elapsed += dt;

    if (this.p1Rig) {
      updateFighterRigPose(this.p1Rig, match.p1, match.p2.x, this.elapsed, dt);
    }
    if (this.p2Rig) {
      updateFighterRigPose(this.p2Rig, match.p2, match.p1.x, this.elapsed, dt);
    }

    this.updateParticles(dt);
    this.updateCamera(match, screenState, dt);
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.p1Rig?.dispose();
    this.p2Rig?.dispose();
    this.arenaDisposables.forEach((d) => d.dispose());
    this.sharedAsphaltTex.dispose();
    this.sharedSteelTex.dispose();
    this.wetFloorMaps.dispose();
    this.envTexture.dispose();
    this.weatherMesh.geometry.dispose();
    (this.weatherMesh.material as THREE.Material).dispose();
    this.impactMesh.geometry.dispose();
    (this.impactMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
