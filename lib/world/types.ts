export type AppFlowState =
  | 'splash'
  | 'loading'
  | 'tap_to_start'
  | 'menu'
  | 'match_loading'
  | 'playing'
  | 'paused'
  | 'gameover';

export type MenuTab =
  | 'deploy'
  | 'vault'
  | 'armory'
  | 'backpacks'
  | 'garage'
  | 'pets'
  | 'world'
  | 'maps'
  | 'emotes'
  | 'profile'
  | 'online'
  | 'settings';

export type GraphicsQualityTier = 'auto' | 'low' | 'medium' | 'high' | 'ultra';
export type AppLanguage = 'en' | 'hi' | 'ja' | 'es';
export type BotDifficulty = 'recruit' | 'veteran' | 'nightmare';
export type CameraPerspective = 'tpp' | 'fpp';

export type GameMode = 'solo' | 'coop' | '1v1';

export type MapThemeId = 'tokyo' | 'cyberpunk' | 'jungle' | 'classic' | 'indian';

export type OperatorId = 'kaelen' | 'drax' | 'valkyra' | 'viktor' | 'aether';
export type OperatorSkinId = 'night_ops' | 'desert_recon' | 'urban_ghost';

export type ImplantId = 'neural_reflex' | 'optical_core' | 'subdermal_weave' | 'exo_spine';
export type VisorTintId = 'amber_gold' | 'ice_cyan' | 'crimson_ops' | 'emerald_nvg' | 'obsidian_mirror';

export interface WeaponAttachments {
  muzzle: 'standard' | 'suppressor' | 'compensator';
  optic: 'iron' | 'holo' | 'sniper_8x';
  grip: 'standard' | 'angled' | 'laser';
}

export const DEFAULT_WEAPON_ATTACHMENTS: WeaponAttachments = {
  muzzle: 'compensator',
  optic: 'holo',
  grip: 'angled',
};

export interface ImplantSpec {
  id: ImplantId;
  name: string;
  slot: string;
  bonusLabel: string;
  glowHex: string;
  armorBonus: number;
  speedMult: number;
  recoilMult: number;
  reloadMult: number;
}

export const IMPLANTS: Record<ImplantId, ImplantSpec> = {
  neural_reflex: {
    id: 'neural_reflex',
    name: 'Neural Reflex Core',
    slot: 'CORTEX · SPINE',
    bonusLabel: '+18% Reload & ADS Speed',
    glowHex: '#38bdf8',
    armorBonus: 10,
    speedMult: 1.06,
    recoilMult: 0.92,
    reloadMult: 0.82,
  },
  optical_core: {
    id: 'optical_core',
    name: 'Optical Targeting Rig',
    slot: 'OCULAR · TEMPLE',
    bonusLabel: '-24% Recoil · Crisp Tracking',
    glowHex: '#f59e0b',
    armorBonus: 5,
    speedMult: 1.02,
    recoilMult: 0.76,
    reloadMult: 0.94,
  },
  subdermal_weave: {
    id: 'subdermal_weave',
    name: 'Subdermal Titanium Weave',
    slot: 'TORSO · DERMAL',
    bonusLabel: '+35 Max Ballistic Armor',
    glowHex: '#f43f5e',
    armorBonus: 35,
    speedMult: 0.99,
    recoilMult: 0.95,
    reloadMult: 1.0,
  },
  exo_spine: {
    id: 'exo_spine',
    name: 'Kinetic Exo-Spine',
    slot: 'DORSAL · SERVO',
    bonusLabel: '+14% Sprint & Climb Velocity',
    glowHex: '#10b981',
    armorBonus: 15,
    speedMult: 1.14,
    recoilMult: 0.96,
    reloadMult: 0.95,
  },
};

export const IMPLANT_LIST: ImplantSpec[] = Object.values(IMPLANTS);

export interface VisorTintSpec {
  id: VisorTintId;
  name: string;
  tintHex: string;
  emissiveHex: string;
}

export const VISOR_TINTS: Record<VisorTintId, VisorTintSpec> = {
  amber_gold: { id: 'amber_gold', name: 'Amber Gold', tintHex: '#f59e0b', emissiveHex: '#b45309' },
  ice_cyan: { id: 'ice_cyan', name: 'Ice Cyan', tintHex: '#38bdf8', emissiveHex: '#0284c7' },
  crimson_ops: { id: 'crimson_ops', name: 'Crimson Ops', tintHex: '#f43f5e', emissiveHex: '#be123c' },
  emerald_nvg: { id: 'emerald_nvg', name: 'Emerald NVG', tintHex: '#10b981', emissiveHex: '#047857' },
  obsidian_mirror: { id: 'obsidian_mirror', name: 'Obsidian Mirror', tintHex: '#1e293b', emissiveHex: '#475569' },
};

export const VISOR_TINT_LIST: VisorTintSpec[] = Object.values(VISOR_TINTS);

export type GrenadeId = 'frag_m67' | 'emp_pulse' | 'thermite';
export type BoosterId = 'combat_stim' | 'nano_armor' | 'reflex_overclock';

export interface GrenadeSpec {
  id: GrenadeId;
  name: string;
  tag: string;
  radius: number;
  damage: number;
  fuseSec: number;
  stunSec: number;
  colorHex: string;
  description: string;
}

export const GRENADES: Record<GrenadeId, GrenadeSpec> = {
  frag_m67: {
    id: 'frag_m67',
    name: 'M67 Frag Grenade',
    tag: 'HIGH EXPLOSIVE',
    radius: 11.5,
    damage: 135,
    fuseSec: 1.55,
    stunSec: 0,
    colorHex: '#f97316',
    description: 'Fragmentation blast wave with heavy shrapnel damage and ragdoll knockback.',
  },
  emp_pulse: {
    id: 'emp_pulse',
    name: 'EMP Disruption Orb',
    tag: 'ARC STUN',
    radius: 14.5,
    damage: 65,
    fuseSec: 1.25,
    stunSec: 4.5,
    colorHex: '#38bdf8',
    description: 'Electromagnetic shockwave that stuns enemy combatants for 4.5s and disables sensors.',
  },
  thermite: {
    id: 'thermite',
    name: 'Thermite Incendiary',
    tag: 'SOLAR BURN',
    radius: 10.0,
    damage: 115,
    fuseSec: 1.15,
    stunSec: 1.4,
    colorHex: '#ef4444',
    description: 'High-heat molten thermite charge that pierces heavy armor and scorches targets.',
  },
};

export const GRENADE_LIST: GrenadeSpec[] = Object.values(GRENADES);

export interface BoosterSpec {
  id: BoosterId;
  name: string;
  tag: string;
  healAmount: number;
  armorAmount: number;
  durationSec: number;
  speedMult: number;
  reloadMult: number;
  colorHex: string;
  description: string;
}

export const BOOSTERS: Record<BoosterId, BoosterSpec> = {
  combat_stim: {
    id: 'combat_stim',
    name: 'Combat Adrenaline Stim',
    tag: 'HEAL + SPRINT',
    healAmount: 38,
    armorAmount: 10,
    durationSec: 6.5,
    speedMult: 1.28,
    reloadMult: 0.9,
    colorHex: '#22c55e',
    description: 'Instant +38 HP recovery and 6.5s kinetic sprint overdrive.',
  },
  nano_armor: {
    id: 'nano_armor',
    name: 'Nano-Armor Injector',
    tag: 'BALLISTIC SEAL',
    healAmount: 15,
    armorAmount: 55,
    durationSec: 5.0,
    speedMult: 1.08,
    reloadMult: 0.95,
    colorHex: '#38bdf8',
    description: 'Rapidly seals ballistic plates for +55 armor and +15 HP.',
  },
  reflex_overclock: {
    id: 'reflex_overclock',
    name: 'Reflex Overclock Vial',
    tag: 'FAST RELOAD',
    healAmount: 20,
    armorAmount: 20,
    durationSec: 8.5,
    speedMult: 1.18,
    reloadMult: 0.62,
    colorHex: '#f59e0b',
    description: 'Cuts reload time by 38% and sharpens recoil stability for 8.5s.',
  },
};

export const BOOSTER_LIST: BoosterSpec[] = Object.values(BOOSTERS);

export interface TacticalGearLoadout {
  grenadeId: GrenadeId;
  visorTintId: VisorTintId;
  boosterId: BoosterId;
}

export const DEFAULT_TACTICAL_GEAR: TacticalGearLoadout = {
  grenadeId: 'frag_m67',
  visorTintId: 'ice_cyan',
  boosterId: 'combat_stim',
};

export type WeaponId =
  | 'm4a1'
  | 'ak47'
  | 'scar_h'
  | 'mp5sd'
  | 'vector'
  | 'm24'
  | 'awm'
  | 'm870'
  | 'deagle';
export type WeaponSkinId = 'matte_carbon' | 'desert_cerakote' | 'brushed_titanium';

export type BackpackId = 'none' | 'tactical_pack' | 'carbon_wing' | 'med_rig' | 'hazard_pack';

export interface BackpackSpec {
  id: BackpackId;
  name: string;
  tier: string;
  capacityLabel: string;
  bodyHex: string;
  accentHex: string;
  description: string;
}

export const BACKPACKS: Record<BackpackId, BackpackSpec> = {
  tactical_pack: {
    id: 'tactical_pack',
    name: 'Apex MOLLE Pack',
    tier: 'LEVEL 3',
    capacityLabel: '+45% AMMO & LOOT',
    bodyHex: '#2c3542',
    accentHex: '#e5a93c',
    description: 'Reinforced ballistic nylon rucksack with side canisters, top radio antenna, and modular webbing.',
  },
  carbon_wing: {
    id: 'carbon_wing',
    name: 'Valkyrie Carbon Wing',
    tier: 'MYTHIC',
    capacityLabel: '+50% AERO DROP',
    bodyHex: '#181e28',
    accentHex: '#38bdf8',
    description: 'Sculpted aerodynamic carbon-fiber hard-shell pack with twin micro-thruster vents and cyan status strip.',
  },
  med_rig: {
    id: 'med_rig',
    name: 'Aegis Field Med-Rig',
    tier: 'TACTICAL',
    capacityLabel: '+35% STIM SLOTS',
    bodyHex: '#36414d',
    accentHex: '#10b981',
    description: 'Armored trauma pack featuring twin pressurized bio-vials, quick-release straps, and emerald beacon.',
  },
  hazard_pack: {
    id: 'hazard_pack',
    name: 'Obsidian Breach Pack',
    tier: 'HEAVY',
    capacityLabel: '+40% BLAST RIG',
    bodyHex: '#2a2625',
    accentHex: '#f97316',
    description: 'Heavy explosive-ordnance carrier with dual blast-plate cells and copper-amber warning trim.',
  },
  none: {
    id: 'none',
    name: 'No Backpack',
    tier: 'LIGHT',
    capacityLabel: 'MINIMAL PROFILE',
    bodyHex: '#334155',
    accentHex: '#94a3b8',
    description: 'Deploy sleek without an external back rig.',
  },
};

export const BACKPACK_LIST: BackpackSpec[] = [
  BACKPACKS.tactical_pack,
  BACKPACKS.carbon_wing,
  BACKPACKS.med_rig,
  BACKPACKS.hazard_pack,
  BACKPACKS.none,
];

export type VehicleId = 'raptor' | 'interceptor' | 'phantom_bike' | 'apex_buggy' | 'vanguard_sedan';
export type VehicleSkinId = 'obsidian' | 'sandstorm' | 'arctic_steel';

export type EmoteId =
  | 'none'
  | 'party'
  | 'flex'
  | 'victory'
  | 'sigma'
  | 'celebrate'
  | 'dance'
  | 'salute'
  | 'laugh'
  | 'shadowbox';

export type DropZoneId =
  | 'valkyrie_village'
  | 'coastal_highway'
  | 'iron_barracks'
  | 'harbor_airstrip';

export type PlayerPhase = 'plane' | 'skydive' | 'parachute' | 'ground' | 'driving';

export interface HudLayoutConfig {
  joystickX: number;
  joystickY: number;
  joystickScale: number;
  combatX: number;
  combatY: number;
  combatScale: number;
  minimapScale: number;
}

export const DEFAULT_HUD_LAYOUT: HudLayoutConfig = {
  joystickX: 0,
  joystickY: 0,
  joystickScale: 1.0,
  combatX: 0,
  combatY: 0,
  combatScale: 1.0,
  minimapScale: 1.0,
};

export type TimeOfDayMode = 'day' | 'night';

export interface GameSettings {
  sensitivity: number;
  fovBase: number;
  bloodIntensity: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  highContrastScope: boolean;
  showDamageNumbers: boolean;
  mobileTouchControls: 'auto' | 'always' | 'off';
  graphicsQuality: GraphicsQualityTier;
  language: AppLanguage;
  showFpsCounter: boolean;
  showDebugOverlay: boolean;
  aimAssist: boolean;
  gyroAim: boolean;
  botDifficulty: BotDifficulty;
  cameraMode: CameraPerspective;
  timeOfDay: TimeOfDayMode;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  fovBase: 60,
  bloodIntensity: 1.0,
  masterVolume: 0.45,
  musicVolume: 0.35,
  sfxVolume: 0.7,
  voiceVolume: 0.75,
  highContrastScope: false,
  showDamageNumbers: true,
  mobileTouchControls: 'auto',
  graphicsQuality: 'auto',
  language: 'en',
  showFpsCounter: false,
  showDebugOverlay: false,
  aimAssist: true,
  gyroAim: false,
  botDifficulty: 'veteran',
  cameraMode: 'tpp',
  timeOfDay: 'day',
};

export type PetCategory = 'animal' | 'fantasy' | 'none';

export type PetId =
  | 'none'
  | 'dragon'
  | 'phoenix'
  | 'lion'
  | 'kappa'
  | 'snake'
  | 'butterfly'
  | 'eagle';

export interface PetSpec {
  id: PetId;
  category: PetCategory;
  name: string;
  species: string;
  sizeLabel: string;
  accentHex: string;
  perk: string;
  description: string;
}

export const PETS: Record<PetId, PetSpec> = {
  dragon: {
    id: 'dragon',
    category: 'fantasy',
    name: 'Ember Drake',
    species: 'Armored Dragon',
    sizeLabel: 'MEDIUM · 52 CM',
    accentHex: '#10b981',
    perk: 'Wingbeat Scout',
    description: 'Armored emerald-bronze dragon with articulated veined leather wings, dorsal crest spines, and spade tail.',
  },
  phoenix: {
    id: 'phoenix',
    category: 'animal',
    name: 'Solar Chick',
    species: 'Feathered Chick',
    sizeLabel: 'SMALL · 42 CM',
    accentHex: '#f59e0b',
    perk: 'Feather Glide',
    description: 'Realistic downy golden-amber chick sculpted with layered wing feathers, crest tuft, fine beak, and clawed toes.',
  },
  lion: {
    id: 'lion',
    category: 'animal',
    name: 'Atlas Lion',
    species: 'Adult Lion',
    sizeLabel: 'LARGE · 68 CM',
    accentHex: '#d97706',
    perk: 'Apex Roar',
    description: 'Realistic adult male lion with thick multi-layered dark chestnut mane, muscular shoulders, broad snout, and tufted tail.',
  },
  kappa: {
    id: 'kappa',
    category: 'fantasy',
    name: 'River Kappa',
    species: 'Japanese River Spirit',
    sizeLabel: 'MEDIUM · 56 CM',
    accentHex: '#06b6d4',
    perk: 'Tide Blessing',
    description: 'Authentic olive-jade Japanese river kappa featuring a sculpted hexagonal carapace shell, water dish crown, beak, and webbed feet.',
  },
  snake: {
    id: 'snake',
    category: 'animal',
    name: 'King Cobra',
    species: 'Hooded Cobra',
    sizeLabel: 'MEDIUM · 66 CM',
    accentHex: '#d4a246',
    perk: 'Venom Sense',
    description: 'Sculpted spectacled king cobra with a flared banded hood, dorsal eye-spot markings, tapered coils, ivory fangs, and flicking forked tongue.',
  },
  butterfly: {
    id: 'butterfly',
    category: 'fantasy',
    name: 'Morpho Butterfly',
    species: 'Iridescent Wings',
    sizeLabel: 'HOVER · 54 CM',
    accentHex: '#38bdf8',
    perk: 'Drift Aura',
    description: 'Scalloped blue morpho butterfly featuring iridescent veined dorsal wings, pearlescent edge spots, bark-brown eyespot undersides, and curved antennae.',
  },
  eagle: {
    id: 'eagle',
    category: 'animal',
    name: 'Golden Eagle',
    species: 'Apex Raptor',
    sizeLabel: 'SOAR · 84 CM',
    accentHex: '#eab308',
    perk: 'Sky Recon',
    description: 'Majestic soaring golden eagle with layered covert and slotted primary flight feathers, golden hackle nape, hooked beak, and black talons.',
  },
  none: {
    id: 'none',
    category: 'none',
    name: 'Solo Stance',
    species: 'No Companion',
    sizeLabel: 'OFF',
    accentHex: '#64748b',
    perk: 'Stealth Only',
    description: 'Deploy without a companion pet beside your operator.',
  },
};

export const PET_LIST: PetSpec[] = [
  PETS.dragon,
  PETS.lion,
  PETS.eagle,
  PETS.phoenix,
  PETS.snake,
  PETS.kappa,
  PETS.butterfly,
];

export interface EmoteSpec {
  id: EmoteId;
  name: string;
  tag: string;
  keyHint: string;
  description: string;
}

export const EMOTE_LIST: EmoteSpec[] = [
  { id: 'party', name: 'Party', tag: 'HYPE', keyHint: '1', description: '126 BPM rhythmic celebratory groove.' },
  { id: 'celebrate', name: 'Show-off', tag: 'SWAGGER', keyHint: '2', description: 'Crowd-rousing championship taunt and spin.' },
  { id: 'victory', name: 'Champion', tag: 'VICTORY', keyHint: '3', description: 'Triumphant weapon raise & skyward victory surge.' },
  { id: 'sigma', name: 'Sigma', tag: 'ALPHA', keyHint: '4', description: 'Steely chin-up arms-crossed alpha dominance.' },
  { id: 'dance', name: 'Dance', tag: 'GROOVE', keyHint: '5', description: 'Fluid step-kick freestyle dance routine.' },
  { id: 'salute', name: 'Salute', tag: 'HONOR', keyHint: '6', description: 'Crisp Tier-1 operative tactical salute.' },
  { id: 'laugh', name: 'Laugh', tag: 'TAUNT', keyHint: '7', description: 'Confident head-back battlefield laugh.' },
  { id: 'flex', name: 'Flex', tag: 'POWER', keyHint: '8', description: 'Double-bicep powerhouse muscle flex.' },
];

export interface MapThemeSpec {
  id: MapThemeId;
  name: string;
  subtitle: string;
  region: string;
  atmosphere: string;
  description: string;
  loadingImage: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  sunElevation: number;
  sunAzimuth: number;
  interiorAmbientHex: string;
  interiorLampHex: string;
  hasStars?: boolean;
  auroraEnabled?: boolean;
  hasBurningFires?: boolean;
  hasInteriorDiyas?: boolean;
  hasShopLights?: boolean;
  terrainTint: string;
  roadHex: string;
  roadDashHex: string;
  buildingPalette: [string, string, string];
  roofHex: string;
  trimHex: string;
  accentHex: string;
  treeTrunkHex: string;
  treeFoliageA: string;
  treeFoliageB: string;
  rockHex: string;
  rainIntensity: number;
  wetness: number;
  landmarkStyle: 'tokyo_rain' | 'cyber_2099' | 'dense_jungle' | 'classic_citadel' | 'indian_heritage';
}

export const MAP_THEMES: Record<MapThemeId, MapThemeSpec> = {
  tokyo: {
    id: 'tokyo',
    name: 'Tokyo Rainy Night',
    subtitle: 'SHINJUKU METROPOLIS',
    region: 'SHINJUKU WARD · JAPAN',
    atmosphere: 'Balanced Urban Atmosphere · Crisp Daylight or Moonlit Rain',
    description:
      'Detailed Shinjuku urban district with wide avenues, wet-asphalt reflections, traditional torii avenues, and enterable 2-story apartments in crisp Day or evenly lit Night mode.',
    loadingImage: '/images/map_tokyo_rain.jpg',
    skyTop: '#2a5a9e',
    skyMid: '#689cd2',
    skyHorizon: '#c9dff2',
    fogColor: '#9ebad6',
    fogDensity: 0.0012,
    sunColor: '#fff6e6',
    sunIntensity: 2.55,
    hemiSky: '#d9ecff',
    hemiGround: '#5d6b7a',
    hemiIntensity: 1.65,
    rimColor: '#c4ddff',
    rimIntensity: 0.85,
    exposure: 1.08,
    bloomStrength: 0.14,
    bloomThreshold: 0.94,
    sunElevation: 0.68,
    sunAzimuth: 0.75,
    interiorAmbientHex: '#46546a',
    interiorLampHex: '#ffe3b3',
    hasStars: false,
    hasShopLights: true,
    terrainTint: '#667382',
    roadHex: '#3c4554',
    roadDashHex: '#f1f5f9',
    buildingPalette: ['#7c8899', '#677487', '#94a0b2'],
    roofHex: '#3a4452',
    trimHex: '#515e70',
    accentHex: '#38bdf8',
    treeTrunkHex: '#4d3a2c',
    treeFoliageA: '#e09bb3',
    treeFoliageB: '#f0bccd',
    rockHex: '#6b7785',
    rainIntensity: 0.35,
    wetness: 0.52,
    landmarkStyle: 'tokyo_rain',
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk 2099',
    subtitle: 'NEO-SECTOR METROPOLIS',
    region: 'NEO-SECTOR 2099 · SKY-BRIDGES',
    atmosphere: 'Modern Megacity · Clean Daylight Steel or Crisp Night Skyline',
    description:
      'High-density 2099 metropolis featuring titanium sky-bridges, sleek architectural towers, broad boulevards, and full-visibility combat in Day and Night modes.',
    loadingImage: '/images/map_cyberpunk_2099.jpg',
    skyTop: '#2c5985',
    skyMid: '#6e9ec2',
    skyHorizon: '#cfe2f0',
    fogColor: '#a6c0d4',
    fogDensity: 0.0012,
    sunColor: '#fff4e0',
    sunIntensity: 2.5,
    hemiSky: '#d8eefc',
    hemiGround: '#596370',
    hemiIntensity: 1.6,
    rimColor: '#bae6fd',
    rimIntensity: 0.82,
    exposure: 1.08,
    bloomStrength: 0.14,
    bloomThreshold: 0.94,
    sunElevation: 0.64,
    sunAzimuth: -0.65,
    interiorAmbientHex: '#434c5e',
    interiorLampHex: '#dff6ff',
    hasStars: false,
    terrainTint: '#626d7a',
    roadHex: '#38404d',
    roadDashHex: '#e2e8f0',
    buildingPalette: ['#6c788a', '#596578', '#818fa3'],
    roofHex: '#353e4d',
    trimHex: '#38bdf8',
    accentHex: '#0ea5e9',
    treeTrunkHex: '#483b32',
    treeFoliageA: '#3b7a6a',
    treeFoliageB: '#539c88',
    rockHex: '#6c7582',
    rainIntensity: 0.0,
    wetness: 0.25,
    landmarkStyle: 'cyber_2099',
  },
  jungle: {
    id: 'jungle',
    name: 'Dense Jungle',
    subtitle: 'EMERALD CANOPY RUINS',
    region: 'EMERALD CANOPY · TEMPLE BASIN',
    atmosphere: 'Lush Tropical Basin · Sunlit Canopy or Clear Moonlit Ruins',
    description:
      'Expansive emerald jungle valley with sunlit temple ruins, rich multi-branch canopy cover, boulder climbs, and crystal-clear visibility across the basin.',
    loadingImage: '/images/map_dense_jungle.jpg',
    skyTop: '#246da8',
    skyMid: '#6cb3db',
    skyHorizon: '#d7edf5',
    fogColor: '#a8ced9',
    fogDensity: 0.0011,
    sunColor: '#fff6de',
    sunIntensity: 2.65,
    hemiSky: '#ddf4ff',
    hemiGround: '#4a6648',
    hemiIntensity: 1.68,
    rimColor: '#d9f2e6',
    rimIntensity: 0.85,
    exposure: 1.08,
    bloomStrength: 0.12,
    bloomThreshold: 0.95,
    sunElevation: 0.72,
    sunAzimuth: 1.1,
    interiorAmbientHex: '#495c54',
    interiorLampHex: '#ffebbf',
    hasStars: false,
    auroraEnabled: false,
    terrainTint: '#598055',
    roadHex: '#59584d',
    roadDashHex: '#e8e4d5',
    buildingPalette: ['#878d82', '#747c71', '#9ba194'],
    roofHex: '#49574a',
    trimHex: '#5f6f5f',
    accentHex: '#10b981',
    treeTrunkHex: '#594230',
    treeFoliageA: '#2f7a44',
    treeFoliageB: '#4c9c58',
    rockHex: '#76827c',
    rainIntensity: 0.0,
    wetness: 0.2,
    landmarkStyle: 'dense_jungle',
  },
  classic: {
    id: 'classic',
    name: 'World War Classic (Scrandall)',
    subtitle: 'FORTIFIED FRONT · EUROPEAN SECTOR',
    region: 'SCRANDALL FRONT · EUROPEAN SECTOR',
    atmosphere: 'Clear Daylight Frontline or Moonlit Tactical Raid',
    description:
      'Classic fortified European frontline with clear daylight visibility, concrete bunkers, sandbag trench lines, open fields, and multi-story command houses.',
    loadingImage: '/images/map_classic_scrandall.jpg',
    skyTop: '#3c678a',
    skyMid: '#80a6c2',
    skyHorizon: '#d9e3e8',
    fogColor: '#b5c2c7',
    fogDensity: 0.0012,
    sunColor: '#fff2d6',
    sunIntensity: 2.6,
    hemiSky: '#dce8f0',
    hemiGround: '#636658',
    hemiIntensity: 1.62,
    rimColor: '#f5e2c4',
    rimIntensity: 0.85,
    exposure: 1.06,
    bloomStrength: 0.12,
    bloomThreshold: 0.95,
    sunElevation: 0.56,
    sunAzimuth: 0.52,
    interiorAmbientHex: '#525750',
    interiorLampHex: '#ffdca8',
    hasBurningFires: false,
    terrainTint: '#7a826f',
    roadHex: '#52544e',
    roadDashHex: '#e2dfd0',
    buildingPalette: ['#9e9d93', '#8c8c82', '#b0aea4'],
    roofHex: '#695346',
    trimHex: '#64665e',
    accentHex: '#ea580c',
    treeTrunkHex: '#544335',
    treeFoliageA: '#4a6b48',
    treeFoliageB: '#62875e',
    rockHex: '#84877e',
    rainIntensity: 0.0,
    wetness: 0.14,
    landmarkStyle: 'classic_citadel',
  },
  indian: {
    id: 'indian',
    name: 'Indian Heritage',
    subtitle: 'SANDSTONE PALACE FORT',
    region: 'RAJASTHAN · HERITAGE FORT',
    atmosphere: 'Warm Bright Sunlight or Clear Starlit Sandstone Fort',
    description:
      'Grand sandstone heritage palace bathed in clear warm sunlight with carved courtyards, golden chhatri domes, wide avenues, and crisp architectural depth.',
    loadingImage: '/images/map_indian_heritage.jpg',
    skyTop: '#2c68a6',
    skyMid: '#7cb2d9',
    skyHorizon: '#f2dec2',
    fogColor: '#d9c6ad',
    fogDensity: 0.0011,
    sunColor: '#fff1d1',
    sunIntensity: 2.75,
    hemiSky: '#fff0d9',
    hemiGround: '#8c694b',
    hemiIntensity: 1.65,
    rimColor: '#ffe0b3',
    rimIntensity: 0.88,
    exposure: 1.08,
    bloomStrength: 0.14,
    bloomThreshold: 0.95,
    sunElevation: 0.58,
    sunAzimuth: -0.92,
    interiorAmbientHex: '#695140',
    interiorLampHex: '#ffe1a8',
    hasInteriorDiyas: true,
    terrainTint: '#c9a983',
    roadHex: '#736355',
    roadDashHex: '#f5d28c',
    buildingPalette: ['#d99f7c', '#e3b58a', '#cc8c6e'],
    roofHex: '#854e39',
    trimHex: '#a86b4d',
    accentHex: '#f59e0b',
    treeTrunkHex: '#5e422e',
    treeFoliageA: '#3e7339',
    treeFoliageB: '#5c9449',
    rockHex: '#b0896b',
    rainIntensity: 0.0,
    wetness: 0.1,
    landmarkStyle: 'indian_heritage',
  },
};

export const MAP_THEME_LIST: MapThemeSpec[] = Object.values(MAP_THEMES);

export interface DropZoneSpec {
  id: DropZoneId;
  name: string;
  sector: string;
  threat: 'HIGH' | 'EXTREME' | 'TACTICAL';
  description: string;
  lat: number;
  lng: number;
  worldX: number;
  worldZ: number;
}

export const DROP_ZONES: Record<DropZoneId, DropZoneSpec> = {
  valkyrie_village: {
    id: 'valkyrie_village',
    name: 'Central Plaza',
    sector: 'SECTOR A-1 · 2-STORY DISTRICT',
    threat: 'HIGH',
    description: '2-story enterable buildings, stairways, climbable boulders & armored convoy.',
    lat: 36.2704,
    lng: -121.8081,
    worldX: 0,
    worldZ: 18,
  },
  coastal_highway: {
    id: 'coastal_highway',
    name: 'North Corridor',
    sector: 'SECTOR B-4 · EXPRESSWAY',
    threat: 'TACTICAL',
    description: 'High-speed boulevard flanked by 2-story safe-houses, ambush rocks & Interceptor GT.',
    lat: 36.2892,
    lng: -121.8295,
    worldX: 0,
    worldZ: -95,
  },
  iron_barracks: {
    id: 'iron_barracks',
    name: 'East Fortress',
    sector: 'SECTOR C-2 · GARRISON',
    threat: 'EXTREME',
    description: 'Fortified 2-story barracks interiors, sniper ridge & dense mercenary squads.',
    lat: 36.2615,
    lng: -121.7842,
    worldX: 88,
    worldZ: -26,
  },
  harbor_airstrip: {
    id: 'harbor_airstrip',
    name: 'West Hangar',
    sector: 'SECTOR D-7 · LOGISTICS',
    threat: 'HIGH',
    description: 'Open hangar warehouse, container maze & rapid vehicle extraction avenue.',
    lat: 36.2548,
    lng: -121.8364,
    worldX: -92,
    worldZ: 48,
  },
};

export const DROP_ZONE_LIST: DropZoneSpec[] = Object.values(DROP_ZONES);

export interface SpecialMoveSpec {
  name: string;
  tag: string;
  description: string;
  cooldown: number;
  radius: number;
  damage: number;
  colorHex: string;
  armorGrant?: number;
  speedBoostSec?: number;
}

export interface OperatorSpec {
  id: OperatorId;
  callsign: string;
  firstName: string;
  fullName: string;
  archetypeLabel: string;
  role: string;
  origin: string;
  bio: string;
  specialMove: SpecialMoveSpec;
  stats: {
    armor: number;
    mobility: number;
    precision: number;
    tactics: number;
  };
  visual: {
    archetype: 'long_hair_warrior' | 'horned_bruiser' | 'female_striker' | 'biomech_exo' | 'arcane_mystic';
    skinHex: string;
    subsurfaceHex: string;
    lipHex: string;
    irisHex: string;
    hairHex: string;
    accentGlowHex: string;
    beardStyle: 'clean' | 'rugged_stubble' | 'light_stubble' | 'full_trimmed';
    heightScale: number;
    buildScale: number;
    femaleProportions?: boolean;
  };
}

export interface OperatorSkinSpec {
  id: OperatorSkinId;
  name: string;
  jacketHex: string;
  vestHex: string;
  pantsHex: string;
  accentHex: string;
  helmet: boolean;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: string;
  caliber: string;
  damage: number;
  headshotMult: number;
  fireRate: number;
  automatic: boolean;
  magSize: number;
  reserveMax: number;
  reloadTime: number;
  range: number;
  pellets: number;
  spreadHip: number;
  spreadAds: number;
  recoilKick: number;
  scopeType: 'holo' | 'acog' | 'sniper';
  scopeZooms: number[];
  sprayPattern: Array<[number, number]>;
}

export interface WeaponSkinSpec {
  id: WeaponSkinId;
  name: string;
  bodyHex: string;
  accentHex: string;
  roughness: number;
  metalness: number;
}

export interface VehicleSpec {
  id: VehicleId;
  kind: 'car' | 'bike';
  name: string;
  category: string;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  armor: number;
  length: number;
  width: number;
}

export interface VehicleSkinSpec {
  id: VehicleSkinId;
  name: string;
  bodyHex: string;
  trimHex: string;
  clearcoat: number;
}

export const OPERATORS: Record<OperatorId, OperatorSpec> = {
  kaelen: {
    id: 'kaelen',
    callsign: 'RONIN-01',
    firstName: 'Kaelen',
    fullName: 'Kaelen Hayabusa',
    archetypeLabel: 'LONG-HAIR WARRIOR',
    role: 'Kinetic Blade & Rifle Duelist',
    origin: 'Kyoto, Japan',
    bio: 'Flowing silver-streaked hair and layered storm-weave trench armor. Built for high-tempo rooftop flanking, acrobatic rock climbs, and devastating shockwave breaches.',
    specialMove: {
      name: 'Tempest Surge',
      tag: 'KINETIC PULSE',
      description: 'Releases a 15m cyclonic shockwave that blasts enemies backward and supercharges sprint speed.',
      cooldown: 14,
      radius: 15,
      damage: 85,
      colorHex: '#38bdf8',
      speedBoostSec: 4.5,
    },
    stats: { armor: 86, mobility: 96, precision: 93, tactics: 91 },
    visual: {
      archetype: 'long_hair_warrior',
      skinHex: '#d8ae8d',
      subsurfaceHex: '#eba988',
      lipHex: '#9e5f58',
      irisHex: '#38bdf8',
      hairHex: '#d8dee8',
      accentGlowHex: '#38bdf8',
      beardStyle: 'clean',
      heightScale: 1.03,
      buildScale: 1.0,
    },
  },
  drax: {
    id: 'drax',
    callsign: 'ONIX-07',
    firstName: 'Drax',
    fullName: 'Draxen Volkov',
    archetypeLabel: 'HORNED HEAVY BRUISER',
    role: 'Obsidian Juggernaut',
    origin: 'Urals Foundry',
    bio: 'Towering close-quarters titan crowned with curved obsidian cranial horns, spiked shoulder pauldrons, and molten-vented breach plate engineered to shatter fortified squads.',
    specialMove: {
      name: 'Infernal Breach',
      tag: 'SEISMIC SLAM',
      description: 'Triggers a 16m molten seismic shockwave that deals lethal blast damage and launches hostiles.',
      cooldown: 16,
      radius: 16,
      damage: 115,
      colorHex: '#f97316',
      armorGrant: 30,
    },
    stats: { armor: 99, mobility: 78, precision: 84, tactics: 88 },
    visual: {
      archetype: 'horned_bruiser',
      skinHex: '#8a624f',
      subsurfaceHex: '#b56e52',
      lipHex: '#5e3830',
      irisHex: '#ff5e1a',
      hairHex: '#181414',
      accentGlowHex: '#f97316',
      beardStyle: 'rugged_stubble',
      heightScale: 1.11,
      buildScale: 1.17,
    },
  },
  valkyra: {
    id: 'valkyra',
    callsign: 'VALKYRA-04',
    firstName: 'Valkyra',
    fullName: 'Valkyra Solis',
    archetypeLabel: 'ATHLETIC FEMALE STRIKER',
    role: 'Recon Marksman & Acrobat',
    origin: 'Prague, CZ',
    bio: 'Sculpted athletic female operative with wind-swept articulated high ponytail, contoured stealth flight suit, and razor-sharp optical precision across urban rooftops.',
    specialMove: {
      name: 'Phantom Overdrive',
      tag: 'PREDATOR SURGE',
      description: 'Emits a 14m sonic concussive flash, restores 35 armor, and grants hyper-agile combat speed.',
      cooldown: 13,
      radius: 14,
      damage: 78,
      colorHex: '#f43f5e',
      armorGrant: 35,
      speedBoostSec: 5.0,
    },
    stats: { armor: 80, mobility: 98, precision: 98, tactics: 94 },
    visual: {
      archetype: 'female_striker',
      skinHex: '#e0b79b',
      subsurfaceHex: '#f2b89d',
      lipHex: '#b86868',
      irisHex: '#50a8b8',
      hairHex: '#2a1b14',
      accentGlowHex: '#f43f5e',
      beardStyle: 'clean',
      heightScale: 0.97,
      buildScale: 0.90,
      femaleProportions: true,
    },
  },
  viktor: {
    id: 'viktor',
    callsign: 'AEGIS-09',
    firstName: 'Viktor',
    fullName: 'Viktor Kestrel',
    archetypeLabel: 'BIOMECHANICAL EXOSUIT',
    role: 'Cybernetic Vanguard',
    origin: 'Neo-Zurich',
    bio: 'Fusion of human combat reflexes and titanium exoskeleton: glowing cyan chest reactor core, hydraulic forearm pistons, and articulated cybernetic jaw guard.',
    specialMove: {
      name: 'Aegis Overcharge',
      tag: 'EMP REACTOR',
      description: 'Discharges an 18m electromagnetic pulse from the chest reactor, shattering enemies and recharging 50 armor.',
      cooldown: 15,
      radius: 18,
      damage: 95,
      colorHex: '#22d3ee',
      armorGrant: 50,
    },
    stats: { armor: 96, mobility: 86, precision: 92, tactics: 95 },
    visual: {
      archetype: 'biomech_exo',
      skinHex: '#c9a084',
      subsurfaceHex: '#dca082',
      lipHex: '#8d5b54',
      irisHex: '#22d3ee',
      hairHex: '#2b303a',
      accentGlowHex: '#22d3ee',
      beardStyle: 'light_stubble',
      heightScale: 1.07,
      buildScale: 1.09,
    },
  },
  aether: {
    id: 'aether',
    callsign: 'AETHER-12',
    firstName: 'Aether',
    fullName: 'Aetheris Vane',
    archetypeLabel: 'MYSTICAL ARCANE OPERATIVE',
    role: 'Astral Rift Tactician',
    origin: 'Jaipur / Aethelgard',
    bio: 'Enigmatic operative flanked by twin levitating gilded runic halos, flowing obsidian-gold ceremonial coat tails, and luminous violet irises attuned to battlefield ley energy.',
    specialMove: {
      name: 'Astral Nova',
      tag: 'ARCANE RIFT',
      description: 'Detonates a 19m gilded violet singularity ring that annihilates surrounding hostiles and restores 40 armor.',
      cooldown: 16,
      radius: 19,
      damage: 105,
      colorHex: '#a855f7',
      armorGrant: 40,
      speedBoostSec: 3.5,
    },
    stats: { armor: 88, mobility: 92, precision: 95, tactics: 99 },
    visual: {
      archetype: 'arcane_mystic',
      skinHex: '#cfa384',
      subsurfaceHex: '#e3a788',
      lipHex: '#945b58',
      irisHex: '#c084fc',
      hairHex: '#181424',
      accentGlowHex: '#a855f7',
      beardStyle: 'clean',
      heightScale: 1.04,
      buildScale: 0.98,
    },
  },
};

export const OPERATOR_LIST: OperatorSpec[] = Object.values(OPERATORS);

export const OPERATOR_SKINS: Record<OperatorSkinId, OperatorSkinSpec> = {
  night_ops: {
    id: 'night_ops',
    name: 'Obsidian Spec',
    jacketHex: '#313c4d',
    vestHex: '#222b38',
    pantsHex: '#293342',
    accentHex: '#e5a93c',
    helmet: false,
  },
  desert_recon: {
    id: 'desert_recon',
    name: 'Sandstorm Gold',
    jacketHex: '#7d6e56',
    vestHex: '#4a4132',
    pantsHex: '#635744',
    accentHex: '#f5b841',
    helmet: false,
  },
  urban_ghost: {
    id: 'urban_ghost',
    name: 'Arctic Titanium',
    jacketHex: '#3e4854',
    vestHex: '#212730',
    pantsHex: '#2c333d',
    accentHex: '#38bdf8',
    helmet: false,
  },
};

export const OPERATOR_SKIN_LIST: OperatorSkinSpec[] = Object.values(OPERATOR_SKINS);

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  m4a1: {
    id: 'm4a1',
    name: 'M4A1 Sovereign',
    category: 'Assault Rifle',
    caliber: '5.56x45mm NATO',
    damage: 38,
    headshotMult: 2.2,
    fireRate: 9.5,
    automatic: true,
    magSize: 30,
    reserveMax: 210,
    reloadTime: 1.75,
    range: 260,
    pellets: 1,
    spreadHip: 0.018,
    spreadAds: 0.0032,
    recoilKick: 0.014,
    scopeType: 'acog',
    scopeZooms: [2.0, 3.5, 4.5],
    sprayPattern: [
      [0.0, 0.011],
      [0.003, 0.012],
      [-0.004, 0.013],
      [0.005, 0.012],
      [0.006, 0.011],
      [-0.006, 0.011],
      [-0.008, 0.010],
      [0.005, 0.010],
    ],
  },
  mp5sd: {
    id: 'mp5sd',
    name: 'MP5SD Phantom',
    category: 'Tactical SMG',
    caliber: '9x19mm Subsonic',
    damage: 28,
    headshotMult: 1.95,
    fireRate: 13.0,
    automatic: true,
    magSize: 34,
    reserveMax: 238,
    reloadTime: 1.45,
    range: 165,
    pellets: 1,
    spreadHip: 0.022,
    spreadAds: 0.0055,
    recoilKick: 0.009,
    scopeType: 'holo',
    scopeZooms: [1.4, 2.2],
    sprayPattern: [
      [0.0, 0.008],
      [-0.003, 0.008],
      [0.004, 0.009],
      [0.005, 0.008],
      [-0.006, 0.008],
      [-0.004, 0.007],
    ],
  },
  m24: {
    id: 'm24',
    name: 'M24 Valkyrie',
    category: 'Bolt-Action Sniper',
    caliber: '7.62x51mm Match',
    damage: 105,
    headshotMult: 2.5,
    fireRate: 1.05,
    automatic: false,
    magSize: 6,
    reserveMax: 54,
    reloadTime: 2.25,
    range: 380,
    pellets: 1,
    spreadHip: 0.036,
    spreadAds: 0.0005,
    recoilKick: 0.044,
    scopeType: 'sniper',
    scopeZooms: [2.5, 4.5, 8.0],
    sprayPattern: [
      [0.001, 0.042],
      [-0.001, 0.042],
    ],
  },
  m870: {
    id: 'm870',
    name: 'M870 Breacher',
    category: 'Combat Shotgun',
    caliber: '12-Gauge Buckshot',
    damage: 24,
    headshotMult: 1.75,
    fireRate: 1.5,
    automatic: false,
    magSize: 8,
    reserveMax: 56,
    reloadTime: 1.95,
    range: 85,
    pellets: 8,
    spreadHip: 0.062,
    spreadAds: 0.038,
    recoilKick: 0.042,
    scopeType: 'holo',
    scopeZooms: [1.3, 2.0],
    sprayPattern: [
      [0.0, 0.038],
      [0.004, 0.040],
      [-0.004, 0.038],
    ],
  },
  deagle: {
    id: 'deagle',
    name: '.50 Sovereign Eagle',
    category: 'Heavy Sidearm',
    caliber: '.50 Action Express',
    damage: 58,
    headshotMult: 2.4,
    fireRate: 3.4,
    automatic: false,
    magSize: 8,
    reserveMax: 72,
    reloadTime: 1.35,
    range: 145,
    pellets: 1,
    spreadHip: 0.022,
    spreadAds: 0.0045,
    recoilKick: 0.028,
    scopeType: 'holo',
    scopeZooms: [1.3, 2.0],
    sprayPattern: [
      [0.0, 0.024],
      [0.004, 0.026],
      [-0.004, 0.026],
    ],
  },
  ak47: {
    id: 'ak47',
    name: 'AK-47V Warlord',
    category: 'Assault Rifle',
    caliber: '7.62x39mm Heavy',
    damage: 46,
    headshotMult: 2.25,
    fireRate: 7.4,
    automatic: true,
    magSize: 30,
    reserveMax: 180,
    reloadTime: 1.95,
    range: 250,
    pellets: 1,
    spreadHip: 0.022,
    spreadAds: 0.0044,
    recoilKick: 0.020,
    scopeType: 'acog',
    scopeZooms: [1.8, 3.0, 4.0],
    sprayPattern: [
      [0.0, 0.015],
      [0.005, 0.016],
      [-0.006, 0.017],
      [0.008, 0.016],
      [0.009, 0.014],
      [-0.010, 0.014],
      [-0.011, 0.013],
      [0.007, 0.013],
    ],
  },
  scar_h: {
    id: 'scar_h',
    name: 'SCAR-H Mark 17',
    category: 'Battle Rifle',
    caliber: '7.62x51mm NATO',
    damage: 56,
    headshotMult: 2.3,
    fireRate: 6.2,
    automatic: true,
    magSize: 20,
    reserveMax: 140,
    reloadTime: 2.05,
    range: 310,
    pellets: 1,
    spreadHip: 0.020,
    spreadAds: 0.0024,
    recoilKick: 0.022,
    scopeType: 'acog',
    scopeZooms: [2.0, 3.5, 5.0],
    sprayPattern: [
      [0.0, 0.014],
      [0.003, 0.015],
      [-0.004, 0.016],
      [0.004, 0.015],
      [-0.005, 0.014],
      [0.004, 0.014],
    ],
  },
  vector: {
    id: 'vector',
    name: 'KRISS Vector .45',
    category: 'Tactical SMG',
    caliber: '.45 ACP Super V',
    damage: 24,
    headshotMult: 1.9,
    fireRate: 16.5,
    automatic: true,
    magSize: 33,
    reserveMax: 264,
    reloadTime: 1.5,
    range: 140,
    pellets: 1,
    spreadHip: 0.020,
    spreadAds: 0.0062,
    recoilKick: 0.0065,
    scopeType: 'holo',
    scopeZooms: [1.3, 2.0],
    sprayPattern: [
      [0.0, 0.006],
      [0.003, 0.006],
      [-0.003, 0.007],
      [0.004, 0.006],
      [-0.004, 0.006],
      [0.002, 0.006],
    ],
  },
  awm: {
    id: 'awm',
    name: 'AWM Zenith .338',
    category: 'Heavy Sniper',
    caliber: '.338 Lapua Magnum',
    damage: 132,
    headshotMult: 2.6,
    fireRate: 0.85,
    automatic: false,
    magSize: 5,
    reserveMax: 35,
    reloadTime: 2.65,
    range: 460,
    pellets: 1,
    spreadHip: 0.044,
    spreadAds: 0.0003,
    recoilKick: 0.056,
    scopeType: 'sniper',
    scopeZooms: [4.0, 8.0, 12.0],
    sprayPattern: [
      [0.0, 0.052],
      [0.001, 0.052],
    ],
  },
};

export const WEAPON_LIST: WeaponSpec[] = Object.values(WEAPONS);

export const WEAPON_SKINS: Record<WeaponSkinId, WeaponSkinSpec> = {
  matte_carbon: {
    id: 'matte_carbon',
    name: 'Matte Carbon',
    bodyHex: '#3c4758',
    accentHex: '#6b7a90',
    roughness: 0.36,
    metalness: 0.56,
  },
  desert_cerakote: {
    id: 'desert_cerakote',
    name: 'Molten Gold',
    bodyHex: '#87765c',
    accentHex: '#e5a93c',
    roughness: 0.44,
    metalness: 0.56,
  },
  brushed_titanium: {
    id: 'brushed_titanium',
    name: 'Brushed Titanium',
    bodyHex: '#6c7682',
    accentHex: '#38bdf8',
    roughness: 0.26,
    metalness: 0.88,
  },
};

export const WEAPON_SKIN_LIST: WeaponSkinSpec[] = Object.values(WEAPON_SKINS);

export const VEHICLES: Record<VehicleId, VehicleSpec> = {
  raptor: {
    id: 'raptor',
    kind: 'car',
    name: 'Raptor 4x4 Tactical',
    category: 'Armored Heavy SUV',
    maxSpeed: 34,
    accel: 21,
    turnRate: 2.35,
    armor: 560,
    length: 4.9,
    width: 2.25,
  },
  interceptor: {
    id: 'interceptor',
    kind: 'car',
    name: 'Interceptor GT',
    category: 'Carbon Hypercar',
    maxSpeed: 46,
    accel: 30,
    turnRate: 2.85,
    armor: 380,
    length: 4.7,
    width: 2.1,
  },
  phantom_bike: {
    id: 'phantom_bike',
    kind: 'bike',
    name: 'Phantom ZX-9 Superbike',
    category: 'Tactical Street Motorcycle',
    maxSpeed: 52,
    accel: 38,
    turnRate: 3.45,
    armor: 240,
    length: 2.35,
    width: 0.88,
  },
  apex_buggy: {
    id: 'apex_buggy',
    kind: 'car',
    name: 'Apex Nomad Buggy',
    category: 'Desert Roll-Cage Buggy',
    maxSpeed: 42,
    accel: 29,
    turnRate: 3.15,
    armor: 340,
    length: 4.15,
    width: 2.15,
  },
  vanguard_sedan: {
    id: 'vanguard_sedan',
    kind: 'car',
    name: 'Vanguard M8 Tactical',
    category: 'Armored Sport Sedan',
    maxSpeed: 41,
    accel: 27,
    turnRate: 2.75,
    armor: 460,
    length: 4.85,
    width: 2.08,
  },
};

export const VEHICLE_LIST: VehicleSpec[] = Object.values(VEHICLES);

export const VEHICLE_SKINS: Record<VehicleSkinId, VehicleSkinSpec> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Matte',
    bodyHex: '#191d24',
    trimHex: '#0d0f14',
    clearcoat: 0.62,
  },
  sandstorm: {
    id: 'sandstorm',
    name: 'Sandstorm FDE',
    bodyHex: '#8d7a5c',
    trimHex: '#1f1d1a',
    clearcoat: 0.38,
  },
  arctic_steel: {
    id: 'arctic_steel',
    name: 'Arctic Steel',
    bodyHex: '#7d8a97',
    trimHex: '#181c22',
    clearcoat: 0.82,
  },
};

export const VEHICLE_SKIN_LIST: VehicleSkinSpec[] = Object.values(VEHICLE_SKINS);

export interface WorldObstacle {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
  baseY?: number;
  kind: 'wall' | 'container' | 'barrier' | 'tower';
}

export interface WorldTreeCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  scale: number;
  angle: number;
}

export interface WorldRockCollider {
  id: string;
  x: number;
  z: number;
  baseY: number;
  radius: number;
  height: number;
  tiers: number;
  climbable: boolean;
  seed: number;
}

export interface StairRampSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  fromY: number;
  toY: number;
  ascendAxis: 'x+' | 'x-' | 'z+' | 'z-';
}

export interface EnterableBuilding {
  id: string;
  name: string;
  kind: 'house' | 'villa' | 'warehouse_open' | 'barracks';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  floors: 1 | 2;
  floorHeight: number;
  hasRooftopAccess: boolean;
  wallThickness: number;
  doorSide: 'north' | 'south' | 'east' | 'west';
  secondDoorSide?: 'north' | 'south' | 'east' | 'west';
  exteriorHex: string;
  roofHex: string;
  trimHex: string;
  floorY: number;
  stairRamps: StairRampSpec[];
}

export interface WorldDoor {
  id: string;
  buildingId: string;
  label: string;
  hingeX: number;
  hingeZ: number;
  baseY: number;
  centerX: number;
  centerZ: number;
  width: number;
  height: number;
  thickness: number;
  closedYaw: number;
  openYaw: number;
  currentYaw: number;
  isOpen: boolean;
}

export interface VehicleState {
  id: string;
  specId: VehicleId;
  skinId: VehicleSkinId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  suspensionCompression: number;
  suspensionVel: number;
  tireSquash: number;
  crashTimer: number;
  damagePct: number;
  hp: number;
  maxHp: number;
  drifting: boolean;
  boosting: boolean;
  braking?: boolean;
  headlightsOn: boolean;
  doorOpenProgress: number;
  bulletHitCount: number;
  exploded?: boolean;
  flipRecoveryTimer?: number;
}

export type LootRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface WorldLootItem {
  id: string;
  kind: 'ammo' | 'medkit' | 'armor' | 'credits' | 'grenade';
  rarity: LootRarity;
  label: string;
  amount: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface TacticalPing {
  id: number;
  x: number;
  y: number;
  z: number;
  label: string;
  colorHex: string;
  timer: number;
}

export interface SafeZoneState {
  centerX: number;
  centerZ: number;
  currentRadius: number;
  targetRadius: number;
  shrinkRate: number;
  damagePerSec: number;
  phase: number;
  outsideDamageAccum: number;
}

export interface ActiveGrenade {
  id: number;
  grenadeId: GrenadeId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  fromPlayer: boolean;
}

export interface BotState {
  id: string;
  name: string;
  archetype: 'rifleman' | 'flanker' | 'sniper' | 'heavy';
  operatorId: OperatorId;
  weaponId: WeaponId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  deathTimer: number;
  ragdollVx: number;
  ragdollVy: number;
  ragdollVz: number;
  ragdollPitch: number;
  ragdollRoll: number;
  ragdollSpin: number;
  ragdollGrounded: boolean;
  fireCooldown: number;
  telegraphTimer: number;
  patrolAnchorX: number;
  patrolAnchorZ: number;
  patrolAngle: number;
  hitFlashTimer: number;
  stunTimer: number;
  alerted: boolean;
  indoorBuildingId?: string;
  isAlly?: boolean;
}

export interface ProjectileTracer {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromPlayer: boolean;
}

export interface WorldEvent {
  type:
    | 'gunshot'
    | 'shell_eject'
    | 'blood_impact'
    | 'spark_impact'
    | 'bullet_hole'
    | 'vehicle_crash'
    | 'reload_start'
    | 'reload_complete'
    | 'bot_killed'
    | 'player_hit'
    | 'parachute_deploy'
    | 'vehicle_enter'
    | 'vehicle_exit'
    | 'door_toggle'
    | 'mission_update'
    | 'special_pulse'
    | 'grenade_throw'
    | 'grenade_explode'
    | 'melee_swing'
    | 'booster_use'
    | 'horn_honk'
    | 'loot_pickup'
    | 'vehicle_explode'
    | 'ping_placed'
    | 'killstreak'
    | 'zone_damage';
  x: number;
  y: number;
  z: number;
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  normalX?: number;
  normalY?: number;
  normalZ?: number;
  surfaceKind?: 'metal' | 'concrete' | 'wood';
  holeScale?: number;
  vehicleId?: string;
  weaponId?: WeaponId;
  grenadeId?: GrenadeId;
  intensity: number;
  headshot?: boolean;
  botId?: string;
  doorId?: string;
  colorHex?: string;
  radius?: number;
  text?: string;
}

export interface MissionState {
  stage: 1 | 2 | 3 | 4;
  title: string;
  objective: string;
  current: number;
  target: number;
  extractX: number;
  extractZ: number;
  completed: boolean;
}

export interface PlayerSimState {
  phase: PlayerPhase;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  grounded: boolean;
  crouching: boolean;
  prone: boolean;
  sprinting: boolean;
  weaponId: WeaponId;
  ammoInMag: number;
  reserveAmmo: number;
  reloadTimer: number;
  fireCooldown: number;
  ads: boolean;
  scopeZoomIndex: number;
  recoilOffset: number;
  burstCount: number;
  sprayResetTimer: number;
  inVehicleId: string | null;
  vehicleEnterPhase: 'none' | 'entering' | 'exiting';
  vehicleEnterTimer: number;
  enteringVehicleId: string | null;
  enteringStartX: number;
  enteringStartZ: number;
  parachuteOpenProgress: number;
  parachuteSway: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  hitFlashTimer: number;
  activeEmote: EmoteId;
  emoteTimer: number;
  aimDistance: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  specialActiveTimer: number;
  speedBoostTimer: number;
  grenadeCount: number;
  grenadeCooldown: number;
  boosterCount: number;
  boosterActiveTimer: number;
  boosterCooldown: number;
  meleeTimer: number;
  shotsFired: number;
  shotsHit: number;
  killstreak: number;
  creditsEarned: number;
}

export interface PlaneState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  active: boolean;
}

export interface WorldSimState {
  mode: GameMode;
  botDifficulty: BotDifficulty;
  mapThemeId: MapThemeId;
  dropZoneId: DropZoneId;
  operatorId: OperatorId;
  operatorSkinId: OperatorSkinId;
  implantId: ImplantId;
  visorTintId: VisorTintId;
  tacticalGear: TacticalGearLoadout;
  weaponSkinId: WeaponSkinId;
  weaponAttachments: WeaponAttachments;
  elapsedTime: number;
  player: PlayerSimState;
  plane: PlaneState;
  vehicles: VehicleState[];
  bots: BotState[];
  loot: WorldLootItem[];
  pings: TacticalPing[];
  safeZone: SafeZoneState;
  grenades: ActiveGrenade[];
  obstacles: WorldObstacle[];
  trees: WorldTreeCollider[];
  rocks: WorldRockCollider[];
  buildings: EnterableBuilding[];
  doors: WorldDoor[];
  projectiles: ProjectileTracer[];
  bulletHoleClusters: Array<{ x: number; y: number; z: number; count: number }>;
  mission: MissionState;
  outcome: 'none' | 'victory' | 'defeat';
  callout: { text: string; subtext?: string; accent: 'gold' | 'crimson' | 'steel'; timer: number } | null;
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  hitstopTimer: number;
  killVignetteTimer: number;
  cameraTrauma: number;
  seq: number;
}

export interface WorldInput {
  forward: number;
  right: number;
  turnYaw: number;
  turnPitch: number;
  jump: boolean;
  sprint: boolean;
  crouch: boolean;
  prone: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  adsHeld: boolean;
  cycleZoom: boolean;
  reload: boolean;
  interact: boolean;
  pickup?: boolean;
  ping?: boolean;
  aimAssist?: boolean;
  handbrake: boolean;
  special: boolean;
  throwGrenade: boolean;
  useBooster: boolean;
  melee: boolean;
  horn: boolean;
  toggleLights: boolean;
}

export interface RemotePlayerRenderState {
  id: string;
  name: string;
  operatorId: OperatorId;
  skinId: OperatorSkinId;
  weaponId: WeaponId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  phase: PlayerPhase;
  isFiring: boolean;
  isReloading: boolean;
  inVehicle: boolean;
  ready?: boolean;
}

export function createEmptyWorldInput(): WorldInput {
  return {
    forward: 0,
    right: 0,
    turnYaw: 0,
    turnPitch: 0,
    jump: false,
    sprint: false,
    crouch: false,
    prone: false,
    fireHeld: false,
    fireJustPressed: false,
    adsHeld: false,
    cycleZoom: false,
    reload: false,
    interact: false,
    pickup: false,
    ping: false,
    aimAssist: true,
    handbrake: false,
    special: false,
    throwGrenade: false,
    useBooster: false,
    melee: false,
    horn: false,
    toggleLights: false,
  };
}

export interface DailyMissionProgress {
  id: string;
  title: string;
  target: number;
  current: number;
  rewardCredits: number;
  rewardXp: number;
  claimed?: boolean;
}

export interface PlayerProfileData {
  tagline: string;
  favoriteWeaponId: WeaponId;
  credits: number;
  xp: number;
  shotsFired: number;
  shotsHit: number;
  unlockedAchievements: string[];
  dailyMissions: DailyMissionProgress[];
}

export const DEFAULT_PLAYER_PROFILE: PlayerProfileData = {
  tagline: 'IRON REGIME VANGUARD · READY FOR DROP',
  favoriteWeaponId: 'm4a1',
  credits: 2450,
  xp: 1200,
  shotsFired: 0,
  shotsHit: 0,
  unlockedAchievements: ['first_deployment'],
  dailyMissions: [
    { id: 'elim_5', title: 'Eliminate 5 hostile operators', target: 5, current: 0, rewardCredits: 400, rewardXp: 350 },
    { id: 'headshot_2', title: 'Land 2 precision headshots', target: 2, current: 0, rewardCredits: 350, rewardXp: 300 },
    { id: 'loot_3', title: 'Collect 3 supply crates', target: 3, current: 0, rewardCredits: 250, rewardXp: 200 },
  ],
};
