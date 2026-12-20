import {
  BACKPACKS,
  IMPLANTS,
  MAP_THEMES,
  OPERATOR_SKINS,
  OPERATORS,
  PETS,
  VEHICLES,
  VEHICLE_SKINS,
  VISOR_TINTS,
  WEAPONS,
  WEAPON_SKINS,
  type BackpackId,
  type ImplantId,
  type MapThemeId,
  type OperatorId,
  type OperatorSkinId,
  type PetId,
  type VehicleId,
  type VehicleSkinId,
  type VisorTintId,
  type WeaponId,
  type WeaponSkinId,
} from './types';

export type LobbyViewMode = 'live' | 'preview_object' | 'preview_combo';

export interface ValidatedLoadout {
  operatorId: OperatorId;
  operatorSkinId: OperatorSkinId;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  backpackId: BackpackId;
  petId: PetId;
  vehicleId: VehicleId;
  vehicleSkinId: VehicleSkinId;
  mapThemeId: MapThemeId;
  implantId: ImplantId;
  visorTintId: VisorTintId;
}

export const DEFAULT_VALID_LOADOUT: ValidatedLoadout = {
  operatorId: 'kaelen',
  operatorSkinId: 'night_ops',
  weaponId: 'm4a1',
  weaponSkinId: 'matte_carbon',
  backpackId: 'tactical_pack',
  petId: 'dragon',
  vehicleId: 'raptor',
  vehicleSkinId: 'obsidian',
  mapThemeId: 'tokyo',
  implantId: 'neural_reflex',
  visorTintId: 'ice_cyan',
};

function pickValid<T extends string>(
  value: unknown,
  catalog: Record<string, unknown>,
  fallback: T,
): T {
  if (typeof value === 'string' && value in catalog) {
    return value as T;
  }
  return fallback;
}

/**
 * Validates every loadout identifier against the live game catalogs so stale
 * or legacy IDs (e.g. 'default', 'ar', 'gwagon', 'matte_black') can never
 * poison Firestore, localStorage, or 3D showcase rendering.
 */
export function sanitizeLoadout(
  raw: Partial<Record<keyof ValidatedLoadout, unknown>> | null | undefined,
  fallbacks: Partial<ValidatedLoadout> = {},
): ValidatedLoadout {
  const fb: ValidatedLoadout = {
    operatorId: pickValid<OperatorId>(fallbacks.operatorId, OPERATORS, DEFAULT_VALID_LOADOUT.operatorId),
    operatorSkinId: pickValid<OperatorSkinId>(fallbacks.operatorSkinId, OPERATOR_SKINS, DEFAULT_VALID_LOADOUT.operatorSkinId),
    weaponId: pickValid<WeaponId>(fallbacks.weaponId, WEAPONS, DEFAULT_VALID_LOADOUT.weaponId),
    weaponSkinId: pickValid<WeaponSkinId>(fallbacks.weaponSkinId, WEAPON_SKINS, DEFAULT_VALID_LOADOUT.weaponSkinId),
    backpackId: pickValid<BackpackId>(fallbacks.backpackId, BACKPACKS, DEFAULT_VALID_LOADOUT.backpackId),
    petId: pickValid<PetId>(fallbacks.petId, PETS, DEFAULT_VALID_LOADOUT.petId),
    vehicleId: pickValid<VehicleId>(fallbacks.vehicleId, VEHICLES, DEFAULT_VALID_LOADOUT.vehicleId),
    vehicleSkinId: pickValid<VehicleSkinId>(fallbacks.vehicleSkinId, VEHICLE_SKINS, DEFAULT_VALID_LOADOUT.vehicleSkinId),
    mapThemeId: pickValid<MapThemeId>(fallbacks.mapThemeId, MAP_THEMES, DEFAULT_VALID_LOADOUT.mapThemeId),
    implantId: pickValid<ImplantId>(fallbacks.implantId, IMPLANTS, DEFAULT_VALID_LOADOUT.implantId),
    visorTintId: pickValid<VisorTintId>(fallbacks.visorTintId, VISOR_TINTS, DEFAULT_VALID_LOADOUT.visorTintId),
  };

  const src = raw ?? {};
  return {
    operatorId: pickValid<OperatorId>(src.operatorId, OPERATORS, fb.operatorId),
    operatorSkinId: pickValid<OperatorSkinId>(src.operatorSkinId, OPERATOR_SKINS, fb.operatorSkinId),
    weaponId: pickValid<WeaponId>(src.weaponId, WEAPONS, fb.weaponId),
    weaponSkinId: pickValid<WeaponSkinId>(src.weaponSkinId, WEAPON_SKINS, fb.weaponSkinId),
    backpackId: pickValid<BackpackId>(src.backpackId, BACKPACKS, fb.backpackId),
    petId: pickValid<PetId>(src.petId, PETS, fb.petId),
    vehicleId: pickValid<VehicleId>(src.vehicleId, VEHICLES, fb.vehicleId),
    vehicleSkinId: pickValid<VehicleSkinId>(src.vehicleSkinId, VEHICLE_SKINS, fb.vehicleSkinId),
    mapThemeId: pickValid<MapThemeId>(src.mapThemeId, MAP_THEMES, fb.mapThemeId),
    implantId: pickValid<ImplantId>(src.implantId, IMPLANTS, fb.implantId),
    visorTintId: pickValid<VisorTintId>(src.visorTintId, VISOR_TINTS, fb.visorTintId),
  };
}

/**
 * Merges a locally persisted loadout with a remote Firestore snapshot.
 * If the local snapshot is newer (updatedAt timestamp) we keep the user's
 * fresh selections so stale server data never reverts their chosen character
 * or pet on reload. Invalid remote IDs always fall back to valid local values.
 */
export function mergeLoadoutSources(
  local: Partial<Record<keyof ValidatedLoadout, unknown>> & { updatedAt?: string | number | null },
  remote: (Partial<Record<keyof ValidatedLoadout, unknown>> & { updatedAt?: string | number | null }) | null | undefined,
): ValidatedLoadout {
  const cleanLocal = sanitizeLoadout(local);
  if (!remote) return cleanLocal;

  const toMs = (v: string | number | null | undefined): number => {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.length > 0) {
      const parsed = Date.parse(v);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const localMs = toMs(local.updatedAt);
  const remoteMs = toMs(remote.updatedAt);

  if (localMs > 0 && remoteMs > 0 && localMs > remoteMs) {
    // Local edit is strictly newer — keep valid local choices and only fill missing fields from remote.
    const cleanRemote = sanitizeLoadout(remote, cleanLocal);
    return sanitizeLoadout(local, cleanRemote);
  }

  return sanitizeLoadout(remote, cleanLocal);
}

export interface DeviceEnvInput {
  userAgent?: string;
  maxTouchPoints?: number;
  hasCoarsePointer?: boolean;
  hasOntouchstart?: boolean;
  width?: number;
  height?: number;
}

/**
 * Auto-detects Android / mobile touch devices vs Windows / desktop PCs so
 * phones never display keyboard prompts (WASD, E, F, Space, etc.) and
 * automatically get the thumb-friendly sprint & combat HUD.
 */
export function detectTouchDevice(env: DeviceEnvInput): {
  isAndroid: boolean;
  isTouchMobile: boolean;
  isPortraitPhone: boolean;
} {
  const ua = (env.userAgent ?? '').toLowerCase();
  const isAndroid = /android/.test(ua);
  const isMobileUa = isAndroid || /iphone|ipad|ipod|mobile|silk|tablet/.test(ua);
  const isWindowsDesktop = /windows nt/.test(ua) && !isMobileUa && !env.hasCoarsePointer && (env.maxTouchPoints ?? 0) === 0;

  const w = env.width ?? 1280;
  const h = env.height ?? 720;
  const touchCapable = Boolean(env.hasOntouchstart) || Boolean(env.hasCoarsePointer) || (env.maxTouchPoints ?? 0) > 1;
  const narrowScreen = Math.min(w, h) < 768 || w < 900;

  const isTouchMobile = isMobileUa || (!isWindowsDesktop && (touchCapable || narrowScreen));
  const isPortraitPhone = h > w && w < 768;

  return { isAndroid, isTouchMobile, isPortraitPhone };
}

/**
 * Smoothly steps the 360° showcase subject pivot yaw & angular inertia.
 * Keeps the angle unwrapped so continuous dragging never snaps at ±PI.
 */
export function stepPivotRotation(
  currentYaw: number,
  angularVel: number,
  dt: number,
  dragging: boolean,
  autoSpin = false,
): { yaw: number; vel: number } {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  let yaw = Number.isFinite(currentYaw) ? currentYaw : 0;
  let vel = Number.isFinite(angularVel) ? angularVel : 0;

  if (dragging) {
    return { yaw, vel };
  }

  if (Math.abs(vel) > 0.002) {
    yaw += vel * safeDt;
    vel *= Math.exp(-4.4 * safeDt);
  } else {
    vel = 0;
  }

  if (autoSpin) {
    yaw += 0.48 * safeDt;
  }

  return { yaw, vel };
}

/**
 * Computes normalized 200-HP bar metrics for both Android and Desktop HUDs.
 */
export function computeHealthBarState(hp: number, maxHp = 200): {
  current: number;
  max: number;
  pct: number;
  tone: 'healthy' | 'warning' | 'critical';
} {
  const max = Math.max(1, Math.round(Number.isFinite(maxHp) ? maxHp : 200));
  const current = Math.max(0, Math.min(max, Math.ceil(Number.isFinite(hp) ? hp : 0)));
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const tone = pct > 55 ? 'healthy' : pct > 25 ? 'warning' : 'critical';
  return { current, max, pct, tone };
}

export function getThumbnailForWeapon(id: WeaponId): string | null {
  if (
    id === 'm4a1' ||
    id === 'ak47' ||
    id === 'scar_h' ||
    id === 'mp5sd' ||
    id === 'vector' ||
    id === 'm24' ||
    id === 'awm' ||
    id === 'm870' ||
    id === 'deagle'
  ) {
    return '/images/weapon_m4_showcase.jpg';
  }
  return null;
}

export function getThumbnailForOperator(id: OperatorId): string {
  switch (id) {
    case 'kaelen':
      return '/images/fighter_kael.jpg';
    case 'valkyra':
      return '/images/fighter_elena.jpg';
    case 'drax':
      return '/images/fighter_marcus.jpg';
    case 'viktor':
      return '/images/fighter_viktor.jpg';
    case 'aether':
    default:
      return '/images/fighter_kael.jpg';
  }
}

export function getThumbnailForVehicle(id: VehicleId): string {
  if (
    id === 'raptor' ||
    id === 'interceptor' ||
    id === 'phantom_bike' ||
    id === 'apex_buggy' ||
    id === 'vanguard_sedan'
  ) {
    return '/images/vehicle_raptor_showcase.jpg';
  }
  return '/images/vehicle_raptor_showcase.jpg';
}

export type ShowcaseObjectTarget = 'operator' | 'pet' | 'vehicle' | 'weapon' | 'backpack' | 'implant';

export interface IndependentYawState {
  operator: number;
  pet: number;
  vehicle: number;
  weapon: number;
  backpack: number;
  implant: number;
}

export const DEFAULT_INDEPENDENT_YAWS: IndependentYawState = {
  operator: 0,
  pet: 0.28,
  vehicle: Math.PI * 0.24,
  weapon: Math.PI * 0.42,
  backpack: Math.PI,
  implant: 0,
};

/**
 * Steps each 3D showcase object's yaw angle completely independently so dragging
 * or spinning the character NEVER rotates the pet or vehicle (and vice versa).
 */
export function stepIndependentYaws(
  yaws: IndependentYawState,
  vels: IndependentYawState,
  dt: number,
  dragTarget: ShowcaseObjectTarget | null,
  autoSpinTarget: ShowcaseObjectTarget | null,
): { yaws: IndependentYawState; vels: IndependentYawState } {
  const nextYaws: IndependentYawState = { ...yaws };
  const nextVels: IndependentYawState = { ...vels };
  const keys: ShowcaseObjectTarget[] = ['operator', 'pet', 'vehicle', 'weapon', 'backpack', 'implant'];
  for (const key of keys) {
    const stepped = stepPivotRotation(
      yaws[key],
      vels[key],
      dt,
      dragTarget === key,
      autoSpinTarget === key,
    );
    nextYaws[key] = stepped.yaw;
    nextVels[key] = stepped.vel;
  }
  return { yaws: nextYaws, vels: nextVels };
}

/**
 * Smooth elastic pop-in scale curve (0.72 -> 1.07 -> 1.0) for lobby changing FX
 * when swapping character, pet, vehicle, weapon, or backpack.
 */
export function computeSwapPopScale(progress01: number): number {
  const t = Math.max(0, Math.min(1, progress01));
  if (t >= 1) return 1;
  // Ease out back overshoot curve
  const c1 = 1.9;
  const c3 = c1 + 1;
  const u = t - 1;
  const eased = 1 + c3 * u * u * u + c1 * u * u;
  return 0.72 + 0.28 * eased;
}

