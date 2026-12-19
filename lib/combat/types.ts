export type FighterId = 'marcus' | 'elena' | 'viktor';
export type ArenaId = 'helipad' | 'dockyard' | 'foundry';
export type MoveId = 'jab1' | 'jab2' | 'hook' | 'heavy' | 'kick' | 'grapple' | 'finisher';

export type FighterActionState =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'jump'
  | 'block'
  | 'dodge'
  | 'attack'
  | 'hitstun'
  | 'parried'
  | 'knockdown'
  | 'ko'
  | 'victory';

export type MatchPhase = 'intro' | 'fighting' | 'round_ko' | 'round_end' | 'match_over';
export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export interface FighterVisualConfig {
  skinBase: string;
  skinShadow: string;
  skinSubsurface: string;
  hairColor: string;
  beardStyle: 'full' | 'none' | 'weathered';
  topColor: string;
  topAccent: string;
  pantsColor: string;
  bootColor: string;
  wrapColor: string;
  heightScale: number;
  shoulderScale: number;
  torsoScale: number;
  build: 'heavy' | 'athletic' | 'tactical';
}

export interface FighterProfile {
  id: FighterId;
  firstName: string;
  lastName: string;
  fullName: string;
  discipline: string;
  origin: string;
  age: number;
  heightLabel: string;
  weightLabel: string;
  portraitUrl: string;
  tagline: string;
  aiStyle: 'brawler' | 'kickboxer' | 'grappler';
  stats: {
    power: number;
    speed: number;
    defense: number;
    reach: number;
  };
  modifiers: {
    damageMult: number;
    speedMult: number;
    guardMult: number;
    reachBonus: number;
  };
  visual: FighterVisualConfig;
}

export interface ArenaProfile {
  id: ArenaId;
  name: string;
  location: string;
  weatherLabel: string;
  weatherMode: 'heavy_rain' | 'storm_mist' | 'ember_haze';
  fogColor: number;
  fogDensity: number;
  bgColor: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  accentLightColor: number;
  exposure: number;
}

export interface MoveSpec {
  id: MoveId;
  label: string;
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  knockback: number;
  lift: number;
  hitstop: number;
  stun: number;
  reach: number;
  staminaCost: number;
  adrenalineGain: number;
  unblockable: boolean;
  isHeavy: boolean;
  lungeSpeed: number;
}

export interface FighterInput {
  moveX: -1 | 0 | 1;
  jump: boolean;
  block: boolean;
  dodge: boolean;
  jab: boolean;
  heavy: boolean;
  kick: boolean;
  grapple: boolean;
  finisher: boolean;
}

export interface FighterState {
  id: FighterId;
  slot: 'p1' | 'p2';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  ghostHp: number;
  stamina: number;
  maxStamina: number;
  adrenaline: number;
  maxAdrenaline: number;
  action: FighterActionState;
  actionTime: number;
  moveId: MoveId | null;
  moveHitApplied: boolean;
  comboChainStep: number;
  comboBufferMove: MoveId | null;
  blockTime: number;
  parryFlashTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  stunDuration: number;
  distanceWalked: number;
  footstepAccum: number;
  telegraphActive: boolean;
  roundsWon: number;
  damageDealt: number;
  currentCombo: number;
  maxCombo: number;
  comboDecayTimer: number;
}

export type CombatEventType =
  | 'footstep'
  | 'whoosh'
  | 'telegraph'
  | 'hit_light'
  | 'hit_heavy'
  | 'hit_finisher'
  | 'block'
  | 'parry'
  | 'grapple'
  | 'dodge'
  | 'jump'
  | 'land'
  | 'ko'
  | 'round_start'
  | 'round_end'
  | 'match_end';

export interface CombatEvent {
  type: CombatEventType;
  actor: 'p1' | 'p2';
  x: number;
  y: number;
  z: number;
  intensity: number;
  damage?: number;
}

export interface MatchCallout {
  id: number;
  text: string;
  subtext?: string;
  accent: 'gold' | 'crimson' | 'steel';
  timer: number;
}

export interface MatchState {
  p1: FighterState;
  p2: FighterState;
  arenaId: ArenaId;
  roundNumber: number;
  roundsToWin: number;
  roundTimer: number;
  phase: MatchPhase;
  phaseTimer: number;
  hitstopTimer: number;
  timeScale: number;
  cameraTrauma: number;
  cameraFocusMode: 'normal' | 'finisher' | 'ko';
  winner: 'p1' | 'p2' | 'draw' | null;
  callout: MatchCallout | null;
  calloutSeq: number;
  events: CombatEvent[];
  elapsedMatchTime: number;
}

export interface MatchSummarySnapshot {
  winner: 'p1' | 'p2' | 'draw';
  p1Name: string;
  p2Name: string;
  p1Rounds: number;
  p2Rounds: number;
  p1DamageDealt: number;
  p1MaxCombo: number;
  p2HpRemaining: number;
  elapsedSeconds: number;
}

export const ARENA_HALF_WIDTH = 6.8;
export const GRAVITY = -26;
export const JUMP_VELOCITY = 9.4;

export const FIGHTERS: Record<FighterId, FighterProfile> = {
  marcus: {
    id: 'marcus',
    firstName: 'Marcus',
    lastName: 'Vance',
    fullName: 'Marcus Vance',
    discipline: 'Heavyweight Boxing · Sambo',
    origin: 'Detroit, USA',
    age: 36,
    heightLabel: '191 cm',
    weightLabel: '104 kg',
    portraitUrl: '/images/fighter_marcus.jpg',
    tagline: 'Crushing overhand power built for concrete alleys.',
    aiStyle: 'brawler',
    stats: { power: 94, speed: 74, defense: 88, reach: 82 },
    modifiers: { damageMult: 1.14, speedMult: 0.96, guardMult: 1.12, reachBonus: 0.05 },
    visual: {
      skinBase: '#c69374',
      skinShadow: '#7b503b',
      skinSubsurface: '#8c3b2b',
      hairColor: '#1b1816',
      beardStyle: 'full',
      topColor: '#1f2329',
      topAccent: '#363d47',
      pantsColor: '#1a1e24',
      bootColor: '#141517',
      wrapColor: '#25272b',
      heightScale: 1.04,
      shoulderScale: 1.1,
      torsoScale: 1.08,
      build: 'heavy',
    },
  },
  elena: {
    id: 'elena',
    firstName: 'Elena',
    lastName: 'Kurosawa',
    fullName: 'Elena Kurosawa',
    discipline: 'Muay Thai · Krav Maga',
    origin: 'Osaka, Japan',
    age: 31,
    heightLabel: '175 cm',
    weightLabel: '66 kg',
    portraitUrl: '/images/fighter_elena.jpg',
    tagline: 'Razor-sharp footwork and punishing roundhouse chains.',
    aiStyle: 'kickboxer',
    stats: { power: 78, speed: 95, defense: 76, reach: 90 },
    modifiers: { damageMult: 0.96, speedMult: 1.13, guardMult: 0.94, reachBonus: 0.14 },
    visual: {
      skinBase: '#cfa082',
      skinShadow: '#875b45',
      skinSubsurface: '#994332',
      hairColor: '#141316',
      beardStyle: 'none',
      topColor: '#282c31',
      topAccent: '#4b3629',
      pantsColor: '#1d2026',
      bootColor: '#18181b',
      wrapColor: '#8d877a',
      heightScale: 0.96,
      shoulderScale: 0.92,
      torsoScale: 0.92,
      build: 'athletic',
    },
  },
  viktor: {
    id: 'viktor',
    firstName: 'Viktor',
    lastName: 'Sokolov',
    fullName: 'Viktor Sokolov',
    discipline: 'Tactical CQC · Combat Grappling',
    origin: 'Gdansk, Poland',
    age: 42,
    heightLabel: '186 cm',
    weightLabel: '95 kg',
    portraitUrl: '/images/fighter_viktor.jpg',
    tagline: 'Iron guard discipline and bone-rattling clinch throws.',
    aiStyle: 'grappler',
    stats: { power: 86, speed: 80, defense: 95, reach: 80 },
    modifiers: { damageMult: 1.05, speedMult: 1.0, guardMult: 1.2, reachBonus: 0.0 },
    visual: {
      skinBase: '#cba086',
      skinShadow: '#805a47',
      skinSubsurface: '#8a3e30',
      hairColor: '#4a4c50',
      beardStyle: 'weathered',
      topColor: '#2b3127',
      topAccent: '#1c201b',
      pantsColor: '#1f2321',
      bootColor: '#151618',
      wrapColor: '#2c2f33',
      heightScale: 1.01,
      shoulderScale: 1.05,
      torsoScale: 1.04,
      build: 'tactical',
    },
  },
};

export const FIGHTER_LIST: FighterProfile[] = [FIGHTERS.marcus, FIGHTERS.elena, FIGHTERS.viktor];

export const ARENAS: Record<ArenaId, ArenaProfile> = {
  helipad: {
    id: 'helipad',
    name: 'Sector 9 Helipad',
    location: 'Tokyo Rooftop · 02:14',
    weatherLabel: 'Heavy Rain',
    weatherMode: 'heavy_rain',
    fogColor: 0x0d1219,
    fogDensity: 0.026,
    bgColor: 0x0a0f16,
    keyColor: 0xffd29d,
    keyIntensity: 2.9,
    hemiSky: 0x5c7fa3,
    hemiGround: 0x16191f,
    hemiIntensity: 1.15,
    rimColor: 0x7eb6ff,
    rimIntensity: 2.4,
    accentLightColor: 0xff9d47,
    exposure: 1.12,
  },
  dockyard: {
    id: 'dockyard',
    name: 'Berth 14 Dockyard',
    location: 'North Harbor · 05:40',
    weatherLabel: 'Coastal Storm',
    weatherMode: 'storm_mist',
    fogColor: 0x151c22,
    fogDensity: 0.029,
    bgColor: 0x11171d,
    keyColor: 0xffe4be,
    keyIntensity: 2.6,
    hemiSky: 0x7f9db5,
    hemiGround: 0x1b2025,
    hemiIntensity: 1.35,
    rimColor: 0xaad2ef,
    rimIntensity: 2.0,
    accentLightColor: 0xffb35c,
    exposure: 1.15,
  },
  foundry: {
    id: 'foundry',
    name: 'Kurogane Foundry',
    location: 'Sub-Level 3 · 23:50',
    weatherLabel: 'Ember Haze',
    weatherMode: 'ember_haze',
    fogColor: 0x181210,
    fogDensity: 0.025,
    bgColor: 0x120d0b,
    keyColor: 0xffb56b,
    keyIntensity: 3.1,
    hemiSky: 0x62738c,
    hemiGround: 0x2b1810,
    hemiIntensity: 1.05,
    rimColor: 0xff8040,
    rimIntensity: 2.5,
    accentLightColor: 0xff6229,
    exposure: 1.14,
  },
};

export const ARENA_LIST: ArenaProfile[] = [ARENAS.helipad, ARENAS.dockyard, ARENAS.foundry];

export const MOVES: Record<MoveId, MoveSpec> = {
  jab1: {
    id: 'jab1',
    label: 'Lead Jab',
    windup: 0.09,
    active: 0.09,
    recovery: 0.14,
    damage: 7,
    chipDamage: 1.5,
    knockback: 2.4,
    lift: 0,
    hitstop: 0.032,
    stun: 0.24,
    reach: 1.78,
    staminaCost: 7,
    adrenalineGain: 8,
    unblockable: false,
    isHeavy: false,
    lungeSpeed: 2.4,
  },
  jab2: {
    id: 'jab2',
    label: 'Right Cross',
    windup: 0.11,
    active: 0.1,
    recovery: 0.17,
    damage: 10,
    chipDamage: 2.2,
    knockback: 3.4,
    lift: 0,
    hitstop: 0.042,
    stun: 0.28,
    reach: 1.88,
    staminaCost: 9,
    adrenalineGain: 10,
    unblockable: false,
    isHeavy: false,
    lungeSpeed: 3.2,
  },
  hook: {
    id: 'hook',
    label: 'Power Hook',
    windup: 0.18,
    active: 0.11,
    recovery: 0.24,
    damage: 15,
    chipDamage: 3.5,
    knockback: 5.8,
    lift: 1.6,
    hitstop: 0.06,
    stun: 0.42,
    reach: 1.92,
    staminaCost: 14,
    adrenalineGain: 14,
    unblockable: false,
    isHeavy: true,
    lungeSpeed: 4.1,
  },
  heavy: {
    id: 'heavy',
    label: 'Overhand Smash',
    windup: 0.3,
    active: 0.12,
    recovery: 0.32,
    damage: 21,
    chipDamage: 5.5,
    knockback: 7.4,
    lift: 2.4,
    hitstop: 0.072,
    stun: 0.52,
    reach: 2.05,
    staminaCost: 22,
    adrenalineGain: 18,
    unblockable: false,
    isHeavy: true,
    lungeSpeed: 4.8,
  },
  kick: {
    id: 'kick',
    label: 'Roundhouse Kick',
    windup: 0.22,
    active: 0.12,
    recovery: 0.28,
    damage: 16,
    chipDamage: 3.8,
    knockback: 6.4,
    lift: 1.9,
    hitstop: 0.058,
    stun: 0.4,
    reach: 2.38,
    staminaCost: 16,
    adrenalineGain: 14,
    unblockable: false,
    isHeavy: true,
    lungeSpeed: 3.4,
  },
  grapple: {
    id: 'grapple',
    label: 'Clinch Throw',
    windup: 0.16,
    active: 0.12,
    recovery: 0.34,
    damage: 19,
    chipDamage: 19,
    knockback: 8.2,
    lift: 3.8,
    hitstop: 0.075,
    stun: 0.65,
    reach: 1.52,
    staminaCost: 20,
    adrenalineGain: 16,
    unblockable: true,
    isHeavy: true,
    lungeSpeed: 2.2,
  },
  finisher: {
    id: 'finisher',
    label: 'Iron Execution',
    windup: 0.32,
    active: 0.18,
    recovery: 0.36,
    damage: 34,
    chipDamage: 12,
    knockback: 9.8,
    lift: 4.5,
    hitstop: 0.095,
    stun: 0.8,
    reach: 2.45,
    staminaCost: 0,
    adrenalineGain: 0,
    unblockable: false,
    isHeavy: true,
    lungeSpeed: 6.8,
  },
};

export function createEmptyInput(): FighterInput {
  return {
    moveX: 0,
    jump: false,
    block: false,
    dodge: false,
    jab: false,
    heavy: false,
    kick: false,
    grapple: false,
    finisher: false,
  };
}
