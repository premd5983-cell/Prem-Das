'use client';

import React, { useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Pause,
  RotateCw,
  Shield,
  Sparkles,
  ZoomIn,
  ArrowUp,
  ArrowDown,
  DoorOpen,
  Car,
  Map as MapIcon,
  Backpack,
  Smile,
  X,
  Bike,
  Cpu,
  Zap,
  Swords,
  Volume2,
  Lightbulb,
  BarChart3,
  RefreshCw,
  Package,
  MapPin,
  AlertTriangle,
  Footprints,
  Skull,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { computeHealthBarState } from '@/lib/world/deviceAndLoadout';
import {
  BOOSTER_LIST,
  BOOSTERS,
  CameraPerspective,
  EMOTE_LIST,
  EmoteId,
  GRENADE_LIST,
  GRENADES,
  HudLayoutConfig,
  IMPLANT_LIST,
  ImplantId,
  MAP_THEMES,
  OPERATORS,
  RemotePlayerRenderState,
  TacticalGearLoadout,
  VEHICLES,
  VISOR_TINT_LIST,
  WEAPON_LIST,
  WEAPONS,
  WeaponAttachments,
  WeaponId,
  WorldSimState,
} from '@/lib/world/types';

export interface DamagePopup {
  id: number;
  amount: number;
  headshot: boolean;
  offsetX: number;
  offsetY: number;
}

export interface HudSnapshot {
  sim: WorldSimState;
  remotePlayers: RemotePlayerRenderState[];
  roomCode: string | null;
  sharedBotKills: number;
  killFeed: Array<{ id: number; text: string; headshot: boolean }>;
  damagePopups?: DamagePopup[];
  nearDoorPrompt: { label: string; isOpen: boolean } | null;
  nearVehiclePrompt: { name: string } | null;
  nearLootPrompt?: { label: string; rarity: string } | null;
  fps?: number;
  memoryMb?: number | null;
  renderStats?: {
    drawCalls: number;
    triangles: number;
    geometries: number;
    textures: number;
    qualityTier: string;
    isSoftwareGl: boolean;
  };
  errorCount?: number;
  lastError?: string | null;
}

interface TacticalHudProps {
  snapshot: HudSnapshot;
  playerName: string;
  pointerLocked: boolean;
  showTouchControls: boolean;
  showFpsCounter: boolean;
  showDebugOverlay: boolean;
  showDamageNumbers: boolean;
  highContrastScope: boolean;
  hudLayout: HudLayoutConfig;
  hudEditMode: boolean;
  onToggleHudEdit: () => void;
  onHudLayoutChange: (next: HudLayoutConfig) => void;
  onResetHudLayout: () => void;
  bagOpen: boolean;
  emoteWheelOpen: boolean;
  scoreboardOpen: boolean;
  onToggleBag: () => void;
  onToggleEmoteWheel: () => void;
  onToggleScoreboard: () => void;
  onOpenInteractiveMap: () => void;
  onTriggerEmote: (id: EmoteId) => void;
  onChangeAttachments: (next: WeaponAttachments) => void;
  onChangeImplant: (id: ImplantId) => void;
  onChangeTacticalGear: (next: TacticalGearLoadout) => void;
  onPause: () => void;
  onJumpFromPlane: () => void;
  onSwitchWeapon: (id: WeaponId) => void;
  onCycleWeapon: () => void;
  onFireHoldChange: (held: boolean) => void;
  onToggleAds: () => void;
  onCycleZoom: () => void;
  onReload: () => void;
  onInteract: () => void;
  onJump: () => void;
  onToggleCrouch: () => void;
  onToggleProne: () => void;
  onTriggerSpecial: () => void;
  onThrowGrenade: () => void;
  onUseBooster: () => void;
  onMeleeStrike: () => void;
  onHonkHorn: () => void;
  onToggleHeadlights: () => void;
  cameraMode: CameraPerspective;
  onToggleCamera: () => void;
  onPickupLoot: () => void;
  onPlacePing: () => void;
  sprinting?: boolean;
  onToggleSprint?: () => void;
  onTouchMoveChange: (forward: number, right: number) => void;
  onTouchLookDelta: (yawDelta: number, pitchDelta: number) => void;
}

// WebGL-safe layered specular Liquid Glass style (no backdrop-filter over live WebGL canvas)
const HUD_GLASS =
  'rounded-2xl border border-white/24 bg-[linear-gradient(135deg,rgba(20,29,46,0.9)_0%,rgba(10,15,26,0.92)_52%,rgba(6,9,16,0.96)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.58)]';

// Pure-CSS Weapon Silhouette (zero custom SVGs — styled Tailwind divs tailored by category)
function WeaponSilhouette({ weaponId, active = true }: { weaponId: WeaponId; active?: boolean }) {
  const tone = active ? 'bg-slate-100' : 'bg-slate-400';
  const accent = active ? 'bg-[#fde68a]' : 'bg-slate-500';
  if (weaponId === 'deagle') {
    return (
      <div className="relative h-5 w-11 flex items-center justify-center">
        <div className={`h-2 w-7 rounded-xs ${tone}`} />
        <div className={`absolute bottom-0.5 left-2.5 h-3 w-2 -rotate-12 rounded-xs ${tone}`} />
        <div className={`absolute top-1.5 right-2 h-0.5 w-2 ${accent}`} />
      </div>
    );
  }
  if (weaponId === 'm24') {
    return (
      <div className="relative h-5 w-16 flex items-center">
        <div className={`h-2 w-4 rounded-xs ${tone}`} />
        <div className={`h-1.5 w-5 ${tone}`} />
        <div className={`h-0.5 w-7 ${tone}`} />
        <div className={`absolute top-0 left-5 h-1.5 w-4 rounded-xs ${accent}`} />
        <div className={`absolute bottom-0.5 left-5 h-2 w-1.5 ${tone}`} />
      </div>
    );
  }
  if (weaponId === 'm870') {
    return (
      <div className="relative h-5 w-15 flex items-center">
        <div className={`h-2 w-3.5 -rotate-6 rounded-xs ${tone}`} />
        <div className={`h-2 w-5.5 rounded-xs ${tone}`} />
        <div className={`h-1 w-6 ${tone}`} />
        <div className={`absolute bottom-1 left-7 h-1.5 w-3.5 rounded-xs ${accent}`} />
      </div>
    );
  }
  if (weaponId === 'mp5sd') {
    return (
      <div className="relative h-5 w-13 flex items-center">
        <div className={`h-1.5 w-2.5 rounded-xs ${tone}`} />
        <div className={`h-2.5 w-5.5 rounded-xs ${tone}`} />
        <div className={`h-1.5 w-4.5 rounded-r-sm ${accent}`} />
        <div className={`absolute bottom-0 left-4.5 h-2.5 w-1.5 rotate-12 rounded-xs ${tone}`} />
      </div>
    );
  }
  // Default: Assault Rifle (M4A1)
  return (
    <div className="relative h-5 w-15 flex items-center">
      <div className={`h-2 w-3.5 rounded-xs ${tone}`} />
      <div className={`h-2.5 w-5.5 rounded-xs ${tone}`} />
      <div className={`h-1 w-6 ${tone}`} />
      <div className={`absolute top-0 left-4.5 h-1 w-3 rounded-xs ${accent}`} />
      <div className={`absolute bottom-0 left-6 h-2.5 w-1.5 rotate-12 rounded-xs ${tone}`} />
    </div>
  );
}

export function TacticalHud({
  snapshot,
  playerName,
  pointerLocked,
  showTouchControls,
  showFpsCounter,
  showDebugOverlay,
  showDamageNumbers,
  highContrastScope,
  hudLayout,
  hudEditMode,
  onToggleHudEdit,
  onHudLayoutChange,
  onResetHudLayout,
  bagOpen,
  emoteWheelOpen,
  scoreboardOpen,
  onToggleBag,
  onToggleEmoteWheel,
  onToggleScoreboard,
  onOpenInteractiveMap,
  onTriggerEmote,
  onChangeAttachments,
  onChangeImplant,
  onChangeTacticalGear,
  onPause,
  onJumpFromPlane,
  onSwitchWeapon,
  onCycleWeapon,
  onFireHoldChange,
  onToggleAds,
  onCycleZoom,
  onReload,
  onInteract,
  onJump,
  onToggleCrouch,
  onToggleProne,
  onTriggerSpecial,
  onThrowGrenade,
  onUseBooster,
  onMeleeStrike,
  onHonkHorn,
  onToggleHeadlights,
  cameraMode,
  onToggleCamera,
  onPickupLoot,
  onPlacePing,
  sprinting = false,
  onToggleSprint,
  onTouchMoveChange,
  onTouchLookDelta,
}: TacticalHudProps) {
  const {
    sim,
    remotePlayers,
    killFeed,
    damagePopups,
    nearDoorPrompt,
    nearVehiclePrompt,
    nearLootPrompt,
    fps,
    memoryMb,
    renderStats,
    errorCount,
    lastError,
  } = snapshot;
  const p = sim.player;
  const weapon = WEAPONS[p.weaponId];
  const op = OPERATORS[sim.operatorId] || OPERATORS.kaelen;
  const mapTheme = MAP_THEMES[sim.mapThemeId] || MAP_THEMES.tokyo;
  const grenadeSpec = GRENADES[sim.tacticalGear.grenadeId] || GRENADES.frag_m67;
  const boosterSpec = BOOSTERS[sim.tacticalGear.boosterId] || BOOSTERS.combat_stim;
  const zoomMult = weapon.scopeZooms[p.scopeZoomIndex] || 1.5;

  const activeVeh = p.inVehicleId ? sim.vehicles.find((v) => v.id === p.inVehicleId) : null;
  const activeVehSpec = activeVeh ? VEHICLES[activeVeh.specId] : null;
  const speedKmh = activeVeh ? Math.round(Math.abs(activeVeh.speed) * 3.6) : 0;

  // Dynamic crosshair gap responsive to recoil, movement speed & stance precision
  const moveSpeed = Math.hypot(p.vx, p.vz);
  const dynamicGap = Math.round(
    Math.min(
      34,
      Math.max(
        4,
        (p.prone ? 4 : p.crouching ? 5 : 8) +
          moveSpeed * 1.15 +
          p.recoilOffset * 280 +
          (weapon.pellets > 1 ? 8 : 0),
      ),
    ),
  );

  // Dynamic-Position Left Thumb Joystick + Right-Half Look Pad (Multi-Touch Safe)
  const joyTouchIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [joyVisualOrigin, setJoyVisualOrigin] = useState<{ x: number; y: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [weaponListOpen, setWeaponListOpen] = useState(false);
  const lookTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);

  // HUD Layout Drag State (active only when hudEditMode is enabled)
  const dragClusterRef = useRef<{
    target: 'joystick' | 'combat';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const startClusterDrag = (target: 'joystick' | 'combat', e: React.PointerEvent) => {
    if (!hudEditMode) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragClusterRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      origX: target === 'joystick' ? hudLayout.joystickX : hudLayout.combatX,
      origY: target === 'joystick' ? hudLayout.joystickY : hudLayout.combatY,
    };
  };

  const moveClusterDrag = (e: React.PointerEvent) => {
    const d = dragClusterRef.current;
    if (!d || !hudEditMode) return;
    e.stopPropagation();
    const dx = Math.max(-140, Math.min(140, d.origX + (e.clientX - d.startX)));
    const dy = Math.max(-140, Math.min(80, d.origY + (e.clientY - d.startY)));
    if (d.target === 'joystick') {
      onHudLayoutChange({ ...hudLayout, joystickX: Math.round(dx), joystickY: Math.round(dy) });
    } else {
      onHudLayoutChange({ ...hudLayout, combatX: Math.round(dx), combatY: Math.round(dy) });
    }
  };

  const endClusterDrag = () => {
    dragClusterRef.current = null;
  };

  const updateDynamicJoystick = (clientX: number, clientY: number) => {
    const origin = joyOriginRef.current;
    if (!origin) return;
    const maxR = 46 * hudLayout.joystickScale;
    const dx = clientX - origin.x;
    const dy = clientY - origin.y;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setJoyKnob({ x: kx, y: ky });
    onTouchMoveChange(-ky / maxR, kx / maxR);
  };

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (hudEditMode) return;
    e.stopPropagation();
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchIdRef.current = t.identifier;
    joyOriginRef.current = { x: t.clientX, y: t.clientY };
    setJoyVisualOrigin({ x: t.clientX, y: t.clientY });
    setJoyKnob({ x: 0, y: 0 });
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (hudEditMode || joyTouchIdRef.current === null) return;
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchIdRef.current) {
        updateDynamicJoystick(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchIdRef.current) {
        joyTouchIdRef.current = null;
        joyOriginRef.current = null;
        setJoyVisualOrigin(null);
        setJoyKnob({ x: 0, y: 0 });
        onTouchMoveChange(0, 0);
        break;
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== joyTouchIdRef.current && !lookTouchRef.current) {
        lookTouchRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
        break;
      }
    }
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!lookTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchRef.current.id) {
        const dx = t.clientX - lookTouchRef.current.x;
        const dy = t.clientY - lookTouchRef.current.y;
        lookTouchRef.current.x = t.clientX;
        lookTouchRef.current.y = t.clientY;
        onTouchLookDelta(-dx * 0.0068, -dy * 0.0052);
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!lookTouchRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchRef.current.id) {
        lookTouchRef.current = null;
        break;
      }
    }
  };

  const aliveBots = sim.bots.filter((b) => b.alive && !b.isAlly).length;
  const allyBot = sim.bots.find((b) => b.alive && b.isAlly);
  const safeZoneDist = Math.hypot(p.x - sim.safeZone.centerX, p.z - sim.safeZone.centerZ);
  const outsideSafeZone = p.phase !== 'plane' && safeZoneDist > sim.safeZone.currentRadius;
  const safeZoneRadius = Math.round(sim.safeZone.currentRadius);
  const hpState = computeHealthBarState(p.hp, p.maxHp);
  const hpPct = hpState.pct;
  const hpBarGradient =
    hpState.tone === 'healthy'
      ? 'from-emerald-500 via-emerald-400 to-lime-300'
      : hpState.tone === 'warning'
        ? 'from-amber-500 via-amber-400 to-yellow-300'
        : 'from-rose-600 via-rose-500 to-red-300';
  const armorPct = Math.max(0, Math.min(100, (p.armor / Math.max(1, p.maxArmor)) * 100));
  const specialReady = p.specialCooldown <= 0.05;
  const grenadeReady = p.grenadeCount > 0 && p.grenadeCooldown <= 0.05;
  const boosterReady = p.boosterCount > 0 && p.boosterCooldown <= 0.05;
  const isScoped = p.ads && p.phase === 'ground';
  const scopeColor = highContrastScope ? '#22d3ee' : '#fde68a';
  const elapsedMins = Math.floor(sim.elapsedTime / 60);
  const elapsedSecs = Math.floor(sim.elapsedTime % 60);

  // Helper to project world (dx, dz) onto player-heading-up rotating minimap coordinates!
  const cosYaw = Math.cos(p.yaw);
  const sinYaw = Math.sin(p.yaw);
  const projectToMinimap = (wx: number, wz: number) => {
    const relX = wx - p.x;
    const relZ = wz - p.z;
    // Rotate by -player.yaw so player forward (-sin(yaw), -cos(yaw)) points straight UP (-Y)
    const rx = (relX * cosYaw - relZ * sinYaw) * 0.42;
    const ry = (relX * sinYaw + relZ * cosYaw) * 0.42;
    return { x: rx, y: ry };
  };
  const northPos = { x: -sinYaw * 40, y: -cosYaw * 40 };

  return (
    <div className="safe-area-inset pointer-events-none fixed inset-0 z-20 select-none overflow-hidden">
      {/* Left-Side Dynamic Joystick Touch Zone (appears wherever left thumb touches!) */}
      {showTouchControls && !hudEditMode && !bagOpen && !emoteWheelOpen && !scoreboardOpen && (
        <div
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
          className="pointer-events-auto fixed top-28 bottom-0 left-0 right-[62%] z-0 touch-none"
        />
      )}

      {/* Right-Half Dedicated Touch Look Pad (Landscape Mobile Aim/Look Zone) */}
      {showTouchControls && !hudEditMode && !bagOpen && !emoteWheelOpen && !scoreboardOpen && (
        <div
          onTouchStart={handleLookStart}
          onTouchMove={handleLookMove}
          onTouchEnd={handleLookEnd}
          onTouchCancel={handleLookEnd}
          className="pointer-events-auto fixed top-16 right-0 bottom-0 left-[38%] z-0 touch-none"
        />
      )}

      {/* Crimson Damage Vignette */}
      {p.hitFlashTimer > 0 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-opacity"
          style={{
            opacity: Math.min(0.65, p.hitFlashTimer * 1.8),
            background: 'radial-gradient(circle, transparent 48%, rgba(220,38,38,0.75) 100%)',
          }}
        />
      )}

      {/* Adrenaline Booster Active Glow Vignette */}
      {p.boosterActiveTimer > 0 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 62%, ${boosterSpec.colorHex}2e 100%)`,
          }}
        />
      )}

      {/* HIGH-FIDELITY OPTICAL SCOPE RETICLE (ADS) */}
      {isScoped && (
        <div className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div
            className="absolute inset-0"
            style={{
              background:
                weapon.scopeType === 'sniper' || sim.weaponAttachments.optic === 'sniper_8x'
                  ? 'radial-gradient(circle, transparent 27%, rgba(4,7,12,0.92) 44%, rgba(2,4,8,0.98) 100%)'
                  : 'radial-gradient(circle, transparent 36%, rgba(4,7,12,0.52) 72%, rgba(2,4,8,0.76) 100%)',
            }}
          />

          <div className="relative flex h-64 w-64 sm:h-80 sm:w-80 items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border-2 shadow-[0_0_24px_rgba(0,0,0,0.65)]"
              style={{ borderColor: `${scopeColor}66` }}
            />
            <div className="absolute left-3 right-3 top-1/2 h-[1.5px] -translate-y-1/2" style={{ backgroundColor: `${scopeColor}aa` }} />
            <div className="absolute top-3 bottom-3 left-1/2 w-[1.5px] -translate-x-1/2" style={{ backgroundColor: `${scopeColor}aa` }} />
            {[-48, -24, 24, 48].map((offset) => (
              <React.Fragment key={offset}>
                <span
                  className="absolute top-1/2 h-2.5 w-[1.5px] -translate-y-1/2"
                  style={{ left: `calc(50% + ${offset}px)`, backgroundColor: scopeColor }}
                />
                <span
                  className="absolute left-1/2 h-[1.5px] w-2.5 -translate-x-1/2"
                  style={{ top: `calc(50% + ${offset}px)`, backgroundColor: scopeColor }}
                />
              </React.Fragment>
            ))}
            <span
              className="relative z-10 h-2 w-2 rounded-full shadow-[0_0_10px_currentColor]"
              style={{ backgroundColor: highContrastScope ? '#22d3ee' : '#f43f5e', color: scopeColor }}
            />
            <div
              className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-lg border border-white/20 bg-black/65 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-widest uppercase"
              style={{ color: scopeColor }}
            >
              {zoomMult.toFixed(1)}X · {Math.round(p.aimDistance)}M
            </div>
          </div>
        </div>
      )}

      {/* PRECISION DYNAMIC BALLISTIC CROSSHAIR (Hipfire) */}
      {!isScoped && p.phase === 'ground' && (
        <div
          data-testid="precision-crosshair"
          className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
        >
          <div className="relative flex items-center justify-center">
            <span
              className="absolute h-2.5 w-[2px] rounded-full bg-white shadow-[0_0_6px_rgba(0,0,0,0.95)] transition-all duration-75"
              style={{ transform: `translateY(-${dynamicGap + 6}px)` }}
            />
            <span
              className="absolute h-2.5 w-[2px] rounded-full bg-white shadow-[0_0_6px_rgba(0,0,0,0.95)] transition-all duration-75"
              style={{ transform: `translateY(${dynamicGap + 6}px)` }}
            />
            <span
              className="absolute h-[2px] w-2.5 rounded-full bg-white shadow-[0_0_6px_rgba(0,0,0,0.95)] transition-all duration-75"
              style={{ transform: `translateX(-${dynamicGap + 6}px)` }}
            />
            <span
              className="absolute h-[2px] w-2.5 rounded-full bg-white shadow-[0_0_6px_rgba(0,0,0,0.95)] transition-all duration-75"
              style={{ transform: `translateX(${dynamicGap + 6}px)` }}
            />
            <span className="h-1.5 w-1.5 rounded-full bg-[#fde68a] ring-1 ring-black/80 shadow-[0_0_8px_rgba(245,176,39,0.9)]" />
          </div>
        </div>
      )}

      {/* Crisp 4-Tick Ballistic Hitmarker & Headshot Ring */}
      {sim.hitMarkerTimer > 0 && (
        <div
          data-testid="hitmarker-indicator"
          className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
        >
          <div
            className="relative flex h-11 w-11 items-center justify-center transition-transform duration-75"
            style={{
              transform: `scale(${sim.hitMarkerHeadshot ? 1.18 : 1.0})`,
              opacity: Math.min(1, sim.hitMarkerTimer * 7.5),
            }}
          >
            {sim.hitMarkerHeadshot && (
              <span className="absolute h-8 w-8 rounded-full border-2 border-rose-400/90 shadow-[0_0_16px_rgba(244,63,94,0.85)]" />
            )}
            {[
              '-translate-x-2.5 -translate-y-2.5 rotate-45',
              'translate-x-2.5 -translate-y-2.5 -rotate-45',
              '-translate-x-2.5 translate-y-2.5 -rotate-45',
              'translate-x-2.5 translate-y-2.5 rotate-45',
            ].map((posCls) => (
              <span
                key={posCls}
                className={`absolute h-[2.5px] w-3 rounded-full ${posCls} ${
                  sim.hitMarkerHeadshot
                    ? 'bg-rose-400 shadow-[0_0_10px_#f43f5e]'
                    : 'bg-[#fde68a] shadow-[0_0_8px_rgba(253,230,138,0.85)]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* High-Contrast Floating Damage Numbers */}
      {showDamageNumbers && damagePopups && damagePopups.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          {damagePopups.map((dp) => (
            <div
              key={dp.id}
              style={{ transform: `translate(${dp.offsetX}px, ${dp.offsetY}px)` }}
              className={`absolute font-display text-xl font-black tracking-wider hud-stroke-sm ${
                dp.headshot ? 'text-rose-400 scale-115' : 'text-[#fde68a]'
              }`}
            >
              {dp.headshot ? `${dp.amount} HS` : dp.amount}
            </div>
          ))}
        </div>
      )}

      {/* HUD LAYOUT CUSTOMIZER TOOLBAR (Drag & Resize + Reset HUD) */}
      {hudEditMode && (
        <div
          data-testid="hud-customizer-bar"
          className="pointer-events-auto fixed top-3 left-1/2 z-50 -translate-x-1/2 rounded-2xl border border-[#fde68a]/70 bg-[#070b14]/92 px-4 py-2.5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-white">
            <span className="font-bold text-[#fde68a] uppercase">HUD EDITOR · DRAG CONTROLS</span>
            <label className="flex items-center gap-1.5">
              <span>JOY</span>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={hudLayout.joystickScale}
                onChange={(e) => onHudLayoutChange({ ...hudLayout, joystickScale: Number(e.target.value) })}
                className="w-16 accent-[#fde68a]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>BTNS</span>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={hudLayout.combatScale}
                onChange={(e) => onHudLayoutChange({ ...hudLayout, combatScale: Number(e.target.value) })}
                className="w-16 accent-[#fde68a]"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>MAP</span>
              <input
                type="range"
                min={0.8}
                max={1.35}
                step={0.05}
                value={hudLayout.minimapScale}
                onChange={(e) => onHudLayoutChange({ ...hudLayout, minimapScale: Number(e.target.value) })}
                className="w-14 accent-cyan-400"
              />
            </label>
            <button
              type="button"
              onClick={onResetHudLayout}
              className="rounded-lg border border-rose-400/60 bg-rose-500/20 px-2.5 py-1 font-bold text-rose-200 uppercase cursor-pointer"
            >
              RESET HUD
            </button>
            <button
              type="button"
              onClick={onToggleHudEdit}
              className="rounded-lg border border-emerald-400/70 bg-emerald-500/25 px-2.5 py-1 font-bold text-emerald-100 uppercase cursor-pointer"
            >
              DONE
            </button>
          </div>
        </div>
      )}

      {/* TOP HUD BAR */}
      <div className="relative z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        {/* Left: Player-Heading-Up Rotating Minimap (Enemies, Teammates, Vehicles, Plane, Safe Zone) */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          <button
            type="button"
            onClick={onOpenInteractiveMap}
            title="Open Full Interactive Map [M]"
            aria-label="Open Full Interactive Map"
            data-testid="hud-minimap-btn"
            style={{ transform: `scale(${hudLayout.minimapScale})`, transformOrigin: 'top left' }}
            className={`${HUD_GLASS} relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden p-1.5 cursor-pointer hover:border-cyan-300/70`}
          >
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-white/15 bg-[#060a12]/92">
              {/* Live shrinking Safe Zone perimeter ring */}
              {(() => {
                const zPos = projectToMinimap(sim.safeZone.centerX, sim.safeZone.centerZ);
                const zDiam = Math.max(18, Math.min(190, sim.safeZone.currentRadius * 0.84));
                return (
                  <div
                    style={{
                      left: `${50 + zPos.x}%`,
                      top: `${50 + zPos.y}%`,
                      width: `${zDiam}%`,
                      height: `${zDiam}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                      outsideSafeZone ? 'border-rose-400/80' : 'border-cyan-400/55'
                    }`}
                  />
                );
              })()}
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/12" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/12" />

              {/* Rotating North compass pip */}
              <span
                style={{ left: `${50 + northPos.x}%`, top: `${50 + northPos.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-[8px] font-black text-cyan-300"
              >
                N
              </span>

              {/* Uncollected Loot Crates (gold dots) */}
              {sim.loot.map((item) => {
                if (item.collected) return null;
                const pos = projectToMinimap(item.x, item.z);
                if (Math.abs(pos.x) > 45 || Math.abs(pos.y) > 45) return null;
                return (
                  <span
                    key={item.id}
                    style={{ left: `${50 + pos.x}%`, top: `${50 + pos.y}%` }}
                    className={`absolute h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      item.rarity === 'legendary'
                        ? 'bg-amber-300'
                        : item.rarity === 'epic'
                          ? 'bg-fuchsia-400'
                          : 'bg-sky-300'
                    }`}
                  />
                );
              })}

              {/* Vehicles (cyan diamond pips) */}
              {sim.vehicles.map((veh) => {
                if (veh.exploded) return null;
                const pos = projectToMinimap(veh.x, veh.z);
                if (Math.abs(pos.x) > 45 || Math.abs(pos.y) > 45) return null;
                return (
                  <span
                    key={veh.id}
                    style={{ left: `${50 + pos.x}%`, top: `${50 + pos.y}%` }}
                    className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-cyan-300/90"
                  />
                );
              })}

              {/* Drop Plane marker */}
              {sim.plane.active && (() => {
                const pos = projectToMinimap(sim.plane.x, sim.plane.z);
                if (Math.abs(pos.x) > 46 || Math.abs(pos.y) > 46) return null;
                return (
                  <span
                    style={{ left: `${50 + pos.x}%`, top: `${50 + pos.y}%` }}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-300 shadow-[0_0_6px_#fde68a]"
                  />
                );
              })()}

              {/* Tactical Pings */}
              {sim.pings.map((ping) => {
                const pos = projectToMinimap(ping.x, ping.z);
                return (
                  <span
                    key={ping.id}
                    style={{
                      left: `${50 + Math.max(-44, Math.min(44, pos.x))}%`,
                      top: `${50 + Math.max(-44, Math.min(44, pos.y))}%`,
                      backgroundColor: ping.colorHex,
                    }}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white"
                  />
                );
              })}

              {/* Bots: Friendly AI Ally (cyan/emerald) vs Hostiles (rose) */}
              {sim.bots.map((bot) => {
                if (!bot.alive) return null;
                const pos = projectToMinimap(bot.x, bot.z);
                if (Math.abs(pos.x) > 45 || Math.abs(pos.y) > 45) return null;
                if (bot.isAlly) {
                  return (
                    <span
                      key={bot.id}
                      style={{ left: `${50 + pos.x}%`, top: `${50 + pos.y}%` }}
                      className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-cyan-400 shadow-[0_0_6px_#22d3ee]"
                    />
                  );
                }
                const isFiring = bot.fireCooldown > 0.65;
                return (
                  <span
                    key={bot.id}
                    style={{ left: `${50 + pos.x}%`, top: `${50 + pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                      bot.stunTimer > 0
                        ? 'h-1.5 w-1.5 bg-sky-400'
                        : isFiring
                          ? 'h-2 w-2 bg-rose-400 shadow-[0_0_6px_#f43f5e]'
                          : 'h-1.5 w-1.5 bg-rose-500'
                    }`}
                  />
                );
              })}

              {/* Teammates / Online Players */}
              {remotePlayers.map((rp) => {
                const pos = projectToMinimap(rp.x, rp.z);
                return (
                  <span
                    key={rp.id}
                    style={{
                      left: `${50 + Math.max(-44, Math.min(44, pos.x))}%`,
                      top: `${50 + Math.max(-44, Math.min(44, pos.y))}%`,
                    }}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400"
                  />
                );
              })}

              {/* Player Forward-Facing Heading Cone (Always UP!) */}
              <span className="absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-[70%] border-x-[4px] border-b-[8px] border-x-transparent border-b-[#fde68a] drop-shadow-[0_0_6px_#f5b027]" />
              <span className="absolute bottom-0.5 left-1 font-mono text-[7px] font-bold text-cyan-300/90">
                {safeZoneRadius}M
              </span>
              {!showTouchControls && (
                <span className="absolute bottom-0.5 right-1 font-mono text-[8px] font-bold text-cyan-200">
                  [M]
                </span>
              )}
            </div>
          </button>

          <div className="flex flex-col gap-1.5">
            <div className={`${HUD_GLASS} hidden sm:flex lg:hidden items-center gap-2.5 px-2.5 py-1 font-mono text-[9px] uppercase`}>
              <span className="font-bold whitespace-nowrap" style={{ color: mapTheme.accentHex }}>
                {mapTheme.name}
              </span>
              <span className="text-white/30">·</span>
              <span className="font-bold whitespace-nowrap text-rose-300">{aliveBots} HOSTILES</span>
              <span className="text-white/30">·</span>
              <span className="text-slate-200 whitespace-nowrap">
                {sim.mission.current}/{sim.mission.target}
              </span>
            </div>
            <div className={`${HUD_GLASS} hidden lg:block max-w-[270px] px-3.5 py-2`}>
              <div className="flex items-center justify-between gap-3 font-mono text-[9px] uppercase">
                <span style={{ color: mapTheme.accentHex }}>{mapTheme.name}</span>
                <span className="font-bold text-rose-300">{aliveBots} HOSTILES</span>
              </div>
              <div className="mt-0.5 font-display text-base font-extrabold tracking-wider text-white uppercase leading-tight">
                {sim.mission.title}
              </div>
              <div className="font-mono text-[10px] text-slate-300/80">
                {sim.mission.objective} ({sim.mission.current}/{sim.mission.target})
              </div>
            </div>

            {showFpsCounter && !showDebugOverlay && (
              <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                <span>{fps ?? 60} FPS</span>
                {memoryMb ? <span className="text-slate-300">{memoryMb} MB</span> : null}
              </div>
            )}

            {/* Hidden Debug Overlay (Toggled in Settings for QA & Device Profiling) */}
            {showDebugOverlay && (
              <div
                data-testid="debug-telemetry-overlay"
                className="w-fit rounded-xl border border-cyan-400/45 bg-black/82 px-3 py-2 font-mono text-[10px] leading-relaxed text-cyan-100 shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-300">{fps ?? 60} FPS</span>
                  <span>CALLS: <strong className="text-white">{renderStats?.drawCalls ?? 0}</strong></span>
                  <span>TRIS: <strong className="text-white">{((renderStats?.triangles ?? 0) / 1000).toFixed(1)}K</strong></span>
                </div>
                <div className="flex items-center gap-3 text-[9px] text-slate-300">
                  <span>GEO: {renderStats?.geometries ?? 0} · TEX: {renderStats?.textures ?? 0}</span>
                  <span>MEM: {memoryMb ? `${memoryMb} MB` : 'N/A'}</span>
                  <span className="uppercase text-amber-300">{renderStats?.qualityTier ?? 'auto'}</span>
                </div>
                <div className={`text-[9px] ${(errorCount ?? 0) > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400'}`}>
                  ERRORS: {errorCount ?? 0}{lastError ? ` · ${lastError.slice(0, 46)}` : ' · CLEAN'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Callout / Safe Zone Warning Banner — floated beneath top bar so mobile buttons never clip */}
        <div className="pointer-events-none fixed top-14 sm:top-16 left-1/2 z-20 flex max-w-[82vw] -translate-x-1/2 flex-col items-center gap-1.5">
          {outsideSafeZone && (
            <div
              data-testid="safe-zone-warning"
              className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-400/80 bg-rose-950/92 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-rose-100 uppercase shadow-[0_0_18px_rgba(244,63,94,0.45)]"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
              OUTSIDE SAFE ZONE · ({safeZoneRadius}M)
            </div>
          )}
          {sim.callout && sim.callout.timer > 0 && (
            <div className={`${HUD_GLASS} hidden md:block px-4 py-1.5 text-center`}>
              <div className="whitespace-nowrap font-display text-base lg:text-xl font-black tracking-[0.12em] text-[#fde68a] uppercase">
                {sim.callout.text}
              </div>
              {sim.callout.subtext &&
                !(showTouchControls && /\b(WASD|SHIFT|SPACE|\[[A-Z]\])\b/i.test(sim.callout.subtext)) && (
                  <div className="whitespace-nowrap font-mono text-[9px] lg:text-[10px] text-slate-200 uppercase">
                    {sim.callout.subtext}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Right: Minimal Kills/Headshots Badge + Sleek Uniform Circular Utility Icons */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div
            data-testid="hud-kills-badge"
            className={`${HUD_GLASS} flex h-9 items-center gap-2 rounded-full px-2.5 font-mono text-[10px] font-bold`}
          >
            <span className="inline-flex items-center gap-1 text-white" title="Eliminations">
              <Skull className="h-3.5 w-3.5 text-rose-300" />
              <span className="tabular-nums">{p.kills}</span>
            </span>
            <span className="h-3 w-px bg-white/20" />
            <span className="inline-flex items-center gap-1 text-[#fde68a]" title="Headshots">
              <Crosshair className="h-3.5 w-3.5 text-[#fde68a]" />
              <span className="tabular-nums">{p.headshots}</span>
            </span>
            {allyBot && (
              <>
                <span className="hidden sm:block h-3 w-px bg-white/20" />
                <span className="hidden sm:inline text-[9px] text-cyan-200 tabular-nums">
                  {Math.ceil(allyBot.hp)}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCamera}
            title={showTouchControls ? '1P / 3P' : '1P / 3P [V]'}
            aria-label="Toggle Camera Perspective"
            data-testid="hud-camera-btn"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full font-mono text-[9px] font-black hover:text-white cursor-pointer ${
              cameraMode === 'fpp' ? 'border-cyan-300 text-cyan-200' : 'text-slate-100'
            }`}
          >
            <span className="leading-none">{cameraMode === 'fpp' ? '1P' : '3P'}</span>
          </button>

          <button
            type="button"
            onClick={onPlacePing}
            title={showTouchControls ? 'Ping' : 'Ping [P]'}
            aria-label="Place Tactical Ping"
            data-testid="hud-ping-btn"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full text-cyan-200 hover:text-white cursor-pointer`}
          >
            <MapPin className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenInteractiveMap}
            title={showTouchControls ? 'Map' : 'Map [M]'}
            aria-label="Open Map"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full text-cyan-200 hover:text-white cursor-pointer`}
          >
            <MapIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleScoreboard}
            title={showTouchControls ? 'Stats' : 'Scoreboard [Tab]'}
            aria-label="Open Scoreboard"
            data-testid="hud-scoreboard-btn"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full hover:text-white cursor-pointer ${
              scoreboardOpen ? 'border-[#fde68a] text-[#fde68a]' : 'text-slate-200'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleEmoteWheel}
            title={showTouchControls ? 'Emote' : 'Emotes [T]'}
            aria-label="Open Emote Wheel"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full hover:text-white cursor-pointer ${
              emoteWheelOpen ? 'border-[#fde68a] text-[#fde68a]' : 'text-slate-200'
            }`}
          >
            <Smile className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game"
            className={`${HUD_GLASS} flex h-9 w-9 items-center justify-center rounded-full text-white hover:text-[#fde68a] cursor-pointer`}
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* UPPER-RIGHT GUN SWITCHER (Pure-CSS Weapon Shape + Gun Name + Remaining Bullets!) */}
      <div className="pointer-events-auto fixed top-14 sm:top-16 right-2.5 sm:right-4 z-20 flex flex-col items-end gap-1.5">
        <div className="flex items-stretch gap-1">
          <button
            type="button"
            data-testid="hud-weapon-switcher"
            onClick={onCycleWeapon}
            className={`${HUD_GLASS} flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition hover:border-[#fde68a]/80 cursor-pointer`}
          >
            <WeaponSilhouette weaponId={p.weaponId} active />
            <div className="min-w-[66px]">
              <div className="truncate font-mono text-[8.5px] font-bold tracking-wider text-amber-200 uppercase leading-none">
                {weapon.name.split(' ')[0]}
              </div>
              <div
                data-testid="hud-weapon-ammo"
                className="mt-0.5 font-display text-base sm:text-lg font-black tabular-nums text-white leading-none"
              >
                {p.reloadTimer > 0 ? (
                  <span className="text-[11px] text-amber-300">RLD</span>
                ) : (
                  <>
                    {p.ammoInMag}
                    <span className="font-mono text-[10px] font-normal text-slate-400">/{p.reserveAmmo}</span>
                  </>
                )}
              </div>
            </div>
            <RefreshCw className="h-3.5 w-3.5 shrink-0 text-slate-300" />
          </button>

          <button
            type="button"
            aria-label="Choose Weapon"
            onClick={() => setWeaponListOpen((v) => !v)}
            className={`${HUD_GLASS} flex w-7 items-center justify-center rounded-xl text-slate-200 hover:border-[#fde68a]/70 cursor-pointer`}
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${weaponListOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {weaponListOpen && (
          <div className={`${HUD_GLASS} flex flex-col gap-1 rounded-xl p-1.5 w-[176px]`}>
            {WEAPON_LIST.map((w) => {
              const isAct = w.id === p.weaponId;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onSwitchWeapon(w.id);
                    setWeaponListOpen(false);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                    isAct
                      ? 'border-[#fde68a]/80 bg-[#f5b027]/22 text-white'
                      : 'border-transparent text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <WeaponSilhouette weaponId={w.id} active={isAct} />
                  <span className="truncate font-mono text-[8.5px] font-bold uppercase">{w.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Kill Feed positioned cleanly below weapon switcher */}
        {killFeed.length > 0 && (
          <div className="pointer-events-none flex flex-col items-end gap-1 pt-0.5">
            {killFeed.slice(0, 3).map((kf) => (
              <div
                key={kf.id}
                className="rounded-lg border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white"
              >
                <span className={kf.headshot ? 'text-rose-400' : 'text-[#fde68a]'}>{kf.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plane Drop CTA */}
      {p.phase === 'plane' && (
        <div className="pointer-events-auto fixed bottom-28 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={onJumpFromPlane}
            className="rounded-2xl border border-[#fde68a] bg-gradient-to-r from-[#f8d16a] to-[#d98a1e] px-7 py-3.5 font-display text-2xl font-black tracking-[0.16em] text-[#090c10] shadow-[0_0_32px_rgba(245,176,39,0.55)] uppercase cursor-pointer"
          >
            {showTouchControls ? 'TAP TO JUMP' : 'JUMP INTO SECTOR [SPACE]'}
          </button>
        </div>
      )}

      {/* Contextual Loot [F], Door [E], and Vehicle [E] Interaction Prompts */}
      {p.phase === 'ground' && (nearLootPrompt || nearDoorPrompt || nearVehiclePrompt) && (
        <div
          className={`pointer-events-auto fixed left-1/2 z-20 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 ${
            showTouchControls ? 'bottom-20' : 'bottom-36'
          }`}
        >
          {nearLootPrompt && (
            <button
              type="button"
              data-testid="hud-loot-pickup-btn"
              onClick={onPickupLoot}
              className={`${HUD_GLASS} flex min-h-[40px] items-center gap-2 border-amber-300/80 px-3.5 py-2 font-mono text-[11px] sm:text-xs font-bold text-amber-100 uppercase cursor-pointer`}
            >
              <Package className="h-4 w-4 text-amber-300" />
              <span>
                {showTouchControls
                  ? `LOOT ${nearLootPrompt.label}`
                  : `[F] PICKUP ${nearLootPrompt.label}`}
              </span>
            </button>
          )}
          {(nearDoorPrompt || nearVehiclePrompt) && (
            <button
              type="button"
              onClick={onInteract}
              className={`${HUD_GLASS} flex min-h-[40px] items-center gap-2 border-[#fde68a]/70 px-3.5 py-2 font-mono text-[11px] sm:text-xs font-bold text-[#fef3c7] uppercase cursor-pointer`}
            >
              {nearVehiclePrompt ? <Car className="h-4 w-4 text-cyan-300" /> : <DoorOpen className="h-4 w-4 text-[#fde68a]" />}
              <span>
                {nearVehiclePrompt
                  ? showTouchControls
                    ? `BOARD ${nearVehiclePrompt.name}`
                    : `[E] BOARD ${nearVehiclePrompt.name}`
                  : showTouchControls
                    ? `${nearDoorPrompt?.isOpen ? 'CLOSE' : 'OPEN'} ${nearDoorPrompt?.label}`
                    : `[E] ${nearDoorPrompt?.isOpen ? 'CLOSE' : 'OPEN'} ${nearDoorPrompt?.label}`}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Vehicle / Superbike Dashboard Overlay (Speed, Horn [H], Headlights [L], Nitro [Shift], Exit [E]) */}
      {p.phase === 'driving' && activeVeh && activeVehSpec && (
        <div className="pointer-events-auto fixed bottom-28 left-1/2 z-20 -translate-x-1/2">
          <div className={`${HUD_GLASS} flex items-center gap-2.5 px-4 py-2`}>
            {activeVehSpec.kind === 'bike' ? (
              <Bike className="h-5 w-5 text-cyan-300" />
            ) : (
              <Car className="h-5 w-5 text-[#fde68a]" />
            )}
            <div>
              <div className="font-mono text-[9px] text-slate-300 uppercase">{activeVehSpec.name}</div>
              <div className="font-display text-2xl font-black text-white leading-none">
                {speedKmh} <span className="font-mono text-xs text-cyan-200">KM/H</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onHonkHorn}
              title={showTouchControls ? 'Sound Horn' : 'Sound Horn [H]'}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 font-mono text-[9px] font-bold text-white uppercase hover:bg-white/20 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              {showTouchControls ? 'HORN' : '[H]'}
            </button>
            <button
              type="button"
              onClick={onToggleHeadlights}
              title={showTouchControls ? 'Toggle Headlights' : 'Toggle Headlights [L]'}
              className={`flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                activeVeh.headlightsOn
                  ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-black/40 text-slate-300'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {showTouchControls ? 'LIGHTS' : '[L]'}
            </button>
            <button
              type="button"
              onClick={onInteract}
              className="min-h-[38px] rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 font-mono text-[10px] font-bold text-white uppercase cursor-pointer"
            >
              {showTouchControls ? 'EXIT' : '[E] EXIT'}
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM HUD BAR: Desktop PC vs Android Mobile Touch Controls */}
      {/* BOTTOM HUD BAR: Desktop PC vs Android Mobile Touch Controls */}
      {!showTouchControls ? (
        <div className="pointer-events-auto fixed right-4 bottom-4 left-4 z-20 flex items-end justify-between gap-3">
          {/* Left: Compact Tactical Utility Buttons (NO duplicate HP bar!) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="desktop-sprint-btn"
              aria-pressed={sprinting}
              onClick={() => onToggleSprint?.()}
              aria-label={sprinting ? 'Stop Running' : 'Run Sprint'}
              className={`flex h-10 min-w-[92px] items-center justify-center gap-1.5 rounded-2xl border px-3 font-mono text-[10px] font-bold uppercase cursor-pointer transition ${
                sprinting
                  ? 'border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-[0_0_20px_rgba(16,185,129,0.72)]'
                  : `${HUD_GLASS} border-[#fde68a]/70 text-[#fde68a] hover:border-[#fde68a]`
              }`}
            >
              <Footprints className="h-4 w-4 shrink-0" />
              <span>{sprinting ? 'RUNNING' : 'RUN'}</span>
            </button>

            <button
              type="button"
              data-testid="hud-bag-btn"
              onClick={onToggleBag}
              className={`${HUD_GLASS} flex h-10 items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                bagOpen ? 'border-[#fde68a] text-[#fde68a]' : 'text-amber-200'
              }`}
            >
              <Backpack className="h-4 w-4" />
              <span>BAG</span>
            </button>

            <button
              type="button"
              data-testid="hud-booster-btn"
              onClick={onUseBooster}
              disabled={!boosterReady}
              className={`${HUD_GLASS} flex h-10 items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                boosterReady ? 'border-emerald-300/75 text-emerald-200' : 'opacity-55 text-slate-400'
              }`}
            >
              <Plus className="h-4 w-4 text-emerald-400" />
              <span>{p.boosterCount}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerSpecial}
              disabled={!specialReady}
              className={`${HUD_GLASS} flex h-10 items-center gap-1.5 px-3 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                specialReady ? 'border-[#fde68a]/80 text-[#fef3c7]' : 'opacity-55 text-slate-400'
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#fde68a]" />
              <span>{specialReady ? op.specialMove.name : `${Math.ceil(p.specialCooldown)}S`}</span>
            </button>
          </div>

          {/* Center: ONE SINGLE 200 HP Bar + Thin Blue Unlabeled Armor Line underneath */}
          <div className="flex flex-col items-center gap-1.5">
            {!pointerLocked && p.phase === 'ground' && (
              <div className="rounded-lg border border-white/15 bg-black/68 px-3 py-1 font-mono text-[9px] text-slate-200">
                Click to lock aim · WASD Move · 1-5 Weapons · Shift Run · B Bag · M Map
              </div>
            )}
            <div
              data-testid="hud-health-bar"
              className={`${HUD_GLASS} w-[310px] px-3.5 py-2 space-y-1`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] leading-none">
                <span className="inline-flex items-center gap-1 font-bold text-white uppercase">
                  <Shield className="h-3.5 w-3.5 text-emerald-300" />
                  <span>{op.firstName}</span>
                  {(p.prone || p.crouching) && (
                    <span className="rounded bg-amber-400/20 px-1 py-0.5 text-[7.5px] text-[#fde68a]">
                      {p.prone ? 'PRONE' : 'SIT'}
                    </span>
                  )}
                </span>
                <span className="font-bold tabular-nums text-white">
                  {hpState.current} <span className="text-slate-400">/ {hpState.max} HP</span>
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/12 bg-black/70">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${hpBarGradient} transition-all duration-150`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-black/55">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                  style={{ width: `${armorPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Clean Utility & Fire Button (no ammo crammed on FIRE!) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="hud-grenade-btn"
              onClick={onThrowGrenade}
              disabled={!grenadeReady}
              className={`${HUD_GLASS} flex h-10 w-10 items-center justify-center rounded-full cursor-pointer ${
                grenadeReady ? 'border-orange-300/75 text-orange-300' : 'opacity-50 text-slate-400'
              }`}
              aria-label="Throw Grenade"
            >
              <Flame className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-testid="hud-melee-btn"
              onClick={onMeleeStrike}
              className={`${HUD_GLASS} flex h-10 w-10 items-center justify-center rounded-full text-sky-300 cursor-pointer`}
              aria-label="Melee Strike"
            >
              <Swords className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={() => onFireHoldChange(true)}
              onMouseUp={() => onFireHoldChange(false)}
              onMouseLeave={() => onFireHoldChange(false)}
              className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-rose-200/90 bg-gradient-to-br from-rose-500 to-red-700 font-display text-sm font-black tracking-wider text-white uppercase shadow-[0_0_24px_rgba(244,63,94,0.5)] cursor-pointer"
            >
              FIRE
            </button>
          </div>
        </div>
      ) : (
        /* LANDSCAPE-FIRST ANDROID MOBILE TOUCH CONTROLS — Zero Keyboard Text! */
        <div data-testid="mobile-touch-controls" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 p-2.5 sm:p-3">
          {/* Dynamic Floating Joystick Anchor when thumb touches left zone */}
          {joyVisualOrigin && !hudEditMode && (
            <div
              style={{
                left: joyVisualOrigin.x - 56,
                top: joyVisualOrigin.y - 56,
                transform: `scale(${hudLayout.joystickScale})`,
              }}
              className={`${HUD_GLASS} pointer-events-none fixed z-30 flex h-28 w-28 items-center justify-center rounded-full border-[#fde68a]/60`}
            >
              <div
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                className="h-12 w-12 rounded-full border border-white/70 bg-white/30 shadow-lg"
              />
            </div>
          )}

          <div className="flex items-end justify-between gap-2">
            {/* Left Cluster: BIG RUN button + Smaller BAG + Medkit + Circular Joystick */}
            <div className="flex flex-col items-start gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="mobile-sprint-btn"
                  aria-pressed={sprinting}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onToggleSprint?.();
                  }}
                  aria-label={sprinting ? 'Stop Running' : 'Run Sprint'}
                  className={`pointer-events-auto touch-none select-none flex h-14 min-w-[84px] items-center justify-center gap-1.5 rounded-full border-2 px-3.5 font-display text-sm font-black uppercase tracking-wider transition ${
                    sprinting
                      ? 'border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-[0_0_20px_rgba(16,185,129,0.75)]'
                      : 'border-[#fde68a]/85 bg-[#0b1220]/92 text-[#fde68a] shadow-[0_6px_16px_rgba(0,0,0,0.55)]'
                  }`}
                >
                  <Footprints className="h-4.5 w-4.5 shrink-0" />
                  <span>{sprinting ? 'RUNNING' : 'RUN'}</span>
                </button>

                <button
                  type="button"
                  data-testid="hud-bag-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onToggleBag();
                  }}
                  aria-label="Open Backpack"
                  className={`${HUD_GLASS} pointer-events-auto touch-none select-none flex h-10 w-10 items-center justify-center rounded-full ${
                    bagOpen ? 'border-[#fde68a] text-[#fde68a]' : 'border-white/25 text-amber-200'
                  }`}
                >
                  <Backpack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  data-testid="mobile-medkit-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onUseBooster();
                  }}
                  aria-label="Use Medkit"
                  className={`${HUD_GLASS} pointer-events-auto touch-none select-none relative flex h-11 w-11 items-center justify-center rounded-full ${
                    boosterReady ? 'border-emerald-300/90 text-emerald-300' : 'opacity-55 border-white/15 text-slate-400'
                  }`}
                >
                  <Plus className="h-5 w-5 stroke-[3]" />
                  <span className="absolute -top-1 -right-1 rounded-full bg-emerald-600 px-1 font-mono text-[8px] font-black text-white">
                    {p.boosterCount}
                  </span>
                </button>
              </div>

              <div className="flex items-end gap-2">
                <div
                  onPointerDown={(e) => startClusterDrag('joystick', e)}
                  onPointerMove={moveClusterDrag}
                  onPointerUp={endClusterDrag}
                  onPointerCancel={endClusterDrag}
                  onTouchStart={handleJoyStart}
                  onTouchMove={handleJoyMove}
                  onTouchEnd={handleJoyEnd}
                  onTouchCancel={handleJoyEnd}
                  style={{
                    transform: `translate(${hudLayout.joystickX}px, ${hudLayout.joystickY}px) scale(${hudLayout.joystickScale})`,
                    opacity: joyVisualOrigin && !hudEditMode ? 0.18 : 1,
                  }}
                  className={`${HUD_GLASS} pointer-events-auto relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full touch-none ${
                    hudEditMode ? 'border-2 border-dashed border-[#fde68a] cursor-grab' : ''
                  }`}
                >
                  <div className="h-12 w-12 rounded-full border border-white/50 bg-white/25 shadow-lg" />
                  {hudEditMode && (
                    <span className="absolute -top-5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#fde68a]">
                      MOVE
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="mobile-left-fire-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onFireHoldChange(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    onFireHoldChange(false);
                  }}
                  onPointerCancel={() => onFireHoldChange(false)}
                  onPointerLeave={() => onFireHoldChange(false)}
                  aria-label="Secondary Left Fire Button"
                  className="pointer-events-auto touch-none select-none mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-rose-200/85 bg-gradient-to-br from-rose-500/92 to-red-700/95 font-display text-[11px] font-black text-white shadow-[0_0_16px_rgba(244,63,94,0.55)]"
                >
                  <Flame className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Bottom-Center: SINGLE 200 HP Bar + Thin Unlabeled Blue Armor Line */}
            <div
              data-testid="hud-health-bar"
              className={`${HUD_GLASS} mb-1 hidden min-[480px]:flex w-full max-w-[232px] flex-col gap-1 px-3 py-2 pointer-events-none`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] leading-none">
                <Shield className="h-3.5 w-3.5 text-emerald-300" />
                <span className="font-bold tabular-nums text-white">
                  {hpState.current} <span className="text-slate-400">/ {hpState.max} HP</span>
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/15 bg-black/70">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${hpBarGradient} transition-all duration-150`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-black/55">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                  style={{ width: `${armorPct}%` }}
                />
              </div>
            </div>

            {/* Right Thumb Clean Circular Combat Cluster (no keyboard text, no ammo on FIRE!) */}
            <div
              onPointerDown={(e) => startClusterDrag('combat', e)}
              onPointerMove={moveClusterDrag}
              onPointerUp={endClusterDrag}
              onPointerCancel={endClusterDrag}
              style={{
                transform: `translate(${hudLayout.combatX}px, ${hudLayout.combatY}px) scale(${hudLayout.combatScale})`,
                transformOrigin: 'bottom right',
              }}
              className={`pointer-events-auto flex flex-col items-end gap-2 ${
                hudEditMode ? 'rounded-2xl border-2 border-dashed border-[#fde68a] p-1.5 cursor-grab' : ''
              }`}
            >
              {/* Row 1: Interact, Grenade, Special, Reload */}
              <div className="flex items-center gap-1.5">
                {(nearDoorPrompt || nearVehiclePrompt || p.phase === 'driving') && (
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      if (!hudEditMode) onInteract();
                    }}
                    onClick={() => !hudEditMode && onInteract()}
                    aria-label="Interact Vehicle or Door"
                    className={`${HUD_GLASS} flex h-11 w-11 items-center justify-center rounded-full border-[#fde68a]/80 text-[#fde68a]`}
                  >
                    {nearVehiclePrompt || p.phase === 'driving' ? (
                      <Car className="h-4.5 w-4.5" />
                    ) : (
                      <DoorOpen className="h-4.5 w-4.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (!hudEditMode) onThrowGrenade();
                  }}
                  onClick={() => !hudEditMode && onThrowGrenade()}
                  aria-label="Throw Grenade"
                  className={`${HUD_GLASS} relative flex h-11 w-11 items-center justify-center rounded-full ${
                    grenadeReady ? 'border-orange-300/80 text-orange-300' : 'text-slate-400'
                  }`}
                >
                  <Flame className="h-4.5 w-4.5" />
                  <span className="absolute -top-1 -right-1 rounded-full bg-black/85 px-1 font-mono text-[8.5px] font-bold text-white">
                    {p.grenadeCount}
                  </span>
                </button>
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (!hudEditMode) onTriggerSpecial();
                  }}
                  onClick={() => !hudEditMode && onTriggerSpecial()}
                  aria-label="Special Ability"
                  className={`${HUD_GLASS} flex h-11 w-11 items-center justify-center rounded-full ${
                    specialReady ? 'border-[#fde68a] text-[#fde68a]' : 'text-slate-400'
                  }`}
                >
                  <Sparkles className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (!hudEditMode) onReload();
                  }}
                  onClick={() => !hudEditMode && onReload()}
                  aria-label="Reload"
                  className={`${HUD_GLASS} flex h-11 w-11 items-center justify-center rounded-full text-white`}
                >
                  <RotateCw className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Row 2: Scope, Sit/Crouch, Jump, Clean FIRE */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (!hudEditMode) onToggleAds();
                  }}
                  onClick={() => !hudEditMode && onToggleAds()}
                  aria-label="Toggle Scope"
                  className={`${HUD_GLASS} flex h-12 w-12 items-center justify-center rounded-full ${
                    p.ads ? 'border-cyan-300 text-cyan-200' : 'text-white'
                  }`}
                >
                  <Crosshair className="h-5 w-5" />
                </button>
                {p.ads ? (
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      if (!hudEditMode) onCycleZoom();
                    }}
                    onClick={() => !hudEditMode && onCycleZoom()}
                    aria-label="Cycle Scope Zoom"
                    className={`${HUD_GLASS} flex h-12 w-12 items-center justify-center rounded-full text-cyan-200`}
                  >
                    <ZoomIn className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      if (hudEditMode) return;
                      if (p.crouching) {
                        onToggleProne();
                      } else {
                        onToggleCrouch();
                      }
                    }}
                    onClick={() => !hudEditMode && (p.crouching ? onToggleProne() : onToggleCrouch())}
                    aria-label="Crouch or Prone"
                    className={`${HUD_GLASS} flex h-12 w-12 items-center justify-center rounded-full ${
                      p.prone || p.crouching ? 'border-[#fde68a] text-[#fde68a]' : 'text-white'
                    }`}
                  >
                    <ArrowDown className="h-5 w-5" />
                  </button>
                )}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onJump();
                  }}
                  aria-label="Jump"
                  className={`${HUD_GLASS} touch-none select-none flex h-12 w-12 items-center justify-center rounded-full text-white`}
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  data-testid="mobile-right-fire-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (!hudEditMode) onFireHoldChange(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    onFireHoldChange(false);
                  }}
                  onPointerCancel={() => onFireHoldChange(false)}
                  onPointerLeave={() => onFireHoldChange(false)}
                  aria-label="Fire Weapon"
                  className="touch-none select-none flex h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-rose-200/90 bg-gradient-to-br from-rose-500 to-red-700 font-display text-base font-black text-white shadow-[0_0_24px_rgba(244,63,94,0.65)]"
                >
                  FIRE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MATCH SCOREBOARD OVERLAY ([Tab]) */}
      {scoreboardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match Scoreboard"
          data-testid="in-game-scoreboard-modal"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
        >
          <div className={`${HUD_GLASS} w-full max-w-xl p-5 space-y-4`}>
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
              <div>
                <div className="font-mono text-[9px] tracking-[0.2em] uppercase" style={{ color: mapTheme.accentHex }}>
                  {mapTheme.name} · {sim.mode.toUpperCase()} · {elapsedMins}:{String(elapsedSecs).padStart(2, '0')}
                </div>
                <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase">
                  Tactical Scoreboard
                </h2>
              </div>
              <button
                type="button"
                onClick={onToggleScoreboard}
                className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/12 bg-black/45">
              <div className="grid grid-cols-5 border-b border-white/10 px-3 py-2 font-mono text-[9px] text-slate-400 uppercase">
                <span className="col-span-2">OPERATIVE</span>
                <span className="text-right">KILLS</span>
                <span className="text-right">HS</span>
                <span className="text-right">DAMAGE</span>
              </div>
              <div className="grid grid-cols-5 items-center bg-[#f5b027]/12 px-3 py-2.5 font-mono text-xs text-white">
                <div className="col-span-2">
                  <div className="font-bold uppercase">{playerName} (YOU)</div>
                  <div className="text-[9px] text-amber-200 uppercase">
                    {op.firstName} · {weapon.name}
                  </div>
                </div>
                <div className="text-right font-bold">{p.kills}</div>
                <div className="text-right font-bold text-[#fde68a]">{p.headshots}</div>
                <div className="text-right font-bold text-cyan-200">{Math.round(p.damageDealt)}</div>
              </div>
              {remotePlayers.map((rp) => (
                <div
                  key={rp.id}
                  className="grid grid-cols-5 items-center border-t border-white/10 px-3 py-2 font-mono text-xs text-slate-200"
                >
                  <div className="col-span-2">
                    <div className="font-bold uppercase">{rp.name}</div>
                    <div className="text-[9px] text-emerald-300 uppercase">{rp.operatorId} · SQUAD</div>
                  </div>
                  <div className="text-right">—</div>
                  <div className="text-right">—</div>
                  <div className="text-right text-emerald-300">{Math.ceil(rp.hp)} HP</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5">
                <div className="text-slate-400">MISSION STAGE</div>
                <div className="mt-0.5 font-bold text-white uppercase">{sim.mission.title}</div>
              </div>
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5">
                <div className="text-slate-400">HOSTILES ACTIVE</div>
                <div className="mt-0.5 font-bold text-rose-300">{aliveBots}</div>
              </div>
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5">
                <div className="text-slate-400">TACTICAL GEAR</div>
                <div className="mt-0.5 truncate font-bold text-cyan-200 uppercase">
                  {grenadeSpec.name.split(' ')[0]} · {boosterSpec.name.split(' ')[0]}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME LOADOUT BAG MODAL ([B] / [I] / BAG Button) */}
      {bagOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Field Loadout Bag"
          data-testid="in-game-bag-modal"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
        >
          <div className={`${HUD_GLASS} max-h-[86vh] w-full max-w-xl overflow-y-auto p-5 space-y-4`}>
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2">
                <Backpack className="h-5 w-5 text-[#fde68a]" />
                <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase">
                  Tactical Loadout Bag
                </h2>
              </div>
              <button
                type="button"
                onClick={onToggleBag}
                className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Weapons */}
            <div>
              <div className="mb-1.5 font-mono text-[10px] tracking-[0.18em] text-amber-200 uppercase">
                ACTIVE WEAPON SLOT
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {WEAPON_LIST.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSwitchWeapon(w.id)}
                    className={`rounded-xl border px-2.5 py-2 text-left font-mono text-[10px] uppercase cursor-pointer ${
                      w.id === p.weaponId
                        ? 'border-[#fde68a] bg-[#f5b027]/25 text-white font-bold'
                        : 'border-white/12 bg-black/40 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <div>{w.name}</div>
                    <div className="text-[9px] text-slate-400">{w.category}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Tactical Gear Live Swap */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-xl border border-orange-300/25 bg-black/40 p-2.5 space-y-1">
                <div className="font-mono text-[9px] text-orange-300 uppercase">
                  {showTouchControls ? 'GRENADE' : 'GRENADE [G]'}
                </div>
                {GRENADE_LIST.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChangeTacticalGear({ ...sim.tacticalGear, grenadeId: g.id })}
                    className={`block w-full rounded-lg px-2 py-1 text-left font-mono text-[9px] uppercase cursor-pointer ${
                      sim.tacticalGear.grenadeId === g.id
                        ? 'bg-orange-500/25 text-white font-bold'
                        : 'text-slate-300'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-emerald-300/25 bg-black/40 p-2.5 space-y-1">
                <div className="font-mono text-[9px] text-emerald-300 uppercase">
                  {showTouchControls ? 'BOOSTER' : 'BOOSTER [X]'}
                </div>
                {BOOSTER_LIST.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChangeTacticalGear({ ...sim.tacticalGear, boosterId: b.id })}
                    className={`block w-full rounded-lg px-2 py-1 text-left font-mono text-[9px] uppercase cursor-pointer ${
                      sim.tacticalGear.boosterId === b.id
                        ? 'bg-emerald-500/25 text-white font-bold'
                        : 'text-slate-300'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Field Attachments */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5 space-y-1">
                <div className="font-mono text-[9px] text-cyan-200 uppercase">MUZZLE</div>
                {(['standard', 'suppressor', 'compensator'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeAttachments({ ...sim.weaponAttachments, muzzle: m })}
                    className={`block w-full rounded-lg px-2 py-1 text-left font-mono text-[9px] uppercase cursor-pointer ${
                      sim.weaponAttachments.muzzle === m ? 'bg-cyan-400/25 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5 space-y-1">
                <div className="font-mono text-[9px] text-cyan-200 uppercase">OPTIC</div>
                {(['iron', 'holo', 'sniper_8x'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => onChangeAttachments({ ...sim.weaponAttachments, optic: o })}
                    className={`block w-full rounded-lg px-2 py-1 text-left font-mono text-[9px] uppercase cursor-pointer ${
                      sim.weaponAttachments.optic === o ? 'bg-cyan-400/25 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    {o.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-white/12 bg-black/40 p-2.5 space-y-1">
                <div className="font-mono text-[9px] text-cyan-200 uppercase">GRIP</div>
                {(['standard', 'angled', 'laser'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeAttachments({ ...sim.weaponAttachments, grip: g })}
                    className={`block w-full rounded-lg px-2 py-1 text-left font-mono text-[9px] uppercase cursor-pointer ${
                      sim.weaponAttachments.grip === g ? 'bg-cyan-400/25 text-white font-bold' : 'text-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Cybernetic Implant & Visor Tint Swap */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-cyan-200 uppercase">
                <Cpu className="h-3.5 w-3.5" />
                CYBERNETIC IMPLANT &amp; VISOR
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {IMPLANT_LIST.map((imp) => (
                  <button
                    key={imp.id}
                    type="button"
                    onClick={() => onChangeImplant(imp.id)}
                    className={`rounded-xl border px-2.5 py-1.5 text-left font-mono text-[10px] uppercase cursor-pointer ${
                      sim.implantId === imp.id
                        ? 'border-cyan-300 bg-cyan-400/25 text-white font-bold'
                        : 'border-white/12 bg-black/40 text-slate-300'
                    }`}
                  >
                    <div>{imp.name}</div>
                    <div className="text-[9px] text-cyan-200/80">{imp.bonusLabel}</div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {VISOR_TINT_LIST.map((vt) => (
                  <button
                    key={vt.id}
                    type="button"
                    onClick={() => onChangeTacticalGear({ ...sim.tacticalGear, visorTintId: vt.id })}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[9px] uppercase cursor-pointer ${
                      sim.visorTintId === vt.id
                        ? 'border-cyan-300 bg-cyan-400/25 text-white font-bold'
                        : 'border-white/12 bg-black/40 text-slate-300'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: vt.tintHex }} />
                    {vt.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME EMOTE WHEEL ([T] / EMOTE Button) */}
      {emoteWheelOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Emote Wheel"
          data-testid="in-game-emote-modal"
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
        >
          <div className={`${HUD_GLASS} w-full max-w-md p-5 space-y-3`}>
            <div className="flex items-center justify-between border-b border-white/15 pb-2">
              <span className="font-display text-2xl font-black tracking-wider text-white uppercase">
                {showTouchControls ? 'Emote Wheel' : 'Emote Wheel [T]'}
              </span>
              <button
                type="button"
                onClick={onToggleEmoteWheel}
                className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {EMOTE_LIST.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => {
                    onTriggerEmote(em.id);
                    onToggleEmoteWheel();
                  }}
                  className="rounded-xl border border-white/15 bg-black/45 p-2.5 text-left hover:border-[#fde68a] hover:bg-[#f5b027]/20 cursor-pointer"
                >
                  <div className="font-display text-lg font-bold text-white uppercase">{em.name}</div>
                  <div className="font-mono text-[9px] text-amber-200 uppercase">{em.tag}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const MemoTacticalHud = React.memo(TacticalHud);
export default MemoTacticalHud;
