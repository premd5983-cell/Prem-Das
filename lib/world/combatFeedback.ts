export interface LobbyCameraPresetSpec {
  id: 'hero' | 'closeup' | 'low' | 'back';
  label: string;
  zoom: number;
  pitch: number;
  operatorYaw: number;
  vehicleYaw: number;
  petYaw: number;
  weaponYaw: number;
  backpackYaw: number;
  implantYaw: number;
}

export const LOBBY_CAMERA_PRESETS: readonly LobbyCameraPresetSpec[] = [
  {
    id: 'hero',
    label: 'HERO',
    zoom: 1.0,
    pitch: 0.08,
    operatorYaw: 0.24,
    vehicleYaw: Math.PI * 0.24,
    petYaw: 0.28,
    weaponYaw: Math.PI * 0.42,
    backpackYaw: Math.PI,
    implantYaw: 0,
  },
  {
    id: 'closeup',
    label: 'CLOSE',
    zoom: 0.64,
    pitch: 0.02,
    operatorYaw: 0.14,
    vehicleYaw: Math.PI * 0.16,
    petYaw: 0.18,
    weaponYaw: Math.PI * 0.48,
    backpackYaw: Math.PI * 0.96,
    implantYaw: 0.25,
  },
  {
    id: 'low',
    label: 'LOW',
    zoom: 0.9,
    pitch: -0.2,
    operatorYaw: -0.34,
    vehicleYaw: Math.PI * 0.36,
    petYaw: -0.25,
    weaponYaw: Math.PI * 0.35,
    backpackYaw: Math.PI * 0.85,
    implantYaw: -0.35,
  },
  {
    id: 'back',
    label: 'GEAR',
    zoom: 0.86,
    pitch: 0.12,
    operatorYaw: Math.PI * 0.94,
    vehicleYaw: Math.PI * 1.18,
    petYaw: Math.PI * 0.88,
    weaponYaw: -Math.PI * 0.52,
    backpackYaw: Math.PI,
    implantYaw: Math.PI,
  },
];

export type LobbyCameraPresetId = LobbyCameraPresetSpec['id'];

export interface KillStreakBannerInfo {
  count: number;
  label: string;
  subtext: string;
  accent: 'cyan' | 'gold' | 'crimson';
}

export interface DirectionalCue {
  id: number;
  kind: 'damage' | 'gunshot' | 'footstep';
  /** Degrees relative to player forward: 0 = front, +90 = right, -90 = left, ±180 = behind. */
  angleDeg: number;
  /** 0..1 intensity for arc opacity/width. */
  strength: number;
}

/**
 * Computes screen-space relative bearing (-180..180 deg) from the player's facing yaw
 * (where forward vector is `[-sin(yaw), -cos(yaw)]` in Three.js world space).
 */
export function computeRelativeBearingDeg(
  playerYaw: number,
  playerX: number,
  playerZ: number,
  sourceX: number,
  sourceZ: number,
): number {
  const dx = sourceX - playerX;
  const dz = sourceZ - playerZ;
  if (Math.hypot(dx, dz) < 0.001) return 0;

  // Player forward & right vectors matching Three.js camera orientation
  const fwdX = -Math.sin(playerYaw);
  const fwdZ = -Math.cos(playerYaw);
  const rightX = Math.cos(playerYaw);
  const rightZ = -Math.sin(playerYaw);

  const forwardDot = dx * fwdX + dz * fwdZ;
  const rightDot = dx * rightX + dz * rightZ;
  return (Math.atan2(rightDot, forwardDot) * 180) / Math.PI;
}

/**
 * Returns a crisp stereo pan value (-1 left .. +1 right) from a relative bearing in degrees.
 */
export function bearingDegToStereoPan(angleDeg: number): number {
  const rad = (angleDeg * Math.PI) / 180;
  return Math.max(-0.92, Math.min(0.92, Math.sin(rad)));
}

/**
 * Maps a rapid multi-kill combo count into an escalating HUD banner spec.
 */
export function resolveKillStreakBanner(streakCount: number): KillStreakBannerInfo | null {
  if (streakCount < 2) return null;
  if (streakCount === 2) {
    return { count: 2, label: 'DOUBLE KILL', subtext: 'RAPID ELIMINATION', accent: 'cyan' };
  }
  if (streakCount === 3) {
    return { count: 3, label: 'TRIPLE KILL', subtext: 'COMBAT MOMENTUM +ARMOR', accent: 'gold' };
  }
  if (streakCount === 4) {
    return { count: 4, label: 'QUAD KILL', subtext: 'SECTOR DOMINANCE', accent: 'gold' };
  }
  if (streakCount === 5) {
    return { count: 5, label: 'RAMPAGE', subtext: 'OVERDRIVE ACTIVATED', accent: 'crimson' };
  }
  return {
    count: streakCount,
    label: 'UNSTOPPABLE',
    subtext: `${streakCount}X KILL STREAK`,
    accent: 'crimson',
  };
}

/**
 * Returns adaptive footstep interval (seconds) based on ground speed & stance.
 */
export function computeFootstepIntervalSec(
  horizontalSpeed: number,
  crouching: boolean,
  prone: boolean,
): number | null {
  if (horizontalSpeed < 0.85) return null;
  if (prone) return 0.72;
  if (crouching) return 0.56;
  const clamped = Math.max(2.0, Math.min(11.5, horizontalSpeed));
  return Math.max(0.24, Math.min(0.52, 2.25 / clamped));
}
