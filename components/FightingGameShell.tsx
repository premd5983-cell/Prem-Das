'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AppFlowState,
  BACKPACKS,
  BackpackId,
  createEmptyWorldInput,
  DEFAULT_GAME_SETTINGS,
  DEFAULT_HUD_LAYOUT,
  DEFAULT_PLAYER_PROFILE,
  DEFAULT_TACTICAL_GEAR,
  DEFAULT_WEAPON_ATTACHMENTS,
  DropZoneId,
  EmoteId,
  GameMode,
  GameSettings,
  HudLayoutConfig,
  IMPLANTS,
  ImplantId,
  MAP_THEMES,
  MapThemeId,
  MenuTab,
  OPERATORS,
  OPERATOR_SKINS,
  OperatorId,
  OperatorSkinId,
  PETS,
  PetId,
  PlayerProfileData,
  RemotePlayerRenderState,
  TacticalGearLoadout,
  VEHICLES,
  VEHICLE_SKINS,
  VehicleId,
  VehicleSkinId,
  VISOR_TINTS,
  VisorTintId,
  WEAPONS,
  WEAPON_LIST,
  WEAPON_SKINS,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
  WorldSimState,
} from '@/lib/world/types';
import {
  createWorldSimState,
  findNearestDoor,
  findNearestLoot,
  findNearestVehicle,
  stepWorldSimulation,
  switchPlayerWeapon,
  triggerJumpFromPlane,
  triggerPlayerEmote,
} from '@/lib/world/physics';
import { OpenWorldSceneRenderer, ShowcaseKind } from '@/lib/three/openWorldScene';
import {
  DEFAULT_INDEPENDENT_YAWS,
  detectTouchDevice,
  mergeLoadoutSources,
  sanitizeLoadout,
  stepIndependentYaws,
  type IndependentYawState,
  type LobbyViewMode,
  type ShowcaseObjectTarget,
} from '@/lib/world/deviceAndLoadout';
import { TacticalAudioEngine } from '@/lib/audio/tacticalAudio';
import { MultiplayerClient } from '@/lib/multiplayer/client';
import { SquadVoiceChat, type SquadVoiceSnapshot } from '@/lib/multiplayer/voiceChat';
import {
  auth,
  completeGoogleRedirectSignIn,
  formatFirebaseAuthError,
  logOut,
  signInWithGoogle,
} from '@/src/lib/firebase';
import {
  fetchFirestoreLeaderboard,
  loadOrBootstrapFirestoreAccount,
  recordFirestoreMatchResult,
  removeFriendship,
  respondToFriendRequest,
  respondToSquadInvite,
  searchPlayersByCallsign,
  sendFriendRequest,
  sendSquadInvite,
  setPlayerPresence,
  subscribeSocialRealtime,
  syncLoadoutToFirestore,
  type FirestorePlayerProfile,
  type FriendRecord,
  type FriendRequestRecord,
  type SquadInviteRecord,
} from '@/lib/firebase/gameDataService';
import dynamic from 'next/dynamic';
import { CloudProfileSummary, LeaderboardEntry, MainMenuHub } from './MainMenuHub';
import type { DamagePopup, HudSnapshot } from './TacticalHud';
import { MapsQuotaBanner, MatchBackdrop, PortraitRotateOverlay } from './FightingShellOverlays';
import { createShellKeyHandlers } from './shellKeybindings';
import {
  bearingDegToStereoPan,
  computeFootstepIntervalSec,
  computeRelativeBearingDeg,
  LOBBY_CAMERA_PRESETS,
  resolveKillStreakBanner,
  type DirectionalCue,
  type KillStreakBannerInfo,
  type LobbyCameraPresetId,
} from '@/lib/world/combatFeedback';

const LoadingAndStartScreen = dynamic(
  () => import('./LoadingAndStartScreen').then((m) => m.LoadingAndStartScreen),
  { ssr: false },
);
const TacticalHud = dynamic(() => import('./TacticalHud'), { ssr: false });
const InteractiveMapModal = dynamic(
  () => import('./InteractiveMapModal').then((m) => m.InteractiveMapModal),
  { ssr: false },
);
const StatusModal = dynamic(() => import('./StatusModal'), { ssr: false });

const STORAGE_KEY = 'iron_regime_profile_v4';

export function FightingGameShell({ googleMapsApiKey = '' }: { googleMapsApiKey?: string }) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<OpenWorldSceneRenderer | null>(null);
  const audioRef = useRef<TacticalAudioEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const voiceChatRef = useRef<SquadVoiceChat | null>(null);
  const simRef = useRef<WorldSimState | null>(null);

  // Show full-bleed hero banner first while WebGL compiles in the background, then auto-enter Day lobby
  const [flowState, setFlowState] = useState<AppFlowState>('loading');
  const [activeTab, setActiveTab] = useState<MenuTab>('deploy');
  const [armoryInspectMode, setArmoryInspectMode] = useState<'weapon' | 'implant'>('weapon');
  const [mode, setMode] = useState<GameMode>('solo');
  const [mapThemeId, setMapThemeId] = useState<MapThemeId>('tokyo');
  const [dropZoneId, setDropZoneId] = useState<DropZoneId>('valkyrie_village');

  const [operatorId, setOperatorId] = useState<OperatorId>('kaelen');
  const [operatorSkinId, setOperatorSkinId] = useState<OperatorSkinId>('night_ops');
  const [implantId, setImplantId] = useState<ImplantId>('neural_reflex');
  const [visorTintId, setVisorTintId] = useState<VisorTintId>('ice_cyan');
  const [tacticalGear, setTacticalGear] = useState<TacticalGearLoadout>({ ...DEFAULT_TACTICAL_GEAR });
  const [teammateOperatorId, setTeammateOperatorId] = useState<OperatorId>('valkyra');
  const [weaponId, setWeaponId] = useState<WeaponId>('m4a1');
  const [weaponSkinId, setWeaponSkinId] = useState<WeaponSkinId>('matte_carbon');
  const [weaponAttachments, setWeaponAttachments] = useState<WeaponAttachments>({
    ...DEFAULT_WEAPON_ATTACHMENTS,
  });
  const [backpackId, setBackpackId] = useState<BackpackId>('tactical_pack');
  const [vehicleId, setVehicleId] = useState<VehicleId>('raptor');
  const [vehicleSkinId, setVehicleSkinId] = useState<VehicleSkinId>('obsidian');
  const [petId, setPetId] = useState<PetId>('dragon');
  const [lobbyEmote, setLobbyEmote] = useState<EmoteId>('none');

  const [settings, setSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [hudLayout, setHudLayout] = useState<HudLayoutConfig>({ ...DEFAULT_HUD_LAYOUT });
  const [hudEditMode, setHudEditMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [mobileSprinting, setMobileSprinting] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isPortraitPhone, setIsPortraitPhone] = useState(false);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  // Overlays: Interactive Tactical Map [M], Field Loadout Bag [B], Emote Wheel [T], Scoreboard [Tab]
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [bagModalOpen, setBagModalOpen] = useState(false);
  const [emoteWheelOpen, setEmoteWheelOpen] = useState(false);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);

  // Google Maps Case A Quota Exceeded Banner (preserved)
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Weapon Mastery + Callsign + Persistent Operative Profile + AI Squad Bot + 360° Showcase Spin
  const [playerName, setPlayerName] = useState('RONIN-01');
  const [profile, setProfile] = useState<PlayerProfileData>({
    ...DEFAULT_PLAYER_PROFILE,
    dailyMissions: DEFAULT_PLAYER_PROFILE.dailyMissions.map((m) => ({ ...m })),
  });
  const [botTeammateEnabled, setBotTeammateEnabled] = useState(false);
  const [showcaseAutoRotate, setShowcaseAutoRotate] = useState(false);
  const [lobbyCameraPreset, setLobbyCameraPreset] = useState<LobbyCameraPresetId>('hero');
  const [weaponMastery, setWeaponMastery] = useState<Record<WeaponId, { kills: number; headshots: number }>>({
    m4a1: { kills: 0, headshots: 0 },
    ak47: { kills: 0, headshots: 0 },
    scar_h: { kills: 0, headshots: 0 },
    mp5sd: { kills: 0, headshots: 0 },
    vector: { kills: 0, headshots: 0 },
    m24: { kills: 0, headshots: 0 },
    awm: { kills: 0, headshots: 0 },
    m870: { kills: 0, headshots: 0 },
    deagle: { kills: 0, headshots: 0 },
  });

  // Multiplayer room state + Region + Live RTT Ping + Host/Ready + WebRTC Voice
  const [region, setRegion] = useState('asia-se');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [mpConnected, setMpConnected] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomMode, setRoomMode] = useState<'coop' | '1v1' | null>(null);
  const [roomHostId, setRoomHostId] = useState<string | null>(null);
  const [localMpPlayerId, setLocalMpPlayerId] = useState<string>('');
  const [localReady, setLocalReady] = useState(false);
  const [roomPlayers, setRoomPlayers] = useState<Array<{ id: string; name: string; operatorId: string; ready?: boolean }>>([]);
  const [publicRooms, setPublicRooms] = useState<
    Array<{ code: string; mode: 'coop' | '1v1'; region?: string; players: number; maxPlayers: number }>
  >([]);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [mpError, setMpError] = useState<string | null>(null);
  const [lobbyViewMode, setLobbyViewMode] = useState<LobbyViewMode>('live');
  const [voiceState, setVoiceState] = useState<SquadVoiceSnapshot>({
    joined: false,
    micMuted: false,
    localSpeaking: false,
    error: null,
    peers: [],
  });

  // Firebase Auth & Firestore Social/Cloud Profile state
  const [signedInUser, setSignedInUser] = useState<{ uid: string; email: string; displayName: string } | null>(null);
  const [firestoreProfile, setFirestoreProfile] = useState<FirestorePlayerProfile | null>(null);
  const firestoreProfileRef = useRef<FirestorePlayerProfile | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudProfileSummary | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequestRecord[]>([]);
  const [incomingSquadInvites, setIncomingSquadInvites] = useState<SquadInviteRecord[]>([]);
  const [friendSearchResults, setFriendSearchResults] = useState<
    Array<{ uid: string; callsign: string; level: number; online: boolean; activeRoomCode: string }>
  >([]);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);
  const matchSubmittedRef = useRef(false);

  // Live HUD snapshot
  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot | null>(null);

  // Mutable refs for 60Hz Three.js & physics loop
  const flowRef = useRef(flowState);
  const tabRef = useRef(activeTab);
  const armoryInspectRef = useRef(armoryInspectMode);
  const lobbyViewModeRef = useRef<LobbyViewMode>('live');
  const mapThemeRef = useRef(mapThemeId);
  const hasHydratedStorageRef = useRef(false);
  const localUpdatedAtRef = useRef<string | null>(null);
  const settingsRef = useRef(settings);
  const modalOpenRef = useRef(false);
  const loadoutRef = useRef({
    operatorId,
    operatorSkinId,
    implantId,
    visorTintId,
    tacticalGear,
    teammateOperatorId,
    weaponId,
    weaponSkinId,
    weaponAttachments,
    backpackId,
    vehicleId,
    vehicleSkinId,
    petId,
    lobbyEmote,
  });

  // Independent per-object 360° viewer rotation, inertia & zoom refs
  const showcaseYawsRef = useRef<IndependentYawState>({ ...DEFAULT_INDEPENDENT_YAWS });
  const showcaseYawVelsRef = useRef<IndependentYawState>({
    operator: 0,
    pet: 0,
    vehicle: 0,
    weapon: 0,
    backpack: 0,
    implant: 0,
  });
  const dragTargetRef = useRef<ShowcaseObjectTarget | null>(null);
  const showcasePitchRef = useRef(0.08);
  const showcaseZoomRef = useRef(1.0);
  const showcaseAutoRotateRef = useRef(false);
  const botTeammateEnabledRef = useRef(false);
  const lootPickedThisMatchRef = useRef(0);
  const isDraggingStageRef = useRef(false);
  const lastDragPosRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef(1.0);

  // Input refs
  const keysRef = useRef<Set<string>>(new Set());
  const mouseDownLeftRef = useRef(false);
  const mouseDownRightRef = useRef(false);
  const adsToggleRef = useRef(false);
  const crouchToggleRef = useRef(false);
  const proneToggleRef = useRef(false);
  const sprintToggleRef = useRef(false);
  const touchMoveRef = useRef({ forward: 0, right: 0 });
  const pendingLookRef = useRef({ yaw: 0, pitch: 0 });
  const pendingOnceRef = useRef({
    jump: false,
    fireJustPressed: false,
    cycleZoom: false,
    reload: false,
    interact: false,
    pickup: false,
    ping: false,
    special: false,
    throwGrenade: false,
    useBooster: false,
    melee: false,
    horn: false,
    toggleLights: false,
  });

  const remotePlayersRef = useRef<RemotePlayerRenderState[]>([]);
  const roomCodeRef = useRef<string | null>(null);
  const sharedBotKillsRef = useRef(0);
  const killFeedRef = useRef<Array<{ id: number; text: string; headshot: boolean }>>([]);
  const killFeedSeqRef = useRef(1);
  const damagePopupsRef = useRef<Array<DamagePopup & { createdAt: number }>>([]);
  const damageSeqRef = useRef(1);
  const directionalCuesRef = useRef<Array<DirectionalCue & { expiresAt: number }>>([]);
  const cueSeqRef = useRef(1);
  const killComboRef = useRef<{
    count: number;
    lastKillAt: number;
    banner: KillStreakBannerInfo | null;
    bannerExpiresAt: number;
  }>({ count: 0, lastKillAt: 0, banner: null, bannerExpiresAt: 0 });
  const playerStepAccumRef = useRef(0);
  const enemyStepAccumRef = useRef(0);
  const runtimeErrorsRef = useRef<{ count: number; last: string | null }>({ count: 0, last: null });
  const fpsCounterRef = useRef({ frames: 0, accum: 0, lastFps: 60 });

  const recordRuntimeError = useCallback((context: string, err: unknown) => {
    const msg = err instanceof Error ? `${context}: ${err.message}` : `${context}: ${String(err)}`;
    runtimeErrorsRef.current = {
      count: runtimeErrorsRef.current.count + 1,
      last: msg.slice(0, 140),
    };
  }, []);

  const requestLandscapeFullscreen = useCallback(() => {
    try {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (!hasTouch) return;
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined;
      orient?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Safe fallback when browser restricts fullscreen or orientation lock
    }
  }, []);

  useEffect(() => {
    flowRef.current = flowState;
    if (flowState !== 'playing') {
      sprintToggleRef.current = false;
      keysRef.current.clear();
      mouseDownLeftRef.current = false;
      mouseDownRightRef.current = false;
      audioRef.current?.stopVehicleAudio();
      queueMicrotask(() => setMobileSprinting(false));
    }
  }, [flowState]);
  useEffect(() => {
    tabRef.current = activeTab;
  }, [activeTab]);
  useEffect(() => {
    armoryInspectRef.current = armoryInspectMode;
  }, [armoryInspectMode]);
  useEffect(() => {
    lobbyViewModeRef.current = lobbyViewMode;
  }, [lobbyViewMode]);
  useEffect(() => {
    modalOpenRef.current = mapModalOpen || bagModalOpen || emoteWheelOpen || scoreboardOpen || hudEditMode;
  }, [mapModalOpen, bagModalOpen, emoteWheelOpen, scoreboardOpen, hudEditMode]);
  useEffect(() => {
    mapThemeRef.current = mapThemeId;
    rendererRef.current?.setMapTheme(mapThemeId);
  }, [mapThemeId]);
  useEffect(() => {
    showcaseAutoRotateRef.current = showcaseAutoRotate;
  }, [showcaseAutoRotate]);
  useEffect(() => {
    botTeammateEnabledRef.current = botTeammateEnabled;
  }, [botTeammateEnabled]);
  useEffect(() => {
    settingsRef.current = settings;
    audioRef.current?.setChannelVolumes({
      master: settings.masterVolume,
      music: settings.musicVolume,
      sfx: settings.sfxVolume,
      voice: settings.voiceVolume,
    });
    voiceChatRef.current?.setOutputVolume(settings.voiceVolume * settings.masterVolume);
    rendererRef.current?.setVisualSettings({
      bloodIntensity: settings.bloodIntensity,
      fovBase: settings.fovBase,
      graphicsQuality: settings.graphicsQuality,
      cameraMode: settings.cameraMode,
      timeOfDay: settings.timeOfDay,
    });
  }, [settings]);
  useEffect(() => {
    rendererRef.current?.setActivePet(petId);
  }, [petId]);
  useEffect(() => {
    firestoreProfileRef.current = firestoreProfile;
  }, [firestoreProfile]);
  useEffect(() => {
    loadoutRef.current = {
      operatorId,
      operatorSkinId,
      implantId,
      visorTintId,
      tacticalGear,
      teammateOperatorId,
      weaponId,
      weaponSkinId,
      weaponAttachments,
      backpackId,
      vehicleId,
      vehicleSkinId,
      petId,
      lobbyEmote,
    };
  }, [
    operatorId,
    operatorSkinId,
    implantId,
    visorTintId,
    tacticalGear,
    teammateOperatorId,
    weaponId,
    weaponSkinId,
    weaponAttachments,
    backpackId,
    vehicleId,
    vehicleSkinId,
    petId,
    lobbyEmote,
  ]);

  // Auto-detect Android phone / mobile touch device vs Windows PC desktop
  useEffect(() => {
    const checkMobile = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const hasCoarse = typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)').matches : false;
      const env = detectTouchDevice({
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
        hasCoarsePointer: hasCoarse,
        hasOntouchstart: 'ontouchstart' in window,
        width: w,
        height: h,
      });
      setIsMobileViewport(env.isTouchMobile);
      setIsPortraitPhone(env.isPortraitPhone);
      if (!env.isPortraitPhone) setPortraitDismissed(false);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    window.addEventListener('orientationchange', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('orientationchange', checkMobile);
    };
  }, []);

  // Global uncaught error & rejection listener for hidden Debug Overlay telemetry
  useEffect(() => {
    const onWinErr = (e: ErrorEvent) => {
      recordRuntimeError('Runtime', e.error ?? e.message);
    };
    const onUnhandled = (e: PromiseRejectionEvent) => {
      recordRuntimeError('Promise', e.reason);
    };
    window.addEventListener('error', onWinErr);
    window.addEventListener('unhandledrejection', onUnhandled);
    return () => {
      window.removeEventListener('error', onWinErr);
      window.removeEventListener('unhandledrejection', onUnhandled);
    };
  }, [recordRuntimeError]);

  // Preserve Google Maps quota exceeded event listener
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Load saved local preferences in a microtask while blocking save writes until hydration finishes
  useEffect(() => {
    if (hasHydratedStorageRef.current) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || hasHydratedStorageRef.current) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('iron_regime_profile_v3');
        if (raw) {
          const saved = JSON.parse(raw) as Partial<{
            playerName: string;
            operatorId: OperatorId;
            operatorSkinId: OperatorSkinId;
            implantId: ImplantId;
            visorTintId: VisorTintId;
            tacticalGear: TacticalGearLoadout;
            weaponId: WeaponId;
            weaponSkinId: WeaponSkinId;
            weaponAttachments: WeaponAttachments;
            backpackId: BackpackId;
            vehicleId: VehicleId;
            vehicleSkinId: VehicleSkinId;
            petId: PetId;
            mapThemeId: MapThemeId;
            updatedAt: string;
            region: string;
            settings: Partial<GameSettings>;
            hudLayout: Partial<HudLayoutConfig>;
            profile: Partial<PlayerProfileData>;
            botTeammateEnabled: boolean;
          }>;
          const clean = sanitizeLoadout(saved);
          if (saved.updatedAt) localUpdatedAtRef.current = saved.updatedAt;
          if (saved.playerName) setPlayerName(saved.playerName);
          setOperatorId(clean.operatorId);
          setOperatorSkinId(clean.operatorSkinId);
          setImplantId(clean.implantId);
          setVisorTintId(clean.visorTintId);
          setWeaponId(clean.weaponId);
          setWeaponSkinId(clean.weaponSkinId);
          setBackpackId(clean.backpackId);
          setVehicleId(clean.vehicleId);
          setVehicleSkinId(clean.vehicleSkinId);
          setPetId(clean.petId);
          setMapThemeId(clean.mapThemeId);
          mapThemeRef.current = clean.mapThemeId;
          loadoutRef.current = {
            ...loadoutRef.current,
            operatorId: clean.operatorId,
            operatorSkinId: clean.operatorSkinId,
            implantId: clean.implantId,
            visorTintId: clean.visorTintId,
            weaponId: clean.weaponId,
            weaponSkinId: clean.weaponSkinId,
            backpackId: clean.backpackId,
            vehicleId: clean.vehicleId,
            vehicleSkinId: clean.vehicleSkinId,
            petId: clean.petId,
          };
          if (saved.tacticalGear) setTacticalGear({ ...DEFAULT_TACTICAL_GEAR, ...saved.tacticalGear });
          if (saved.weaponAttachments) setWeaponAttachments(saved.weaponAttachments);
          if (saved.region) setRegion(saved.region);
          if (saved.settings) {
            const migratedDay = Boolean((saved as { dayDefaultMigratedV6?: boolean }).dayDefaultMigratedV6);
            setSettings((prev) => ({
              ...prev,
              ...saved.settings,
              timeOfDay: migratedDay ? (saved.settings?.timeOfDay ?? 'day') : 'day',
            }));
          }
          if (saved.hudLayout) setHudLayout((prev) => ({ ...prev, ...saved.hudLayout }));
          if (typeof saved.botTeammateEnabled === 'boolean') setBotTeammateEnabled(saved.botTeammateEnabled);
          if (saved.profile) {
            setProfile((prev) => ({
              ...prev,
              ...saved.profile,
              dailyMissions:
                Array.isArray(saved.profile?.dailyMissions) && saved.profile.dailyMissions.length > 0
                  ? saved.profile.dailyMissions
                  : prev.dailyMissions,
            }));
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        hasHydratedStorageRef.current = true;
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save local preferences + optimistically sync valid loadout to Cloud Firestore when signed in
  useEffect(() => {
    if (!hasHydratedStorageRef.current) return;
    const nowIso = new Date().toISOString();
    localUpdatedAtRef.current = nowIso;
    const clean = sanitizeLoadout({
      operatorId,
      operatorSkinId,
      implantId,
      visorTintId,
      weaponId,
      weaponSkinId,
      backpackId,
      vehicleId,
      vehicleSkinId,
      petId,
      mapThemeId,
    });
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          playerName,
          ...clean,
          tacticalGear,
          weaponAttachments,
          region,
          settings,
          hudLayout,
          profile,
          botTeammateEnabled,
          dayDefaultMigratedV6: true,
          updatedAt: nowIso,
        }),
      );
    } catch {
      // Ignore storage errors
    }

    const fp = firestoreProfileRef.current;
    if (!signedInUser || !fp) return;
    const optimisticPatch = {
      callsign: playerName,
      tagline: profile.tagline,
      ...clean,
      credits: profile.credits,
      xp: profile.xp,
      activeRoomCode: roomCode || '',
      updatedAt: nowIso,
    };
    firestoreProfileRef.current = { ...fp, ...optimisticPatch };
    const timer = setTimeout(() => {
      void syncLoadoutToFirestore(signedInUser.uid, firestoreProfileRef.current || fp, optimisticPatch);
    }, 350);
    return () => clearTimeout(timer);
  }, [
    signedInUser,
    playerName,
    operatorId,
    operatorSkinId,
    implantId,
    visorTintId,
    tacticalGear,
    weaponId,
    weaponSkinId,
    weaponAttachments,
    backpackId,
    vehicleId,
    vehicleSkinId,
    petId,
    mapThemeId,
    region,
    settings,
    hudLayout,
    profile,
    botTeammateEnabled,
    roomCode,
  ]);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const rows = await fetchFirestoreLeaderboard(12);
      setLeaderboard(
        rows.map((r) => ({
          callsign: r.callsign,
          selectedOperator: r.operatorId,
          totalKills: r.kills,
          totalHeadshots: 0,
          totalWins: r.wins,
          matchesPlayed: r.matchesPlayed,
        })),
      );
    } catch {
      // Silent fallback
    }
  }, []);

  // Firebase Auth listener + Redirect completion + Cloud Firestore hydration & real-time Social listeners
  useEffect(() => {
    queueMicrotask(() => {
      void fetchLeaderboard();
      void completeGoogleRedirectSignIn().catch((err) => {
        setAuthError(formatFirebaseAuthError(err));
      });
    });

    let socialUnsub: (() => void) | null = null;

    const unsub = onAuthStateChanged(auth, async (user) => {
      socialUnsub?.();
      socialUnsub = null;

      if (!user) {
        setSignedInUser(null);
        setFirestoreProfile(null);
        setCloudProfile(null);
        setFriends([]);
        setIncomingFriendRequests([]);
        setIncomingSquadInvites([]);
        return;
      }

      setAuthError(null);
      setSignedInUser({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'OPERATOR',
      });

      try {
        const l = loadoutRef.current;
        const loaded = await loadOrBootstrapFirestoreAccount({
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0],
          email: user.email,
          photoURL: user.photoURL,
          defaults: {
            operatorId: l.operatorId,
            operatorSkinId: l.operatorSkinId,
            weaponId: l.weaponId,
            weaponSkinId: l.weaponSkinId,
            backpackId: l.backpackId,
            petId: l.petId,
            vehicleId: l.vehicleId,
            vehicleSkinId: l.vehicleSkinId,
            mapThemeId: mapThemeRef.current,
            implantId: l.implantId,
            visorTintId: l.visorTintId,
            tagline: DEFAULT_PLAYER_PROFILE.tagline,
            credits: DEFAULT_PLAYER_PROFILE.credits,
            xp: DEFAULT_PLAYER_PROFILE.xp,
          },
        });
        const mergedLoadout = mergeLoadoutSources(
          {
            operatorId: l.operatorId,
            operatorSkinId: l.operatorSkinId,
            weaponId: l.weaponId,
            weaponSkinId: l.weaponSkinId,
            backpackId: l.backpackId,
            petId: l.petId,
            vehicleId: l.vehicleId,
            vehicleSkinId: l.vehicleSkinId,
            mapThemeId: mapThemeRef.current,
            implantId: l.implantId,
            visorTintId: l.visorTintId,
            updatedAt: localUpdatedAtRef.current,
          },
          loaded,
        );
        const mergedProfile: FirestorePlayerProfile = { ...loaded, ...mergedLoadout };
        setFirestoreProfile(mergedProfile);
        firestoreProfileRef.current = mergedProfile;
        setCloudProfile({
          callsign: loaded.callsign,
          email: user.email || '',
          totalKills: loaded.kills,
          totalHeadshots: loaded.headshots,
          totalWins: loaded.wins,
          matchesPlayed: loaded.matchesPlayed,
        });
        if (loaded.callsign) setPlayerName(loaded.callsign);
        setOperatorId(mergedLoadout.operatorId);
        setOperatorSkinId(mergedLoadout.operatorSkinId);
        setWeaponId(mergedLoadout.weaponId);
        setWeaponSkinId(mergedLoadout.weaponSkinId);
        setBackpackId(mergedLoadout.backpackId);
        setPetId(mergedLoadout.petId);
        setVehicleId(mergedLoadout.vehicleId);
        setVehicleSkinId(mergedLoadout.vehicleSkinId);
        setMapThemeId(mergedLoadout.mapThemeId);
        setImplantId(mergedLoadout.implantId);
        setVisorTintId(mergedLoadout.visorTintId);
        setTacticalGear((prev) => ({ ...prev, visorTintId: mergedLoadout.visorTintId }));

        void fetchLeaderboard();
        socialUnsub = subscribeSocialRealtime(user.uid, {
          onFriends: setFriends,
          onIncomingRequests: setIncomingFriendRequests,
          onIncomingInvites: setIncomingSquadInvites,
        });
      } catch (err) {
        console.warn('Firestore profile bootstrap warning:', err);
      }
    });

    const onBeforeUnload = () => {
      const fp = firestoreProfileRef.current;
      if (auth.currentUser && fp) {
        void setPlayerPresence(auth.currentUser.uid, fp, false, '');
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      socialUnsub?.();
      unsub();
    };
  }, [fetchLeaderboard]);

  const pushKillFeed = useCallback((text: string, headshot: boolean) => {
    const id = killFeedSeqRef.current++;
    killFeedRef.current = [{ id, text, headshot }, ...killFeedRef.current.slice(0, 4)];
  }, []);

  const awardWeaponMastery = useCallback((wId: WeaponId, headshot: boolean) => {
    setWeaponMastery((prev) => ({
      ...prev,
      [wId]: {
        kills: (prev[wId]?.kills || 0) + 1,
        headshots: (prev[wId]?.headshots || 0) + (headshot ? 1 : 0),
      },
    }));
  }, []);

  const launchMatch = useCallback(
    (override?: { mode?: GameMode; mapThemeId?: MapThemeId; skipDrop?: boolean }) => {
      const targetMode = override?.mode || mode;
      const targetMap = override?.mapThemeId || mapThemeId;
      const l = loadoutRef.current;

      audioRef.current?.unlock();
      audioRef.current?.playUiClick(780);
      rendererRef.current?.setMapTheme(targetMap);

      const sim = createWorldSimState({
        mode: targetMode,
        botDifficulty: settingsRef.current.botDifficulty,
        botTeammateOperatorId: botTeammateEnabledRef.current ? l.teammateOperatorId : null,
        mapThemeId: targetMap,
        dropZoneId,
        operatorId: l.operatorId,
        operatorSkinId: l.operatorSkinId,
        implantId: l.implantId,
        visorTintId: l.visorTintId,
        tacticalGear: l.tacticalGear,
        weaponId: l.weaponId,
        weaponSkinId: l.weaponSkinId,
        weaponAttachments: l.weaponAttachments,
        vehicleId: l.vehicleId,
        vehicleSkinId: l.vehicleSkinId,
        skipPlaneDrop: override?.skipDrop ?? false,
      });

      simRef.current = sim;
      lootPickedThisMatchRef.current = 0;
      killFeedRef.current = [];
      directionalCuesRef.current = [];
      killComboRef.current = { count: 0, lastKillAt: 0, banner: null, bannerExpiresAt: 0 };
      playerStepAccumRef.current = 0;
      enemyStepAccumRef.current = 0;
      matchSubmittedRef.current = false;
      adsToggleRef.current = false;
      crouchToggleRef.current = false;
      proneToggleRef.current = false;
      mouseDownLeftRef.current = false;
      mouseDownRightRef.current = false;
      setMapModalOpen(false);
      setBagModalOpen(false);
      setEmoteWheelOpen(false);
      setScoreboardOpen(false);
      setFlowState('playing');
    },
    [mode, mapThemeId, dropZoneId],
  );

  // Support `?autostart=1&skipdrop=1&map=cyberpunk`, `?menu=1`, and `?join=CODE` friend invite links
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const mapParam = params.get('map') as MapThemeId | null;
    const joinParam = params.get('join');
    if (mapParam && MAP_THEMES[mapParam]) {
      queueMicrotask(() => setMapThemeId(mapParam));
    }
    const forceBoot = params.get('boot') === '1';
    if (forceBoot) {
      queueMicrotask(() => setFlowState('splash'));
    } else if (params.get('autostart') !== '1') {
      queueMicrotask(() => setFlowState('menu'));
    }
    if (joinParam && joinParam.trim().length >= 4) {
      const cleanCode = joinParam.trim().toUpperCase();
      queueMicrotask(() => {
        setJoinCodeInput(cleanCode);
        setFlowState('menu');
      });
      setTimeout(() => {
        mpClientRef.current?.joinRoom({
          code: cleanCode,
          mode: 'coop',
          region,
          name: playerName,
          operatorId: loadoutRef.current.operatorId,
          skinId: loadoutRef.current.operatorSkinId,
          weaponId: loadoutRef.current.weaponId,
        });
      }, 650);
    }
    if (params.get('autostart') === '1') {
      const skip = params.get('skipdrop') === '1';
      const targetMap = mapParam && MAP_THEMES[mapParam] ? mapParam : 'tokyo';
      setTimeout(() => {
        launchMatch({ mode: 'solo', mapThemeId: targetMap, skipDrop: skip });
      }, 150);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Web Audio, WebSocket Multiplayer Client & WebRTC Squad Voice Chat
  useEffect(() => {
    audioRef.current = new TacticalAudioEngine();
    const mp = new MultiplayerClient({
      onStatusChange: (status) => setMpConnected(status === 'connected'),
      onPingUpdate: (ms) => setPingMs(ms),
      onRoomList: (rooms) => setPublicRooms(rooms),
      onRoomJoined: (info) => {
        setMpError(null);
        setRoomCode(info.code);
        roomCodeRef.current = info.code;
        setRoomMode(info.mode);
        setMode(info.mode);
        setRoomHostId(info.hostId || info.playerId);
        setLocalMpPlayerId(info.playerId);
        setLocalReady(info.hostId === info.playerId);
        if (info.region) setRegion(info.region);
        if (info.mapThemeId && MAP_THEMES[info.mapThemeId]) {
          setMapThemeId(info.mapThemeId);
        }
        setRoomPlayers(
          info.players.map((pl) => ({
            id: pl.id,
            name: pl.name,
            operatorId: pl.operatorId,
            ready: pl.ready,
          })),
        );
        sharedBotKillsRef.current = info.sharedBotKills;
        remotePlayersRef.current = info.players
          .filter((pl) => pl.id !== info.playerId)
          .map((pl) => ({
            ...pl,
            operatorId: (OPERATORS[pl.operatorId as OperatorId] ? pl.operatorId : 'kaelen') as OperatorId,
          }));
      },
      onRoomLeft: () => {
        voiceChatRef.current?.leaveVoice();
        setRoomCode(null);
        roomCodeRef.current = null;
        setRoomMode(null);
        setRoomHostId(null);
        setLocalReady(false);
        setRoomPlayers([]);
        remotePlayersRef.current = [];
      },
      onHostChanged: (newHostId) => {
        setRoomHostId(newHostId);
      },
      onPlayerReadyChange: (pid, ready) => {
        setRoomPlayers((prev) => prev.map((p) => (p.id === pid ? { ...p, ready } : p)));
      },
      onRoomStart: (payload) => {
        if (payload.mapThemeId && MAP_THEMES[payload.mapThemeId]) {
          setMapThemeId(payload.mapThemeId);
        }
        setMode(payload.mode);
        setFlowState('match_loading');
      },
      onRemotePlayersChange: (players) => {
        remotePlayersRef.current = players.map((pl) => ({
          ...pl,
          operatorId: (OPERATORS[pl.operatorId as OperatorId] ? pl.operatorId : 'kaelen') as OperatorId,
        }));
        setRoomPlayers((prev) => {
          const selfEntry = prev.find((p) => p.id === mp.getLocalPlayerId());
          const remoteEntries = players.map((pl) => ({
            id: pl.id,
            name: pl.name,
            operatorId: pl.operatorId,
            ready: pl.ready,
          }));
          return selfEntry ? [selfEntry, ...remoteEntries] : remoteEntries;
        });
      },
      onBotKillShared: (payload) => {
        sharedBotKillsRef.current = payload.sharedBotKills;
      },
      onCombatHit: (payload) => {
        const sim = simRef.current;
        if (!sim) return;
        const localId = mp.getLocalPlayerId();
        if (payload.targetId === localId) {
          sim.player.hp = Math.max(0, payload.remainingHp);
          sim.player.hitFlashTimer = 0.25;
          sim.cameraTrauma = Math.min(1, sim.cameraTrauma + 0.45);
          if (payload.killed) {
            audioRef.current?.playKillConfirm(payload.headshot);
            pushKillFeed('ELIMINATED IN 1v1 DUEL', payload.headshot);
          } else {
            audioRef.current?.playBloodImpact(payload.headshot);
          }
        } else if (payload.attackerId === localId) {
          if (payload.killed) {
            audioRef.current?.playKillConfirm(payload.headshot);
            sim.player.kills += 1;
            if (payload.headshot) sim.player.headshots += 1;
            pushKillFeed(payload.headshot ? '1v1 HEADSHOT ELIMINATION' : '1v1 ELIMINATION', payload.headshot);
          } else {
            audioRef.current?.playBloodImpact(payload.headshot);
          }
        }
      },
      onPlayerRespawn: (respawned) => {
        const sim = simRef.current;
        if (!sim) return;
        if (respawned.id === mp.getLocalPlayerId()) {
          sim.player.hp = respawned.hp || sim.player.maxHp;
          sim.player.x = respawned.x;
          sim.player.y = respawned.y;
          sim.player.z = respawned.z;
          sim.player.phase = 'ground';
        }
      },
      onRoomError: (message) => {
        setMpError(message || 'Could not connect to room.');
      },
    });
    mp.connect();
    mpClientRef.current = mp;
    setLocalMpPlayerId(mp.getLocalPlayerId());

    const voice = new SquadVoiceChat(mp, (snapshot) => setVoiceState(snapshot));
    voice.setOutputVolume(settingsRef.current.voiceVolume * settingsRef.current.masterVolume);
    voiceChatRef.current = voice;

    return () => {
      voice.dispose();
      mp.disconnect();
    };
  }, [pushKillFeed]);

  // Mount Three.js OpenWorldSceneRenderer ONCE & run simulation + render loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const sceneRenderer = new OpenWorldSceneRenderer(host);
    rendererRef.current = sceneRenderer;
    sceneRenderer.setOnFirstFrame(() => setWebglReady(true));
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlMap = (urlParams?.get('map') as MapThemeId | null) ?? null;
    const urlTod = urlParams?.get('tod');
    const initialMap = urlMap && MAP_THEMES[urlMap] ? urlMap : mapThemeRef.current;
    const initialTod = urlTod === 'night' || urlTod === 'day' ? urlTod : settingsRef.current.timeOfDay;
    mapThemeRef.current = initialMap;
    sceneRenderer.setTimeOfDay(initialTod);
    sceneRenderer.setMapTheme(initialMap);
    sceneRenderer.setActivePet(loadoutRef.current.petId);
    sceneRenderer.setVisualSettings({
      bloodIntensity: settingsRef.current.bloodIntensity,
      fovBase: settingsRef.current.fovBase,
      graphicsQuality: settingsRef.current.graphicsQuality,
      cameraMode: settingsRef.current.cameraMode,
      timeOfDay: initialTod,
    });

    const onResize = () => sceneRenderer.resize();
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let swTimerId: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let lastTime = performance.now();
    let hudAccum = 0;
    let swCoverWarmed = false;
    let prevFlow = flowRef.current;

    const onVisibilityChange = () => {
      if (document.hidden) {
        keysRef.current.clear();
        mouseDownLeftRef.current = false;
        mouseDownRightRef.current = false;
        isDraggingStageRef.current = false;
        dragTargetRef.current = null;
        if (sprintToggleRef.current) {
          sprintToggleRef.current = false;
          setMobileSprinting(false);
        }
      } else {
        lastTime = performance.now();
        sceneRenderer.resetAdaptiveScaling();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const scheduleNext = (didDraw: boolean) => {
      if (disposed) return;
      if (sceneRenderer.isSoftwareGl) {
        if (didDraw) {
          sceneRenderer.afterDraw(() => {
            if (disposed) return;
            swTimerId = setTimeout(() => {
              if (!disposed) rafId = requestAnimationFrame(frame);
            }, 240);
          });
        } else {
          swTimerId = setTimeout(() => {
            if (!disposed) rafId = requestAnimationFrame(frame);
          }, 160);
        }
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    const frame = (now: number) => {
      if (disposed) return;
      const rawDt = Math.max(0.001, (now - lastTime) * 0.001);
      lastTime = now;
      const clampedFrameDt = Math.min(rawDt, sceneRenderer.isSoftwareGl ? 0.24 : 0.08);

      fpsCounterRef.current.frames += 1;
      fpsCounterRef.current.accum += rawDt;
      if (fpsCounterRef.current.accum >= 0.5) {
        fpsCounterRef.current.lastFps = Math.round(
          fpsCounterRef.current.frames / fpsCounterRef.current.accum,
        );
        fpsCounterRef.current.frames = 0;
        fpsCounterRef.current.accum = 0;
      }

      const flow = flowRef.current;
      if (flow !== prevFlow) {
        prevFlow = flow;
        lastTime = now;
        sceneRenderer.resetAdaptiveScaling();
      }

      if (flow === 'match_loading' || flow === 'splash') {
        scheduleNext(false);
        return;
      }

      if (flow === 'menu' || flow === 'loading' || flow === 'tap_to_start') {
        const coveredByStart = flow === 'loading' || flow === 'tap_to_start';
        if (sceneRenderer.isSoftwareGl && coveredByStart && swCoverWarmed) {
          scheduleNext(false);
          return;
        }
        swCoverWarmed = true;
        const t = tabRef.current;
        const isCustomizeTab = t === 'armory' || t === 'backpacks' || t === 'garage' || t === 'pets' || t === 'vault';
        const viewMode = lobbyViewModeRef.current;
        const isLiveMode = !isCustomizeTab || viewMode === 'live';
        const isPreviewCombo = isCustomizeTab && viewMode === 'preview_combo';
        const kind: ShowcaseKind = isLiveMode
          ? t === 'online'
            ? 'squad'
            : 'operator'
          : t === 'armory'
            ? armoryInspectRef.current === 'implant'
              ? 'implant'
              : 'weapon'
            : t === 'garage'
              ? 'vehicle'
              : t === 'pets'
                ? 'pet'
                : t === 'backpacks'
                  ? 'backpack'
                  : 'operator';
        const showPetInShowcase = isLiveMode ? true : t !== 'vault' && t !== 'backpacks';
        const showLobbyVehicle = isLiveMode && kind === 'operator';
        const activeSpinTarget: ShowcaseObjectTarget =
          kind === 'pet'
            ? 'pet'
            : kind === 'vehicle'
              ? 'vehicle'
              : kind === 'weapon'
                ? 'weapon'
                : kind === 'backpack'
                  ? 'backpack'
                  : kind === 'implant'
                    ? 'implant'
                    : 'operator';
        const steppedYaws = stepIndependentYaws(
          showcaseYawsRef.current,
          showcaseYawVelsRef.current,
          clampedFrameDt,
          isDraggingStageRef.current ? dragTargetRef.current : null,
          showcaseAutoRotateRef.current ? activeSpinTarget : null,
        );
        showcaseYawsRef.current = steppedYaws.yaws;
        showcaseYawVelsRef.current = steppedYaws.vels;
        const l = loadoutRef.current;
        try {
          sceneRenderer.renderShowcase(
            {
              kind,
              previewUniverse: !isLiveMode && isCustomizeTab,
              previewCombo: isPreviewCombo,
              operatorId: l.operatorId,
              operatorSkinId: l.operatorSkinId,
              implantId: l.implantId,
              visorTintId: l.visorTintId,
              teammateOperatorId: l.teammateOperatorId,
              weaponId: l.weaponId,
              weaponSkinId: l.weaponSkinId,
              weaponAttachments: l.weaponAttachments,
              backpackId: l.backpackId,
              vehicleId: l.vehicleId,
              vehicleSkinId: l.vehicleSkinId,
              showLobbyVehicle,
              petId: l.petId,
              showPet: showPetInShowcase,
              emote: l.lobbyEmote,
              orbitYaw: showcaseYawsRef.current[activeSpinTarget],
              operatorYaw: showcaseYawsRef.current.operator,
              petYaw: showcaseYawsRef.current.pet,
              vehicleYaw: showcaseYawsRef.current.vehicle,
              weaponYaw: showcaseYawsRef.current.weapon,
              backpackYaw: showcaseYawsRef.current.backpack,
              implantYaw: showcaseYawsRef.current.implant,
              orbitPitch: showcasePitchRef.current,
              zoomFactor: showcaseZoomRef.current,
              autoSpin: false,
            },
            now * 0.001,
            clampedFrameDt,
          );
        } catch (err) {
          recordRuntimeError('ShowcaseRender', err);
        }
      } else if (simRef.current) {
        const sim = simRef.current;

        if (flow === 'playing' && !modalOpenRef.current) {
          const keys = keysRef.current;
          const isDriving = sim.player.phase === 'driving';

          let forward = touchMoveRef.current.forward;
          if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
          forward = Math.max(-1, Math.min(1, forward));

          let right = touchMoveRef.current.right;
          if (keys.has('KeyD') || (isDriving && keys.has('ArrowRight'))) right += 1;
          if (keys.has('KeyA') || (isDriving && keys.has('ArrowLeft'))) right -= 1;
          right = Math.max(-1, Math.min(1, right));

          let keyYaw = 0;
          if (!isDriving) {
            if (keys.has('ArrowLeft')) keyYaw += 2.2 * clampedFrameDt;
            if (keys.has('ArrowRight')) keyYaw -= 2.2 * clampedFrameDt;
          }

          let effectiveFrameDt = clampedFrameDt;
          if (sim.hitstopTimer > 0) {
            sim.hitstopTimer = Math.max(0, sim.hitstopTimer - clampedFrameDt);
            effectiveFrameDt = clampedFrameDt * 0.22;
          }

          const subSteps = Math.max(1, Math.ceil(effectiveFrameDt / (1 / 30)));
          const subDt = effectiveFrameDt / subSteps;

          for (let s = 0; s < subSteps; s++) {
            const first = s === 0;
            const input = {
              ...createEmptyWorldInput(),
              forward,
              right,
              turnYaw: first ? pendingLookRef.current.yaw + keyYaw : 0,
              turnPitch: first ? pendingLookRef.current.pitch : 0,
              jump: first ? pendingOnceRef.current.jump : false,
              sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') || sprintToggleRef.current,
              crouch: keys.has('KeyC') || keys.has('ControlLeft') || crouchToggleRef.current,
              prone: proneToggleRef.current,
              fireHeld: mouseDownLeftRef.current,
              fireJustPressed: first ? pendingOnceRef.current.fireJustPressed : false,
              adsHeld: mouseDownRightRef.current || adsToggleRef.current,
              cycleZoom: first ? pendingOnceRef.current.cycleZoom : false,
              reload: first ? pendingOnceRef.current.reload : false,
              interact: first ? pendingOnceRef.current.interact : false,
              pickup: first ? pendingOnceRef.current.pickup : false,
              ping: first ? pendingOnceRef.current.ping : false,
              aimAssist: settingsRef.current.aimAssist,
              handbrake: keys.has('Space'),
              special: first ? pendingOnceRef.current.special : false,
              throwGrenade: first ? pendingOnceRef.current.throwGrenade : false,
              useBooster: first ? pendingOnceRef.current.useBooster : false,
              melee: first ? pendingOnceRef.current.melee : false,
              horn: first ? pendingOnceRef.current.horn : false,
              toggleLights: first ? pendingOnceRef.current.toggleLights : false,
            };

            if (first) {
              pendingLookRef.current.yaw = 0;
              pendingLookRef.current.pitch = 0;
              pendingOnceRef.current.jump = false;
              pendingOnceRef.current.fireJustPressed = false;
              pendingOnceRef.current.cycleZoom = false;
              pendingOnceRef.current.reload = false;
              pendingOnceRef.current.interact = false;
              pendingOnceRef.current.pickup = false;
              pendingOnceRef.current.ping = false;
              pendingOnceRef.current.special = false;
              pendingOnceRef.current.throwGrenade = false;
              pendingOnceRef.current.useBooster = false;
              pendingOnceRef.current.melee = false;
              pendingOnceRef.current.horn = false;
              pendingOnceRef.current.toggleLights = false;
            }

            const externalTargets = remotePlayersRef.current.map((rp) => ({
              id: rp.id,
              x: rp.x,
              y: rp.y,
              z: rp.z,
              hp: rp.hp,
            }));

            try {
              const { events, pvPHit } = stepWorldSimulation(sim, input, subDt, externalTargets);
              sceneRenderer.ingestEvents(events);
              audioRef.current?.processEvents(events);

              const nowMs = Date.now();
              const pushCue = (kind: DirectionalCue['kind'], angleDeg: number, strength: number, ttlMs: number) => {
                directionalCuesRef.current = [
                  ...directionalCuesRef.current.filter((c) => c.expiresAt > nowMs).slice(-5),
                  {
                    id: cueSeqRef.current++,
                    kind,
                    angleDeg,
                    strength,
                    expiresAt: nowMs + ttlMs,
                  },
                ];
              };

              // Footstep audio & nearby enemy directional step radar cues
              const pSpeed = Math.hypot(sim.player.vx, sim.player.vz);
              const stepInterval =
                sim.player.phase === 'ground' && sim.player.grounded
                  ? computeFootstepIntervalSec(pSpeed, sim.player.crouching, sim.player.prone)
                  : null;
              if (stepInterval !== null) {
                playerStepAccumRef.current += subDt;
                if (playerStepAccumRef.current >= stepInterval) {
                  playerStepAccumRef.current = 0;
                  const kind = sim.player.crouching || sim.player.prone ? 'crouch' : pSpeed > 7.2 ? 'sprint' : 'walk';
                  audioRef.current?.playFootstep(kind, 0, kind === 'sprint' ? 1.0 : 0.72);
                }
              } else {
                playerStepAccumRef.current = 0;
              }

              enemyStepAccumRef.current += subDt;
              if (enemyStepAccumRef.current >= 0.42) {
                enemyStepAccumRef.current = 0;
                let closestBot: (typeof sim.bots)[number] | null = null;
                let closestDist = 26;
                for (const b of sim.bots) {
                  if (!b.alive) continue;
                  const bSpd = Math.hypot(b.vx, b.vz);
                  if (bSpd < 1.2) continue;
                  const d = Math.hypot(b.x - sim.player.x, b.z - sim.player.z);
                  if (d < closestDist) {
                    closestDist = d;
                    closestBot = b;
                  }
                }
                if (closestBot) {
                  const bearing = computeRelativeBearingDeg(
                    sim.player.yaw,
                    sim.player.x,
                    sim.player.z,
                    closestBot.x,
                    closestBot.z,
                  );
                  const prox = Math.max(0.22, 1 - closestDist / 26);
                  audioRef.current?.playFootstep('enemy', bearingDegToStereoPan(bearing), prox * 0.9);
                  pushCue('footstep', bearing, prox, 560);
                }
              }

              for (const ev of events) {
                if (ev.type === 'blood_impact') {
                  const estDmg = Math.max(12, Math.round(ev.intensity * (ev.headshot ? 68 : 34)));
                  damagePopupsRef.current = [
                    ...damagePopupsRef.current.filter((d) => nowMs - d.createdAt < 700).slice(-5),
                    {
                      id: damageSeqRef.current++,
                      amount: estDmg,
                      headshot: Boolean(ev.headshot),
                      offsetX: Math.round((Math.random() - 0.5) * 44),
                      offsetY: Math.round(-16 - Math.random() * 28),
                      createdAt: nowMs,
                    },
                  ];
                } else if (ev.type === 'player_hit' && ev.dirX !== undefined && ev.dirZ !== undefined) {
                  const hitAngle = computeRelativeBearingDeg(sim.player.yaw, 0, 0, ev.dirX, ev.dirZ);
                  pushCue('damage', hitAngle, 1.0, 950);
                } else if (ev.type === 'bot_killed') {
                  awardWeaponMastery(sim.player.weaponId, Boolean(ev.headshot));
                  const combo = killComboRef.current;
                  combo.count = nowMs - combo.lastKillAt < 7500 ? combo.count + 1 : 1;
                  combo.lastKillAt = nowMs;
                  const banner = resolveKillStreakBanner(combo.count);
                  if (banner) {
                    combo.banner = banner;
                    combo.bannerExpiresAt = nowMs + 2700;
                    audioRef.current?.playKillStreakFanfare(combo.count);
                  }
                  pushKillFeed(
                    ev.text === 'ROADKILL'
                      ? 'VEHICLE TAKEDOWN'
                      : ev.headshot
                        ? 'HEADSHOT ELIMINATION'
                        : ev.text || 'HOSTILE NEUTRALIZED',
                    Boolean(ev.headshot),
                  );
                  if (ev.botId) mpClientRef.current?.sendBotKill(ev.botId);
                } else if (ev.type === 'loot_pickup') {
                  lootPickedThisMatchRef.current += 1;
                  pushKillFeed(`LOOT: ${ev.text || 'SUPPLY CRATE'}`, false);
                } else if (ev.type === 'killstreak') {
                  pushKillFeed(ev.text || 'KILLSTREAK BONUS', true);
                } else if (ev.type === 'vehicle_explode') {
                  pushKillFeed('VEHICLE DESTROYED', true);
                } else if (ev.type === 'gunshot' && ev.intensity < 0.9) {
                  const dShot = Math.hypot(ev.x - sim.player.x, ev.z - sim.player.z);
                  if (dShot > 2 && dShot < 78) {
                    const shotAngle = computeRelativeBearingDeg(sim.player.yaw, sim.player.x, sim.player.z, ev.x, ev.z);
                    pushCue('gunshot', shotAngle, Math.max(0.32, 1 - dShot / 80), 650);
                  }
                } else if (ev.type === 'gunshot' && ev.intensity >= 0.95 && ev.dirX !== undefined) {
                  mpClientRef.current?.sendFire(
                    [ev.x, ev.y, ev.z],
                    [ev.x + ev.dirX * 60, ev.y + (ev.dirY || 0) * 60, ev.z + (ev.dirZ || 0) * 60],
                    sim.player.weaponId,
                  );
                }
              }

              if (pvPHit) {
                damagePopupsRef.current = [
                  ...damagePopupsRef.current.filter((d) => nowMs - d.createdAt < 700).slice(-5),
                  {
                    id: damageSeqRef.current++,
                    amount: Math.round(pvPHit.damage),
                    headshot: pvPHit.headshot,
                    offsetX: Math.round((Math.random() - 0.5) * 44),
                    offsetY: Math.round(-18 - Math.random() * 26),
                    createdAt: nowMs,
                  },
                ];
                mpClientRef.current?.sendPvpDamage(
                  pvPHit.targetId,
                  pvPHit.damage,
                  pvPHit.headshot,
                  pvPHit.hitPos,
                );
              }
            } catch (err) {
              recordRuntimeError('PhysicsStep', err);
            }

            if (sim.outcome !== 'none') {
              if (document.pointerLockElement) document.exitPointerLock();
              audioRef.current?.stopVehicleAudio();
              setFlowState('gameover');
              if (!matchSubmittedRef.current) {
                matchSubmittedRef.current = true;
                const won = sim.outcome === 'victory';
                const matchCredits =
                  (won ? 200 : 60) + sim.player.kills * 35 + sim.player.headshots * 15 + sim.player.creditsEarned;
                const matchXp = (won ? 180 : 50) + sim.player.kills * 30 + sim.player.headshots * 12;
                const lootCollected = lootPickedThisMatchRef.current;
                setProfile((prev) => {
                  let bonusCredits = 0;
                  let bonusXp = 0;
                  const nextMissions = prev.dailyMissions.map((m) => {
                    const wasDone = m.current >= m.target;
                    if (wasDone) return m;
                    const delta =
                      m.id === 'elim_5'
                        ? sim.player.kills
                        : m.id === 'headshot_2'
                          ? sim.player.headshots
                          : m.id === 'loot_3'
                            ? lootCollected
                            : 0;
                    const nextCurr = Math.min(m.target, m.current + delta);
                    if (nextCurr >= m.target) {
                      bonusCredits += m.rewardCredits;
                      bonusXp += m.rewardXp;
                    }
                    return { ...m, current: nextCurr };
                  });
                  const nextUnlocked = new Set(prev.unlockedAchievements);
                  if (won) nextUnlocked.add('sector_victory');
                  if (sim.player.headshots >= 2) nextUnlocked.add('deadeye_marksman');
                  if (lootCollected >= 3) nextUnlocked.add('supply_raider');
                  return {
                    ...prev,
                    shotsFired: prev.shotsFired + sim.player.shotsFired,
                    shotsHit: prev.shotsHit + sim.player.shotsHit,
                    credits: prev.credits + matchCredits + bonusCredits,
                    xp: prev.xp + matchXp + bonusXp,
                    unlockedAchievements: Array.from(nextUnlocked),
                    dailyMissions: nextMissions,
                  };
                });
                const fp = firestoreProfileRef.current;
                if (auth.currentUser && fp) {
                  void recordFirestoreMatchResult({
                    profile: fp,
                    mode: sim.mode,
                    mapThemeId: sim.mapThemeId,
                    operatorId: sim.operatorId,
                    weaponId: sim.player.weaponId,
                    outcome: sim.outcome,
                    kills: sim.player.kills,
                    headshots: sim.player.headshots,
                    damageDealt: sim.player.damageDealt,
                    durationSec: Math.max(1, Math.round(sim.elapsedTime)),
                    creditsEarned: matchCredits,
                  }).then((updated) => {
                    setFirestoreProfile(updated);
                    firestoreProfileRef.current = updated;
                    setCloudProfile({
                      callsign: updated.callsign,
                      email: auth.currentUser?.email || '',
                      totalKills: updated.kills,
                      totalHeadshots: updated.headshots,
                      totalWins: updated.wins,
                      matchesPlayed: updated.matchesPlayed,
                    });
                    void fetchLeaderboard();
                  });
                }
              }
              break;
            }
          }

          mpClientRef.current?.sendPlayerState({
            x: sim.player.x,
            y: sim.player.y,
            z: sim.player.z,
            yaw: sim.player.yaw,
            pitch: sim.player.pitch,
            phase: sim.player.phase,
            operatorId: sim.operatorId,
            skinId: sim.operatorSkinId,
            weaponId: sim.player.weaponId,
            isFiring: mouseDownLeftRef.current,
            isReloading: sim.player.reloadTimer > 0,
            inVehicle: sim.player.phase === 'driving',
          });

          // Continuous RPM engine + slip-modulated tire screech audio
          const activeVeh =
            sim.player.phase === 'driving' && sim.player.inVehicleId
              ? sim.vehicles.find((v) => v.id === sim.player.inVehicleId)
              : null;
          if (activeVeh) {
            const vSpec = VEHICLES[activeVeh.specId];
            audioRef.current?.updateVehicleAudio({
              active: !activeVeh.exploded,
              speed: activeVeh.speed,
              maxSpeed: vSpec.maxSpeed,
              throttle: forward,
              braking: Boolean(activeVeh.braking),
              drifting: activeVeh.drifting,
              boosting: activeVeh.boosting,
              isBike: vSpec.kind === 'bike',
            });
          } else {
            audioRef.current?.stopVehicleAudio();
          }
        }

        try {
          sceneRenderer.syncAndRenderWorld(sim, remotePlayersRef.current, clampedFrameDt);
        } catch (err) {
          recordRuntimeError('WorldRender', err);
        }

        hudAccum += clampedFrameDt;
        const hudInterval = sceneRenderer.isSoftwareGl ? 0.25 : sceneRenderer.isTouchPhone ? 0.12 : 0.08;
        if (hudAccum >= hudInterval || sim.outcome !== 'none') {
          hudAccum = 0;
          const nearDoor = findNearestDoor(sim, 4.2);
          const nearVeh = findNearestVehicle(sim, 6.2);
          const nearLoot = findNearestLoot(sim, 3.8);
          const doorDist = nearDoor
            ? Math.hypot(nearDoor.centerX - sim.player.x, nearDoor.centerZ - sim.player.z)
            : Infinity;
          const vehDist = nearVeh ? Math.hypot(nearVeh.x - sim.player.x, nearVeh.z - sim.player.z) : Infinity;

          const perfMem = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
          const memoryMb =
            perfMem && typeof perfMem.usedJSHeapSize === 'number'
              ? Math.round(perfMem.usedJSHeapSize / (1024 * 1024))
              : null;

          const nowMs = Date.now();
          damagePopupsRef.current = damagePopupsRef.current.filter((d) => nowMs - d.createdAt < 720);
          directionalCuesRef.current = directionalCuesRef.current.filter((c) => c.expiresAt > nowMs);
          const activeBanner =
            killComboRef.current.banner && killComboRef.current.bannerExpiresAt > nowMs
              ? killComboRef.current.banner
              : null;

          setHudSnapshot({
            sim: {
              ...sim,
              player: { ...sim.player },
              mission: { ...sim.mission },
              safeZone: { ...sim.safeZone },
            },
            remotePlayers: [...remotePlayersRef.current],
            roomCode: roomCodeRef.current,
            sharedBotKills: sharedBotKillsRef.current,
            killFeed: [...killFeedRef.current],
            damagePopups: damagePopupsRef.current.map(({ id, amount, headshot, offsetX, offsetY }) => ({
              id,
              amount,
              headshot,
              offsetX,
              offsetY,
            })),
            directionalCues: directionalCuesRef.current.map(({ id, kind, angleDeg, strength, expiresAt }) => ({
              id,
              kind,
              angleDeg,
              strength: strength * Math.min(1, (expiresAt - nowMs) / 400),
            })),
            killStreakBanner: activeBanner,
            nearDoorPrompt:
              nearDoor && doorDist <= vehDist ? { label: nearDoor.label, isOpen: nearDoor.isOpen } : null,
            nearVehiclePrompt:
              nearVeh && vehDist < doorDist ? { name: VEHICLES[nearVeh.specId].name } : null,
            nearLootPrompt: nearLoot ? { label: nearLoot.label, rarity: nearLoot.rarity } : null,
            fps: fpsCounterRef.current.lastFps,
            memoryMb,
            renderStats: sceneRenderer.getRenderStats(),
            errorCount: runtimeErrorsRef.current.count,
            lastError: runtimeErrorsRef.current.last,
          });
        }
      }
      scheduleNext(true);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (swTimerId) clearTimeout(swTimerId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      sceneRenderer.dispose();
    };
  }, [awardWeaponMastery, fetchLeaderboard, pushKillFeed, recordRuntimeError]);

  // Global keyboard, mouse, wheel, and pointer-lock listeners (Full Windows PC Bindings)
  useEffect(() => {
    const { onKeyDown, onKeyUp } = createShellKeyHandlers({
      flowRef,
      modalOpenRef,
      simRef,
      audioRef,
      keysRef,
      crouchToggleRef,
      proneToggleRef,
      sprintToggleRef,
      pendingOnceRef,
      setMuted,
      setMapModalOpen,
      setScoreboardOpen,
      setBagModalOpen,
      setEmoteWheelOpen,
      setMobileSprinting,
      setFlowState,
      setSettings,
    });

    const onWindowBlur = () => {
      keysRef.current.clear();
      mouseDownLeftRef.current = false;
      mouseDownRightRef.current = false;
      isDraggingStageRef.current = false;
      dragTargetRef.current = null;
      if (sprintToggleRef.current) {
        sprintToggleRef.current = false;
      }
      setMobileSprinting(false);
    };

    const onPointerLockChange = () => {
      setPointerLocked(Boolean(document.pointerLockElement));
    };

    const onMouseMove = (e: MouseEvent) => {
      if (flowRef.current === 'playing' && !modalOpenRef.current && document.pointerLockElement) {
        const sens = 0.0024 * settingsRef.current.sensitivity;
        pendingLookRef.current.yaw -= e.movementX * sens;
        pendingLookRef.current.pitch -= e.movementY * sens;
      } else if (flowRef.current === 'menu' && isDraggingStageRef.current) {
        const dx = e.clientX - lastDragPosRef.current.x;
        const dy = e.clientY - lastDragPosRef.current.y;
        lastDragPosRef.current = { x: e.clientX, y: e.clientY };
        const target = dragTargetRef.current ?? 'operator';
        showcaseYawsRef.current[target] += dx * 0.0095;
        showcaseYawVelsRef.current[target] = Math.max(-5.5, Math.min(5.5, dx * 0.16));
        showcasePitchRef.current = Math.max(-0.28, Math.min(0.55, showcasePitchRef.current + dy * 0.006));
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      isDraggingStageRef.current = false;
      dragTargetRef.current = null;
      if (e.button === 0) mouseDownLeftRef.current = false;
      if (e.button === 2) mouseDownRightRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (flowRef.current === 'playing' && !modalOpenRef.current && Math.abs(e.deltaY) > 4) {
        pendingOnceRef.current.cycleZoom = true;
      } else if (flowRef.current === 'menu' && Math.abs(e.deltaY) > 2) {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('aside, [role="dialog"]')) return;
        showcaseZoomRef.current = Math.max(
          0.68,
          Math.min(1.55, showcaseZoomRef.current + (e.deltaY > 0 ? 0.06 : -0.06)),
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  const resolveDragTarget = (clientX: number, clientY: number): ShowcaseObjectTarget => {
    const picked = rendererRef.current?.pickShowcaseObject(clientX, clientY);
    if (picked) return picked;
    const t = tabRef.current;
    if (t === 'pets') return 'pet';
    if (t === 'garage') return 'vehicle';
    if (t === 'armory') return armoryInspectRef.current === 'implant' ? 'implant' : 'weapon';
    if (t === 'backpacks' && lobbyViewModeRef.current === 'preview_object') return 'backpack';
    return 'operator';
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    audioRef.current?.unlock();
    if (flowState === 'menu') {
      isDraggingStageRef.current = true;
      dragTargetRef.current = resolveDragTarget(e.clientX, e.clientY);
      lastDragPosRef.current = { x: e.clientX, y: e.clientY };
    } else if (flowState === 'playing' && !modalOpenRef.current) {
      if (e.pointerType === 'mouse') {
        if (!document.pointerLockElement && canvasHostRef.current) {
          canvasHostRef.current.requestPointerLock?.();
        }
        if (e.button === 0) {
          mouseDownLeftRef.current = true;
          pendingOnceRef.current.fireJustPressed = true;
        } else if (e.button === 2) {
          mouseDownRightRef.current = true;
        }
      }
    }
  };

  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (flowState !== 'menu') return;
    if (e.touches.length === 2) {
      const a = e.touches[0];
      const b = e.touches[1];
      pinchStartDistRef.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      pinchStartZoomRef.current = showcaseZoomRef.current;
      isDraggingStageRef.current = false;
      dragTargetRef.current = null;
    } else if (e.touches.length === 1) {
      pinchStartDistRef.current = null;
      isDraggingStageRef.current = true;
      dragTargetRef.current = resolveDragTarget(e.touches[0].clientX, e.touches[0].clientY);
      lastDragPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleCanvasTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (flowState !== 'menu') return;
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const a = e.touches[0];
      const b = e.touches[1];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const ratio = pinchStartDistRef.current / Math.max(24, dist);
      showcaseZoomRef.current = Math.max(0.55, Math.min(1.65, pinchStartZoomRef.current * ratio));
      return;
    }
    if (!isDraggingStageRef.current) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - lastDragPosRef.current.x;
    const dy = t.clientY - lastDragPosRef.current.y;
    lastDragPosRef.current = { x: t.clientX, y: t.clientY };
    const target = dragTargetRef.current ?? 'operator';
    showcaseYawsRef.current[target] += dx * 0.011;
    showcaseYawVelsRef.current[target] = Math.max(-5.5, Math.min(5.5, dx * 0.18));
    showcasePitchRef.current = Math.max(-0.28, Math.min(0.55, showcasePitchRef.current + dy * 0.0065));
  };

  // Optional Mobile Gyro Aim (graceful no-op on desktop browsers)
  useEffect(() => {
    if (!settings.gyroAim || flowState !== 'playing') return;
    let lastGamma: number | null = null;
    let lastBeta: number | null = null;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (modalOpenRef.current || e.gamma === null || e.beta === null) return;
      if (lastGamma !== null && lastBeta !== null) {
        const dg = Math.max(-6, Math.min(6, e.gamma - lastGamma));
        const db = Math.max(-6, Math.min(6, e.beta - lastBeta));
        pendingLookRef.current.yaw -= dg * 0.0038 * settingsRef.current.sensitivity;
        pendingLookRef.current.pitch += db * 0.0032 * settingsRef.current.sensitivity;
      }
      lastGamma = e.gamma;
      lastBeta = e.beta;
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [settings.gyroAim, flowState]);

  const showTouchControls =
    settings.mobileTouchControls === 'always' ||
    (settings.mobileTouchControls === 'auto' && isMobileViewport);

  const handleSignInGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    try {
      await logOut();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign out right now.';
      setAuthError(msg);
    }
  };

  const handleInGameAttachmentsChange = (next: WeaponAttachments) => {
    setWeaponAttachments(next);
    if (simRef.current) {
      simRef.current.weaponAttachments = next;
    }
  };

  const handleInGameImplantChange = (nextId: ImplantId) => {
    setImplantId(nextId);
    if (simRef.current) {
      simRef.current.implantId = nextId;
      const spec = IMPLANTS[nextId];
      simRef.current.player.maxArmor = 100 + spec.armorBonus;
      simRef.current.player.armor = Math.min(simRef.current.player.maxArmor, simRef.current.player.armor + 10);
    }
  };

  const handleTacticalGearChange = (next: TacticalGearLoadout) => {
    setTacticalGear(next);
    setVisorTintId(next.visorTintId);
    if (simRef.current) {
      simRef.current.tacticalGear = { ...next };
      simRef.current.visorTintId = next.visorTintId;
    }
  };

  const handleCycleWeapon = () => {
    if (!simRef.current) return;
    const idx = WEAPON_LIST.findIndex((w) => w.id === simRef.current!.player.weaponId);
    const nextW = WEAPON_LIST[(idx + 1) % WEAPON_LIST.length];
    switchPlayerWeapon(simRef.current, nextW.id);
  };

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#c4ddf4]"
      data-flow={flowState}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Immediate painted daylight backdrop prevents any dark screen while WebGL compiles frame 1 */}
      <MatchBackdrop
        imageSrc={
          flowState === 'playing' || flowState === 'match_loading'
            ? MAP_THEMES[mapThemeId]?.loadingImage || '/images/hero_loading_keyart.jpg'
            : '/images/hero_loading_keyart.jpg'
        }
        hidden={webglReady}
      />

      {/* Full-Viewport 3D Three.js PBR WebGL World Canvas */}
      <div
        ref={canvasHostRef}
        data-testid="world-canvas"
        onPointerDown={handleCanvasPointerDown}
        onTouchStart={handleCanvasTouchStart}
        onTouchMove={handleCanvasTouchMove}
        onTouchEnd={() => {
          isDraggingStageRef.current = false;
          dragTargetRef.current = null;
          pinchStartDistRef.current = null;
        }}
        className={`fixed inset-0 z-0 touch-none transition-opacity duration-500 ${
          webglReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Google Maps Case A Quota Exceeded Notice */}
      {mapsQuotaExceeded && <MapsQuotaBanner />}

      {/* 3-Stage Boot Flow (Splash -> Loading -> Tap to Start) + Map-Adaptive Match Loading */}
      {(flowState === 'splash' ||
        flowState === 'loading' ||
        flowState === 'tap_to_start' ||
        flowState === 'match_loading') && (
        <LoadingAndStartScreen
          phase={flowState}
          mapThemeId={mapThemeId}
          operatorId={operatorId}
          teammateOperatorId={botTeammateEnabled ? teammateOperatorId : null}
          teammateLabel={botTeammateEnabled ? 'AI SQUAD BOT' : null}
          playerName={playerName}
          weaponId={weaponId}
          implantId={implantId}
          mode={mode}
          onSplashComplete={() =>
            setFlowState((prev) => (prev === 'splash' ? 'loading' : prev))
          }
          onLoadingComplete={() => {
            try {
              sessionStorage.setItem('iron_regime_booted_session', '1');
            } catch {
              // Ignore storage errors
            }
            setFlowState((prev) => (prev === 'loading' ? 'menu' : prev));
          }}
          onStart={() => {
            requestLandscapeFullscreen();
            audioRef.current?.unlock();
            audioRef.current?.playUiClick(740);
            try {
              sessionStorage.setItem('iron_regime_booted_session', '1');
            } catch {
              // Ignore storage errors
            }
            setFlowState('menu');
          }}
          onMatchLoadComplete={() => {
            if (flowRef.current === 'match_loading') {
              launchMatch({ skipDrop: false });
            }
          }}
        />
      )}

      {/* Liquid Glass Home Lobby */}
      {flowState === 'menu' && (
        <MainMenuHub
          activeTab={activeTab}
          onTabChange={(t) => {
            audioRef.current?.playUiClick(640);
            showcaseZoomRef.current = 1.0;
            setActiveTab(t === 'world' ? 'maps' : t);
          }}
          mode={mode}
          onModeChange={(m) => {
            audioRef.current?.playUiClick(690);
            setMode(m);
          }}
          mapThemeId={mapThemeId}
          onMapThemeChange={(id) => {
            audioRef.current?.playUiClick(710);
            setMapThemeId(id);
          }}
          dropZoneId={dropZoneId}
          onDropZoneChange={setDropZoneId}
          operatorId={operatorId}
          onOperatorChange={(id) => {
            audioRef.current?.playUiClick(730);
            setOperatorId(id);
          }}
          operatorSkinId={operatorSkinId}
          onOperatorSkinChange={setOperatorSkinId}
          implantId={implantId}
          onImplantChange={setImplantId}
          visorTintId={visorTintId}
          onVisorTintChange={(vt) => {
            setVisorTintId(vt);
            setTacticalGear((prev) => ({ ...prev, visorTintId: vt }));
          }}
          tacticalGear={tacticalGear}
          onTacticalGearChange={handleTacticalGearChange}
          armoryInspectMode={armoryInspectMode}
          onArmoryInspectModeChange={setArmoryInspectMode}
          teammateOperatorId={teammateOperatorId}
          onTeammateOperatorChange={setTeammateOperatorId}
          weaponId={weaponId}
          onWeaponChange={(id) => {
            audioRef.current?.playUiClick(670);
            setWeaponId(id);
          }}
          weaponSkinId={weaponSkinId}
          onWeaponSkinChange={setWeaponSkinId}
          weaponAttachments={weaponAttachments}
          onWeaponAttachmentsChange={setWeaponAttachments}
          backpackId={backpackId}
          onBackpackChange={(id) => {
            audioRef.current?.playUiClick(695);
            setBackpackId(id);
            if (lobbyViewModeRef.current === 'preview_object') {
              showcaseYawsRef.current.backpack = Math.PI;
            } else {
              showcaseYawsRef.current.operator = Math.PI * 0.88;
            }
          }}
          vehicleId={vehicleId}
          onVehicleChange={(id) => {
            audioRef.current?.playUiClick(620);
            setVehicleId(id);
          }}
          vehicleSkinId={vehicleSkinId}
          onVehicleSkinChange={setVehicleSkinId}
          petId={petId}
          onPetChange={(id) => {
            audioRef.current?.playUiClick(700);
            setPetId(id);
          }}
          lobbyEmote={lobbyEmote}
          onLobbyEmoteChange={setLobbyEmote}
          weaponMastery={weaponMastery}
          settings={settings}
          onSettingsChange={setSettings}
          muted={muted}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            audioRef.current?.setMuted(next);
          }}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          region={region}
          onRegionChange={setRegion}
          pingMs={pingMs}
          mpConnected={mpConnected}
          roomCode={roomCode}
          roomMode={roomMode}
          roomHostId={roomHostId}
          localMpPlayerId={localMpPlayerId}
          localReady={localReady}
          roomPlayers={roomPlayers}
          publicRooms={publicRooms}
          joinCodeInput={joinCodeInput}
          onJoinCodeInputChange={setJoinCodeInput}
          lobbyViewMode={lobbyViewMode}
          onLobbyViewModeChange={(vm) => {
            audioRef.current?.playUiClick(690);
            showcaseZoomRef.current = 1.0;
            setLobbyViewMode(vm);
          }}
          mpError={mpError}
          onClearMpError={() => setMpError(null)}
          onCreateRoom={(rm) => {
            setMpError(null);
            mpClientRef.current?.createRoom({
              mode: rm,
              region,
              mapThemeId,
              name: playerName,
              operatorId,
              skinId: operatorSkinId,
              weaponId,
            });
          }}
          onJoinRoom={(code, rm) => {
            setMpError(null);
            mpClientRef.current?.joinRoom({
              code,
              mode: rm,
              region,
              mapThemeId,
              name: playerName,
              operatorId,
              skinId: operatorSkinId,
              weaponId,
            });
          }}
          onLeaveRoom={() => {
            audioRef.current?.playUiClick(520);
            mpClientRef.current?.leaveRoom();
          }}
          onToggleReady={() => {
            const next = !localReady;
            setLocalReady(next);
            mpClientRef.current?.setReady(next);
            setRoomPlayers((prev) =>
              prev.map((p) => (p.id === localMpPlayerId ? { ...p, ready: next } : p)),
            );
          }}
          onStartRoomMatch={() => {
            audioRef.current?.playUiClick(820);
            mpClientRef.current?.startRoomMatch(mapThemeId);
            setFlowState('match_loading');
          }}
          voiceState={voiceState}
          onJoinVoice={() => {
            void voiceChatRef.current?.joinVoice();
          }}
          onLeaveVoice={() => {
            voiceChatRef.current?.leaveVoice();
          }}
          onToggleMicMute={() => {
            voiceChatRef.current?.toggleMicMute();
          }}
          onTogglePeerMute={(peerId) => {
            voiceChatRef.current?.togglePeerLocalMute(peerId);
          }}
          friends={friends}
          incomingFriendRequests={incomingFriendRequests}
          incomingSquadInvites={incomingSquadInvites}
          friendSearchResults={friendSearchResults}
          socialNotice={socialNotice}
          onSearchFriends={async (q) => {
            if (!signedInUser) {
              setSocialNotice('Sign in with Google first to search & add friends.');
              return;
            }
            const res = await searchPlayersByCallsign(q, signedInUser.uid);
            setFriendSearchResults(res);
            setSocialNotice(res.length === 0 ? 'No matching callsigns found.' : null);
          }}
          onSendFriendRequest={async (toUid, toCallsign) => {
            if (!signedInUser) return;
            await sendFriendRequest({
              fromUid: signedInUser.uid,
              fromCallsign: playerName,
              toUid,
              toCallsign,
            });
            setSocialNotice(`Friend request sent to ${toCallsign}.`);
            setTimeout(() => setSocialNotice(null), 2600);
          }}
          onRespondFriendRequest={async (req, accept) => {
            await respondToFriendRequest(req, accept);
            setSocialNotice(accept ? `Added ${req.fromCallsign} to Friends!` : 'Request declined.');
            setTimeout(() => setSocialNotice(null), 2400);
          }}
          onRemoveFriend={async (friendshipId) => {
            await removeFriendship(friendshipId);
          }}
          onInviteFriendToRoom={async (friendUid) => {
            if (!signedInUser) return;
            let code = roomCodeRef.current;
            if (!code) {
              mpClientRef.current?.createRoom({
                mode: mode === '1v1' ? '1v1' : 'coop',
                region,
                mapThemeId,
                name: playerName,
                operatorId,
                skinId: operatorSkinId,
                weaponId,
              });
              setSocialNotice('Creating squad room... tap Invite again once code appears.');
              setTimeout(() => setSocialNotice(null), 2600);
              return;
            }
            await sendSquadInvite({
              fromUid: signedInUser.uid,
              fromCallsign: playerName,
              toUid: friendUid,
              roomCode: code,
              mode: roomMode || 'coop',
              mapThemeId,
            });
            setSocialNotice(`Squad invite (${code}) sent!`);
            setTimeout(() => setSocialNotice(null), 2400);
          }}
          onRespondSquadInvite={async (invite, accept) => {
            await respondToSquadInvite(invite.id, accept ? 'accepted' : 'declined');
            if (accept) {
              setMapThemeId(invite.mapThemeId);
              mpClientRef.current?.joinRoom({
                code: invite.roomCode,
                mode: invite.mode,
                region,
                mapThemeId: invite.mapThemeId,
                name: playerName,
                operatorId,
                skinId: operatorSkinId,
                weaponId,
              });
            }
          }}
          onRefreshRooms={() => mpClientRef.current?.requestRoomList()}
          signedInUser={signedInUser}
          cloudProfile={cloudProfile}
          authError={authError}
          leaderboard={leaderboard}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onRefreshLeaderboard={fetchLeaderboard}
          googleMapsApiKey={googleMapsApiKey}
          onOpenInteractiveMap={() => setMapModalOpen(true)}
          onEnterArena={() => {
            requestLandscapeFullscreen();
            audioRef.current?.unlock();
            audioRef.current?.playUiClick(780);
            if (roomCodeRef.current && roomHostId === localMpPlayerId) {
              mpClientRef.current?.startRoomMatch(mapThemeId);
            }
            setFlowState('match_loading');
          }}
          onResetHudLayout={() => setHudLayout({ ...DEFAULT_HUD_LAYOUT })}
          profile={profile}
          onProfileChange={setProfile}
          botTeammateEnabled={botTeammateEnabled}
          onToggleBotTeammate={() => {
            audioRef.current?.playUiClick(700);
            setBotTeammateEnabled((v) => !v);
          }}
          showcaseAutoRotate={showcaseAutoRotate}
          onToggleShowcaseAutoRotate={() => setShowcaseAutoRotate((v) => !v)}
          onZoomShowcase={(delta) => {
            showcaseZoomRef.current = Math.max(0.55, Math.min(1.65, showcaseZoomRef.current + delta));
          }}
          onResetShowcaseView={() => {
            setLobbyCameraPreset('hero');
            showcaseYawsRef.current = { ...DEFAULT_INDEPENDENT_YAWS };
            showcaseYawVelsRef.current = {
              operator: 0,
              pet: 0,
              vehicle: 0,
              weapon: 0,
              backpack: 0,
              implant: 0,
            };
            showcasePitchRef.current = 0.08;
            showcaseZoomRef.current = 1.0;
          }}
          lobbyCameraPreset={lobbyCameraPreset}
          onSelectLobbyCameraPreset={(presetId) => {
            const spec = LOBBY_CAMERA_PRESETS.find((p) => p.id === presetId) ?? LOBBY_CAMERA_PRESETS[0];
            audioRef.current?.playUiClick(660);
            setLobbyCameraPreset(spec.id);
            showcaseAutoRotateRef.current = false;
            setShowcaseAutoRotate(false);
            showcaseZoomRef.current = spec.zoom;
            showcasePitchRef.current = spec.pitch;
            showcaseYawsRef.current = {
              operator: spec.operatorYaw,
              vehicle: spec.vehicleYaw,
              pet: spec.petYaw,
              weapon: spec.weaponYaw,
              backpack: spec.backpackYaw,
              implant: spec.implantYaw,
            };
            showcaseYawVelsRef.current = {
              operator: 0,
              pet: 0,
              vehicle: 0,
              weapon: 0,
              backpack: 0,
              implant: 0,
            };
          }}
        />
      )}

      {/* Live 3D Gameplay HUD (Windows PC + Android Touch Controls) */}
      {(flowState === 'playing' || flowState === 'paused') && hudSnapshot && (
        <TacticalHud
          snapshot={hudSnapshot}
          playerName={playerName}
          pointerLocked={pointerLocked}
          showTouchControls={showTouchControls}
          showFpsCounter={settings.showFpsCounter}
          showDebugOverlay={settings.showDebugOverlay}
          showDamageNumbers={true}
          highContrastScope={settings.highContrastScope}
          hudLayout={hudLayout}
          hudEditMode={hudEditMode}
          onToggleHudEdit={() => setHudEditMode((v) => !v)}
          onHudLayoutChange={setHudLayout}
          onResetHudLayout={() => setHudLayout({ ...DEFAULT_HUD_LAYOUT })}
          bagOpen={bagModalOpen}
          emoteWheelOpen={emoteWheelOpen}
          scoreboardOpen={scoreboardOpen}
          onToggleBag={() => {
            setBagModalOpen((v) => !v);
            setMapModalOpen(false);
            setEmoteWheelOpen(false);
            setScoreboardOpen(false);
          }}
          onToggleEmoteWheel={() => {
            setEmoteWheelOpen((v) => !v);
            setMapModalOpen(false);
            setBagModalOpen(false);
            setScoreboardOpen(false);
          }}
          onToggleScoreboard={() => {
            setScoreboardOpen((v) => !v);
            setMapModalOpen(false);
            setBagModalOpen(false);
            setEmoteWheelOpen(false);
          }}
          onOpenInteractiveMap={() => {
            setMapModalOpen(true);
            setBagModalOpen(false);
            setEmoteWheelOpen(false);
            setScoreboardOpen(false);
          }}
          onTriggerEmote={(em) => {
            if (simRef.current) triggerPlayerEmote(simRef.current, em);
          }}
          onChangeAttachments={handleInGameAttachmentsChange}
          onChangeImplant={handleInGameImplantChange}
          onChangeTacticalGear={handleTacticalGearChange}
          onPause={() => {
            setFlowState('paused');
            if (document.pointerLockElement) document.exitPointerLock();
          }}
          onJumpFromPlane={() => {
            if (simRef.current) triggerJumpFromPlane(simRef.current);
          }}
          onSwitchWeapon={(wId) => {
            if (simRef.current) switchPlayerWeapon(simRef.current, wId);
          }}
          onCycleWeapon={handleCycleWeapon}
          onFireHoldChange={(held) => {
            audioRef.current?.unlock();
            mouseDownLeftRef.current = held;
            if (held) pendingOnceRef.current.fireJustPressed = true;
          }}
          onToggleAds={() => {
            adsToggleRef.current = !adsToggleRef.current;
          }}
          onCycleZoom={() => {
            pendingOnceRef.current.cycleZoom = true;
          }}
          onReload={() => {
            pendingOnceRef.current.reload = true;
          }}
          onInteract={() => {
            pendingOnceRef.current.interact = true;
          }}
          onJump={() => {
            pendingOnceRef.current.jump = true;
            proneToggleRef.current = false;
          }}
          onToggleCrouch={() => {
            crouchToggleRef.current = !crouchToggleRef.current;
            if (crouchToggleRef.current) proneToggleRef.current = false;
          }}
          onToggleProne={() => {
            proneToggleRef.current = !proneToggleRef.current;
            if (proneToggleRef.current) crouchToggleRef.current = false;
          }}
          sprinting={mobileSprinting}
          onToggleSprint={() => {
            const next = !sprintToggleRef.current;
            sprintToggleRef.current = next;
            setMobileSprinting(next);
            if (next) {
              crouchToggleRef.current = false;
              proneToggleRef.current = false;
            }
          }}
          onTriggerSpecial={() => {
            pendingOnceRef.current.special = true;
          }}
          onThrowGrenade={() => {
            pendingOnceRef.current.throwGrenade = true;
          }}
          onUseBooster={() => {
            pendingOnceRef.current.useBooster = true;
          }}
          onMeleeStrike={() => {
            pendingOnceRef.current.melee = true;
          }}
          onHonkHorn={() => {
            pendingOnceRef.current.horn = true;
          }}
          onToggleHeadlights={() => {
            pendingOnceRef.current.toggleLights = true;
          }}
          cameraMode={settings.cameraMode}
          onToggleCamera={() => {
            setSettings((prev) => ({
              ...prev,
              cameraMode: prev.cameraMode === 'tpp' ? 'fpp' : 'tpp',
            }));
          }}
          onPickupLoot={() => {
            pendingOnceRef.current.pickup = true;
          }}
          onPlacePing={() => {
            pendingOnceRef.current.ping = true;
          }}
          onTouchMoveChange={(fwd, rgt) => {
            touchMoveRef.current = { forward: fwd, right: rgt };
          }}
          onTouchLookDelta={(dyaw, dpitch) => {
            pendingLookRef.current.yaw += dyaw;
            pendingLookRef.current.pitch += dpitch;
          }}
        />
      )}

      {/* Full Zoomable Interactive Sector Map Modal */}
      {mapModalOpen && (
        <InteractiveMapModal
          open={mapModalOpen}
          onClose={() => setMapModalOpen(false)}
          mapThemeId={mapThemeId}
          dropZoneId={dropZoneId}
          onSelectDropZone={setDropZoneId}
          sim={flowState === 'playing' || flowState === 'paused' ? hudSnapshot?.sim : null}
          remotePlayers={hudSnapshot?.remotePlayers || []}
          googleMapsApiKey={googleMapsApiKey}
        />
      )}

      {/* Pause & Game Over Modal */}
      {(flowState === 'paused' || flowState === 'gameover') && hudSnapshot && (
        <StatusModal
          mode={flowState}
          outcome={hudSnapshot.sim.outcome}
          kills={hudSnapshot.sim.player.kills}
          headshots={hudSnapshot.sim.player.headshots}
          damageDealt={hudSnapshot.sim.player.damageDealt}
          elapsedTime={hudSnapshot.sim.elapsedTime}
          onResume={() => setFlowState('playing')}
          onRestart={() => launchMatch({ skipDrop: true })}
          onCustomizeHud={() => {
            setHudEditMode(true);
            setFlowState('playing');
          }}
          onReturnToMenu={() => {
            simRef.current = null;
            setHudEditMode(false);
            setMapModalOpen(false);
            setBagModalOpen(false);
            setEmoteWheelOpen(false);
            setScoreboardOpen(false);
            setFlowState('menu');
          }}
        />
      )}

      {/* Landscape-First Phone Rotation Prompt (Only on narrow portrait phones) */}
      {isPortraitPhone && !portraitDismissed && (
        <PortraitRotateOverlay
          onContinue={() => {
            requestLandscapeFullscreen();
            setPortraitDismissed(true);
          }}
        />
      )}
    </main>
  );
}

export default FightingGameShell;
