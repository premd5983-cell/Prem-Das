'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crosshair,
  Car,
  Map as MapIcon,
  Smile,
  Settings,
  Volume2,
  VolumeX,
  Trophy,
  LogIn,
  LogOut,
  Shield,
  Play,
  X,
  User,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  Maximize2,
  Bike,
  Keyboard,
  Flame,
  Share2,
  MessageCircle,
  Eye,
  Sliders,
  Monitor,
  Languages,
  Coins,
  RotateCw,
  Bot,
  Download,
  Sun,
  Moon,
  Music,
  Crown,
  Star,
  Hand,
  Swords,
  PartyPopper,
  PawPrint,
  Smartphone,
  Laptop,
  Users,
  Sparkles,
  ShoppingCart,
  SlidersHorizontal,
  Backpack,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  UserPlus,
  Send,
  ZoomIn,
  ZoomOut,
  ChevronRight,
} from 'lucide-react';
import {
  AppLanguage,
  BACKPACK_LIST,
  BACKPACKS,
  BackpackId,
  BOOSTER_LIST,
  BotDifficulty,
  DROP_ZONE_LIST,
  DropZoneId,
  EMOTE_LIST,
  EmoteId,
  GameMode,
  GameSettings,
  GraphicsQualityTier,
  GRENADE_LIST,
  IMPLANT_LIST,
  IMPLANTS,
  ImplantId,
  MAP_THEME_LIST,
  MAP_THEMES,
  MapThemeId,
  MenuTab,
  OPERATOR_LIST,
  OPERATOR_SKIN_LIST,
  OPERATORS,
  OperatorId,
  OperatorSkinId,
  PET_LIST,
  PETS,
  PetCategory,
  PetId,
  PlayerProfileData,
  TacticalGearLoadout,
  VEHICLE_LIST,
  VEHICLE_SKIN_LIST,
  VehicleId,
  VehicleSkinId,
  VISOR_TINT_LIST,
  VisorTintId,
  WEAPON_LIST,
  WEAPON_SKIN_LIST,
  WEAPONS,
  WeaponAttachments,
  WeaponId,
  WeaponSkinId,
} from '@/lib/world/types';
import type { SquadVoiceSnapshot } from '@/lib/multiplayer/voiceChat';
import type { FriendRecord, FriendRequestRecord, SquadInviteRecord } from '@/lib/firebase/gameDataService';
import {
  getThumbnailForOperator,
  getThumbnailForVehicle,
  getThumbnailForWeapon,
  type LobbyViewMode,
} from '@/lib/world/deviceAndLoadout';
import dynamic from 'next/dynamic';
import { IronReignLogo } from './IronReignLogo';
import { PWAInstallButton } from './PWAInstallButton';

const ProfilePanel = dynamic(
  () => import('./ProfilePanel').then((m) => m.ProfilePanel),
  { ssr: false },
);

export interface CloudProfileSummary {
  callsign: string;
  email: string;
  totalKills: number;
  totalHeadshots: number;
  totalWins: number;
  matchesPlayed: number;
}

export interface LeaderboardEntry {
  callsign: string;
  selectedOperator: string;
  totalKills: number;
  totalHeadshots: number;
  totalWins: number;
  matchesPlayed: number;
}

interface IntelResult {
  summary: string;
  sources: Array<{ title: string; uri: string }>;
}

type SettingsCategory = 'gameplay' | 'graphics' | 'audio' | 'controls' | 'account' | 'app';

const NAV_TRANSLATIONS: Record<
  AppLanguage,
  {
    home: string;
    maps: string;
    guns: string;
    character: string;
    pets: string;
    vehicles: string;
    backpacks: string;
    emotes: string;
    enterArena: string;
  }
> = {
  en: {
    home: 'HOME',
    maps: 'MAPS',
    guns: 'GUNS',
    character: 'CHARACTER',
    pets: 'PETS',
    vehicles: 'VEHICLES',
    backpacks: 'BACKPACKS',
    emotes: 'EMOTES',
    enterArena: 'PLAY',
  },
  hi: {
    home: 'होम',
    maps: 'मैप्स',
    guns: 'गन्स',
    character: 'कैरेक्टर',
    pets: 'पेट्स',
    vehicles: 'गाड़ियां',
    backpacks: 'बैकपैक',
    emotes: 'इमोट्स',
    enterArena: 'खेलें',
  },
  ja: {
    home: 'ホーム',
    maps: 'マップ',
    guns: '武器',
    character: 'キャラ',
    pets: 'ペット',
    vehicles: '車両',
    backpacks: 'バック',
    emotes: 'エモート',
    enterArena: '出撃',
  },
  es: {
    home: 'INICIO',
    maps: 'MAPAS',
    guns: 'ARMAS',
    character: 'HÉROE',
    pets: 'MASCOTAS',
    vehicles: 'VEHÍCULOS',
    backpacks: 'MOCHILA',
    emotes: 'GESTOS',
    enterArena: 'JUGAR',
  },
};

function computeRankInfo(kills: number, wins: number) {
  const xp = kills * 25 + wins * 140;
  const level = Math.max(1, Math.floor(xp / 200) + 1);
  const tier =
    level >= 25
      ? { name: 'IRON MARSHAL', color: '#f5b027' }
      : level >= 15
        ? { name: 'OBSIDIAN COMMANDER', color: '#a855f7' }
        : level >= 8
          ? { name: 'PLATINUM VANGUARD', color: '#38bdf8' }
          : level >= 3
            ? { name: 'SILVER STRIKER', color: '#cbd5e1' }
            : { name: 'BRONZE OPERATIVE', color: '#fb923c' };
  const progressPct = Math.round(((xp % 200) / 200) * 100);
  return { level, xp, tier, progressPct };
}

function clampPct(val: number): number {
  return Math.max(6, Math.min(100, Math.round(val)));
}

function StatBarRow({
  label,
  valueText,
  pct,
  color = '#f5b027',
}: {
  label: string;
  valueText: string;
  pct: number;
  color?: string;
}) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between font-mono text-[9px] uppercase">
        <span className="text-slate-300/90">{label}</span>
        <span className="font-bold text-white">{valueText}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/12">
        <div
          className="h-full rounded-sm transition-all duration-300"
          style={{ width: `${clampPct(pct)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

interface MainMenuHubProps {
  activeTab: MenuTab;
  onTabChange: (tab: MenuTab) => void;
  lobbyViewMode: LobbyViewMode;
  onLobbyViewModeChange: (mode: LobbyViewMode) => void;
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  mapThemeId: MapThemeId;
  onMapThemeChange: (id: MapThemeId) => void;
  dropZoneId: DropZoneId;
  onDropZoneChange: (id: DropZoneId) => void;
  operatorId: OperatorId;
  onOperatorChange: (id: OperatorId) => void;
  operatorSkinId: OperatorSkinId;
  onOperatorSkinChange: (id: OperatorSkinId) => void;
  implantId: ImplantId;
  onImplantChange: (id: ImplantId) => void;
  visorTintId: VisorTintId;
  onVisorTintChange: (id: VisorTintId) => void;
  tacticalGear: TacticalGearLoadout;
  onTacticalGearChange: (next: TacticalGearLoadout) => void;
  armoryInspectMode: 'weapon' | 'implant';
  onArmoryInspectModeChange: (mode: 'weapon' | 'implant') => void;
  teammateOperatorId: OperatorId;
  onTeammateOperatorChange: (id: OperatorId) => void;
  weaponId: WeaponId;
  onWeaponChange: (id: WeaponId) => void;
  weaponSkinId: WeaponSkinId;
  onWeaponSkinChange: (id: WeaponSkinId) => void;
  weaponAttachments: WeaponAttachments;
  onWeaponAttachmentsChange: (next: WeaponAttachments) => void;
  backpackId: BackpackId;
  onBackpackChange: (id: BackpackId) => void;
  vehicleId: VehicleId;
  onVehicleChange: (id: VehicleId) => void;
  vehicleSkinId: VehicleSkinId;
  onVehicleSkinChange: (id: VehicleSkinId) => void;
  petId: PetId;
  onPetChange: (id: PetId) => void;
  lobbyEmote: EmoteId;
  onLobbyEmoteChange: (id: EmoteId) => void;
  weaponMastery: Record<WeaponId, { kills: number; headshots: number }>;
  settings: GameSettings;
  onSettingsChange: (next: GameSettings) => void;
  muted: boolean;
  onToggleMute: () => void;
  // Multiplayer room + WebRTC Voice + Social state
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  region: string;
  onRegionChange: (region: string) => void;
  pingMs: number | null;
  mpConnected: boolean;
  mpError?: string | null;
  onClearMpError?: () => void;
  roomCode: string | null;
  roomMode: 'coop' | '1v1' | null;
  roomHostId?: string | null;
  localMpPlayerId?: string;
  localReady?: boolean;
  roomPlayers: Array<{ id: string; name: string; operatorId: string; ready?: boolean }>;
  publicRooms: Array<{ code: string; mode: 'coop' | '1v1'; region?: string; players: number; maxPlayers: number }>;
  joinCodeInput: string;
  onJoinCodeInputChange: (val: string) => void;
  onCreateRoom: (mode: 'coop' | '1v1') => void;
  onJoinRoom: (code: string, mode: 'coop' | '1v1') => void;
  onLeaveRoom?: () => void;
  onToggleReady?: () => void;
  onStartRoomMatch?: () => void;
  onRefreshRooms: () => void;
  voiceState: SquadVoiceSnapshot;
  onJoinVoice: () => void;
  onLeaveVoice: () => void;
  onToggleMicMute: () => void;
  onTogglePeerMute: (peerId: string) => void;
  friends: FriendRecord[];
  incomingFriendRequests: FriendRequestRecord[];
  incomingSquadInvites: SquadInviteRecord[];
  friendSearchResults: Array<{ uid: string; callsign: string; level: number; online: boolean; activeRoomCode: string }>;
  socialNotice?: string | null;
  onSearchFriends: (q: string) => void;
  onSendFriendRequest: (toUid: string, toCallsign: string) => void;
  onRespondFriendRequest: (req: FriendRequestRecord, accept: boolean) => void;
  onRemoveFriend: (friendshipId: string) => void;
  onInviteFriendToRoom: (friendUid: string) => void;
  onRespondSquadInvite: (invite: SquadInviteRecord, accept: boolean) => void;
  // Cloud profile & leaderboard
  signedInUser: { uid: string; email: string; displayName: string } | null;
  cloudProfile: CloudProfileSummary | null;
  authError: string | null;
  leaderboard: LeaderboardEntry[];
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onRefreshLeaderboard: () => void;
  googleMapsApiKey: string;
  onOpenInteractiveMap: () => void;
  onEnterArena: () => void;
  onResetHudLayout?: () => void;
  profile: PlayerProfileData;
  onProfileChange: (next: PlayerProfileData) => void;
  botTeammateEnabled: boolean;
  onToggleBotTeammate: () => void;
  showcaseAutoRotate: boolean;
  onToggleShowcaseAutoRotate: () => void;
  onZoomShowcase?: (delta: number) => void;
  onResetShowcaseView: () => void;
}

const OBSIDIAN_PANEL =
  'rounded-xl border border-white/18 bg-[linear-gradient(145deg,rgba(14,20,34,0.92)_0%,rgba(6,10,18,0.95)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_32px_rgba(0,0,0,0.62)]';

const OBSIDIAN_BTN =
  'rounded-lg border border-white/18 bg-[linear-gradient(145deg,rgba(18,26,42,0.9)_0%,rgba(8,12,22,0.93)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:border-[#fde68a]/70 hover:bg-white/15';

const EMOTE_ICON_MAP: Partial<Record<EmoteId, React.ComponentType<{ className?: string }>>> = {
  party: PartyPopper,
  flex: Flame,
  victory: Trophy,
  sigma: Star,
  celebrate: Crown,
  dance: Music,
  salute: Hand,
  laugh: Smile,
  shadowbox: Swords,
};

function CircularEmoteWheel({
  activeEmote,
  onSelect,
  onClose,
}: {
  activeEmote: EmoteId;
  onSelect: (id: EmoteId) => void;
  onClose?: () => void;
}) {
  const wheelSize = 224;
  const radius = 82;
  const center = wheelSize / 2;

  return (
    <div
      data-testid="circular-emote-wheel"
      className="relative flex items-center justify-center select-none"
      style={{ width: wheelSize, height: wheelSize }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-full border border-white/25 bg-[radial-gradient(circle,rgba(12,18,30,0.72)_28%,rgba(10,16,28,0.94)_70%,rgba(6,10,18,0.98)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_16px_42px_rgba(0,0,0,0.78)]" />
      <div className="pointer-events-none absolute inset-4 rounded-full border border-white/12" />
      {EMOTE_LIST.map((em, idx) => {
        const angle = (idx / EMOTE_LIST.length) * Math.PI * 2 - Math.PI / 2;
        const x = center + Math.cos(angle) * radius;
        const y = center + Math.sin(angle) * radius;
        const active = activeEmote === em.id;
        const Icon = EMOTE_ICON_MAP[em.id] || Smile;

        return (
          <button
            key={em.id}
            type="button"
            data-testid={`wheel-emote-${em.id}`}
            onClick={() => onSelect(active ? 'none' : em.id)}
            style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
            title={`${em.name} — ${em.description}`}
            className={`group absolute flex h-13 w-13 flex-col items-center justify-center rounded-full border transition cursor-pointer ${
              active
                ? 'border-[#fde68a] bg-[linear-gradient(135deg,rgba(245,176,39,0.48)_0%,rgba(180,108,16,0.88)_100%)] text-white shadow-[0_0_20px_rgba(245,176,39,0.5)] scale-105'
                : 'border-white/20 bg-[#0d1422]/92 text-slate-200 hover:border-[#fde68a]/75 hover:bg-white/18 hover:text-white'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#fef3c7]' : 'text-amber-200/90'}`} />
            <span className="mt-0.5 max-w-[44px] truncate font-mono text-[7px] font-bold tracking-wider uppercase">
              {em.name.split(' ')[0]}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        data-testid="wheel-emote-center-btn"
        onClick={() => {
          if (activeEmote !== 'none') onSelect('none');
          else onClose?.();
        }}
        className="relative z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full border border-white/30 bg-[#0c1322]/95 text-white transition hover:border-[#fde68a] cursor-pointer"
      >
        <X className="h-4 w-4 text-amber-300" />
        <span className="mt-0.5 font-mono text-[7px] font-bold uppercase">
          {activeEmote !== 'none' ? 'STOP' : 'CLOSE'}
        </span>
      </button>
    </div>
  );
}

const PET_STATS_META: Record<PetId, { agility: number; aura: number; stealth: number }> = {
  none: { agility: 0, aura: 0, stealth: 0 },
  cat: { agility: 90, aura: 68, stealth: 98 },
  lion: { agility: 85, aura: 94, stealth: 70 },
  dragon: { agility: 94, aura: 99, stealth: 64 },
  unicorn: { agility: 92, aura: 97, stealth: 78 },
  phoenix: { agility: 96, aura: 100, stealth: 72 },
  dog: { agility: 86, aura: 82, stealth: 80 },
  wolf: { agility: 91, aura: 88, stealth: 86 },
  fox: { agility: 93, aura: 84, stealth: 95 },
  rabbit: { agility: 98, aura: 74, stealth: 92 },
  tiger: { agility: 92, aura: 90, stealth: 94 },
};

const BACKPACK_STATS_META: Record<BackpackId, { capacity: number; armor: number; mobility: number }> = {
  none: { capacity: 15, armor: 10, mobility: 100 },
  tactical_pack: { capacity: 76, armor: 64, mobility: 92 },
  carbon_wing: { capacity: 88, armor: 72, mobility: 98 },
  med_rig: { capacity: 90, armor: 78, mobility: 88 },
  hazard_pack: { capacity: 100, armor: 94, mobility: 84 },
};

export function MainMenuHub({
  activeTab,
  onTabChange,
  lobbyViewMode,
  onLobbyViewModeChange,
  mode,
  onModeChange,
  mapThemeId,
  onMapThemeChange,
  dropZoneId,
  onDropZoneChange,
  operatorId,
  onOperatorChange,
  operatorSkinId,
  onOperatorSkinChange,
  implantId,
  onImplantChange,
  visorTintId,
  onVisorTintChange,
  tacticalGear,
  onTacticalGearChange,
  armoryInspectMode,
  onArmoryInspectModeChange,
  teammateOperatorId,
  onTeammateOperatorChange,
  weaponId,
  onWeaponChange,
  weaponSkinId,
  onWeaponSkinChange,
  weaponAttachments,
  onWeaponAttachmentsChange,
  backpackId,
  onBackpackChange,
  vehicleId,
  onVehicleChange,
  vehicleSkinId,
  onVehicleSkinChange,
  petId,
  onPetChange,
  lobbyEmote,
  onLobbyEmoteChange,
  weaponMastery,
  settings,
  onSettingsChange,
  muted,
  onToggleMute,
  playerName,
  onPlayerNameChange,
  pingMs,
  mpConnected,
  mpError,
  onClearMpError,
  roomCode,
  roomMode,
  roomHostId,
  localMpPlayerId,
  localReady,
  roomPlayers,
  joinCodeInput,
  onJoinCodeInputChange,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onToggleReady,
  onStartRoomMatch,
  onRefreshRooms,
  voiceState,
  onJoinVoice,
  onLeaveVoice,
  onToggleMicMute,
  onTogglePeerMute,
  friends,
  incomingFriendRequests,
  incomingSquadInvites,
  friendSearchResults,
  socialNotice,
  onSearchFriends,
  onSendFriendRequest,
  onRespondFriendRequest,
  onRemoveFriend,
  onInviteFriendToRoom,
  onRespondSquadInvite,
  signedInUser,
  cloudProfile,
  authError,
  leaderboard,
  onSignInGoogle,
  onSignOutGoogle,
  onRefreshLeaderboard,
  onOpenInteractiveMap,
  onEnterArena,
  onResetHudLayout,
  profile,
  onProfileChange,
  botTeammateEnabled,
  onToggleBotTeammate,
  showcaseAutoRotate,
  onToggleShowcaseAutoRotate,
  onZoomShowcase,
  onResetShowcaseView,
}: MainMenuHubProps) {
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [profilePanelTab, setProfilePanelTab] = useState<'profile' | 'settings' | 'ranks'>('profile');
  const [settingsCategory, setSettingsCategory] = useState<SettingsCategory>('gameplay');
  const [showTeammatesDrawer, setShowTeammatesDrawer] = useState(false);
  const [squadDrawerTab, setSquadDrawerTab] = useState<'room' | 'friends'>('room');
  const [friendSearchInput, setFriendSearchInput] = useState('');
  const [showLobbyEmoteWheel, setShowLobbyEmoteWheel] = useState(false);
  const [showCustomizeStrip, setShowCustomizeStrip] = useState(false);
  const [petFilter, setPetFilter] = useState<'all' | PetCategory>('all');
  const [showCartStore, setShowCartStore] = useState(false);
  const [storeCategory, setStoreCategory] = useState<'skins' | 'weapons' | 'pets' | 'vehicles'>('skins');
  const [storeNotice, setStoreNotice] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const [intelQuery, setIntelQuery] = useState('');
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelResult, setIntelResult] = useState<IntelResult | null>(null);
  const [intelError, setIntelError] = useState<string | null>(null);

  const lang = NAV_TRANSLATIONS[settings.language] || NAV_TRANSLATIONS.en;
  const currentMap = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;
  const currentOp = OPERATORS[operatorId] || OPERATORS.kaelen;
  const currentImplant = IMPLANTS[implantId] || IMPLANTS.neural_reflex;
  const currentWeapon = WEAPONS[weaponId] || WEAPONS.m4a1;
  const currentBackpack = BACKPACKS[backpackId] || BACKPACKS.tactical_pack;
  const currentPet = PETS[petId] || PETS.none;
  const currentVehicle = VEHICLE_LIST.find((v) => v.id === vehicleId) || VEHICLE_LIST[0];

  const rankInfo = useMemo(
    () => computeRankInfo(cloudProfile?.totalKills ?? 0, cloudProfile?.totalWins ?? 0),
    [cloudProfile?.totalKills, cloudProfile?.totalWins],
  );

  const normalizedTab: MenuTab = activeTab === 'world' ? 'maps' : activeTab;
  const isHomeScreen = normalizedTab === 'deploy';
  const isMapsOpen = normalizedTab === 'maps';
  const isSelectionScreen =
    normalizedTab === 'armory' ||
    normalizedTab === 'vault' ||
    normalizedTab === 'pets' ||
    normalizedTab === 'garage' ||
    normalizedTab === 'backpacks';
  const isNightMode = settings.timeOfDay === 'night';
  const isRoomHost = Boolean(roomCode && roomHostId && localMpPlayerId && roomHostId === localMpPlayerId);
  const pendingSocialCount = incomingFriendRequests.length + incomingSquadInvites.length;

  const filteredPets = useMemo(() => {
    if (petFilter === 'all') return PET_LIST;
    return PET_LIST.filter((p) => p.category === petFilter || p.id === 'none');
  }, [petFilter]);

  const handleToggleTimeOfDay = () => {
    onSettingsChange({
      ...settings,
      timeOfDay: settings.timeOfDay === 'day' ? 'night' : 'day',
    });
  };

  const inviteUrl =
    typeof window !== 'undefined'
      ? roomCode
        ? `${window.location.origin}/?join=${roomCode}`
        : window.location.origin
      : '';

  const shareMessage = roomCode
    ? `Join my IRON REGIME ${roomMode === '1v1' ? '1v1 Duel' : 'Squad Co-op'} match on ${currentMap.name}! Room Code: ${roomCode} — ${inviteUrl}`
    : `Deploy with me in IRON REGIME (${currentMap.name}) — ${inviteUrl}`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopyInvite = () => {
    if (!inviteUrl) return;
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2200);
  };

  const handleCopyRoomCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'IRON REGIME Squad Invite',
          text: shareMessage,
          url: inviteUrl,
        });
        setShareFeedback('Invite shared!');
        setTimeout(() => setShareFeedback(null), 2200);
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyInvite();
    setShareFeedback('Invite link copied!');
    setTimeout(() => setShareFeedback(null), 2200);
  };

  const fetchTacticalIntel = async (queryText: string) => {
    const clean = queryText.trim();
    if (!clean) return;
    setIntelLoading(true);
    setIntelError(null);
    try {
      const res = await fetch('/api/intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          weapon: currentWeapon.name,
          map: currentMap.name,
        }),
      });
      const data = (await res.json()) as Partial<IntelResult> & { error?: string };
      if (!res.ok) {
        setIntelError(data.error || 'Tactical intel uplink unavailable.');
      } else {
        setIntelResult({
          summary: data.summary || 'No field briefing returned.',
          sources: Array.isArray(data.sources) ? data.sources : [],
        });
      }
    } catch {
      setIntelError('Network error contacting tactical intel uplink.');
    } finally {
      setIntelLoading(false);
    }
  };

  const rightMenuItems: Array<{
    id: 'armory' | 'vault' | 'pets' | 'garage' | 'backpacks';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    testId: string;
  }> = [
    { id: 'armory', label: lang.guns, icon: Crosshair, testId: 'right-menu-guns' },
    { id: 'vault', label: lang.character, icon: Shield, testId: 'right-menu-character' },
    { id: 'pets', label: lang.pets, icon: PawPrint, testId: 'right-menu-pets' },
    { id: 'garage', label: lang.vehicles, icon: Car, testId: 'right-menu-vehicles' },
    { id: 'backpacks', label: lang.backpacks, icon: Backpack, testId: 'right-menu-backpacks' },
  ];

  const cyclePet = (delta: number) => {
    const activePets = PET_LIST.filter((p) => p.id !== 'none');
    const curIdx = activePets.findIndex((p) => p.id === petId);
    const baseIdx = curIdx >= 0 ? curIdx : 0;
    const next = activePets[(baseIdx + delta + activePets.length) % activePets.length];
    if (next) onPetChange(next.id);
  };

  const cycleVehicle = (delta: number) => {
    const curIdx = VEHICLE_LIST.findIndex((v) => v.id === vehicleId);
    const baseIdx = curIdx >= 0 ? curIdx : 0;
    const next = VEHICLE_LIST[(baseIdx + delta + VEHICLE_LIST.length) % VEHICLE_LIST.length];
    if (next) onVehicleChange(next.id);
  };

  const handleStorePurchaseOrEquip = (label: string, cost: number, onEquip: () => void) => {
    if (cost > 0 && profile.credits < cost) {
      setStoreNotice(`Need ${cost - profile.credits} more credits for ${label}`);
      setTimeout(() => setStoreNotice(null), 2200);
      return;
    }
    if (cost > 0) {
      onProfileChange({ ...profile, credits: Math.max(0, profile.credits - cost) });
    }
    onEquip();
    setStoreNotice(`Equipped ${label}`);
    setTimeout(() => setStoreNotice(null), 2000);
  };

  const weaponBonusNotes = useMemo(() => {
    const notes: string[] = [];
    if (weaponAttachments.muzzle === 'suppressor') notes.push('Stealth Flash Hide');
    if (weaponAttachments.muzzle === 'compensator') notes.push('-22% Vertical Recoil');
    if (weaponAttachments.optic === 'holo') notes.push('Fast 1.4x Holo Lock');
    if (weaponAttachments.optic === 'sniper_8x') notes.push('8x Precision Scope');
    if (weaponAttachments.grip === 'angled') notes.push('+18% ADS Speed');
    if (weaponAttachments.grip === 'laser') notes.push('+24% Hip-Fire Accuracy');
    if (notes.length === 0) notes.push(`High-impact ${currentWeapon.caliber} ballistic precision`);
    return notes.join(' · ');
  }, [weaponAttachments, currentWeapon.caliber]);

  const currentPetStats = PET_STATS_META[currentPet.id] || PET_STATS_META.none;
  const currentPackStats = BACKPACK_STATS_META[currentBackpack.id] || BACKPACK_STATS_META.tactical_pack;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP BAR */}
      <header data-testid="top-nav-bar" className="pointer-events-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setShowCustomizeStrip(false);
              setShowLobbyEmoteWheel(false);
              onTabChange('deploy');
            }}
            className="shrink-0 cursor-pointer rounded-lg border border-white/16 bg-[#090f1d]/82 px-2.5 py-1 text-left shadow-md transition hover:border-[#fde68a]/50"
            aria-label="Return to Home Lobby"
          >
            <IronReignLogo size="sm" />
          </button>

          <button
            type="button"
            data-testid="top-nav-maps"
            onClick={() => {
              setShowLobbyEmoteWheel(false);
              setShowTeammatesDrawer(false);
              setShowCustomizeStrip(false);
              setShowCartStore(false);
              onTabChange(isMapsOpen ? 'deploy' : 'maps');
            }}
            className={`flex h-9 sm:h-10 items-center gap-2 rounded-lg border px-3 font-mono text-[10px] font-bold tracking-[0.12em] uppercase transition cursor-pointer ${
              isMapsOpen
                ? 'border-[#fde68a] bg-[#f5b027]/28 text-[#fef3c7] shadow-[0_0_20px_rgba(245,176,39,0.28)]'
                : 'border-white/22 bg-[#0b1120]/92 text-white hover:border-[#fde68a]/80 hover:bg-white/14'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 shrink-0 text-[#fde68a]" />
            <span>{lang.maps}</span>
            <span
              className="hidden sm:inline max-w-[125px] truncate border-l border-white/18 pl-2 text-[9px]"
              style={{ color: currentMap.accentHex }}
            >
              {currentMap.name}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="cart-store-btn"
            onClick={() => {
              setShowLobbyEmoteWheel(false);
              setShowTeammatesDrawer(false);
              setShowCartStore((v) => !v);
            }}
            aria-label="Open Tactical Store & Cart"
            title="Store & Cart"
            className={`${OBSIDIAN_BTN} flex h-9 sm:h-10 items-center gap-1.5 px-2.5 font-mono text-[9px] sm:text-[10px] font-bold uppercase cursor-pointer ${
              showCartStore ? 'border-[#fde68a] bg-[#f5b027]/26 text-[#fef3c7]' : 'border-white/22 text-amber-200 hover:border-[#fde68a]/75'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5 text-[#fde68a]" />
            <span className="hidden sm:inline">SHOP</span>
          </button>

          <button
            type="button"
            onClick={handleToggleTimeOfDay}
            data-testid="day-night-toggle-btn"
            aria-label="Toggle Day and Night lighting mode"
            title={isNightMode ? 'Switch to Bright Day Mode' : 'Switch to Moonlit Night Mode'}
            className={`${OBSIDIAN_BTN} flex h-9 sm:h-10 items-center gap-1.5 px-2.5 font-mono text-[9px] sm:text-[10px] font-bold uppercase cursor-pointer ${
              isNightMode ? 'border-sky-300/65 text-sky-100' : 'border-[#fde68a]/70 text-[#fef3c7]'
            }`}
          >
            {isNightMode ? <Moon className="h-3.5 w-3.5 text-sky-300" /> : <Sun className="h-3.5 w-3.5 text-amber-300" />}
            <span className="hidden md:inline">{isNightMode ? 'NIGHT' : 'DAY'}</span>
          </button>

          <div
            data-testid="unified-profile-cluster"
            className={`${OBSIDIAN_PANEL} flex items-center divide-x divide-white/14 overflow-hidden`}
          >
            <button
              type="button"
              onClick={() => {
                setProfilePanelTab('profile');
                setShowProfilePanel(true);
                onRefreshLeaderboard();
              }}
              aria-label="Open Operative Profile, Level and Ranks"
              data-testid="top-right-profile-btn"
              className="group flex h-9 sm:h-10 items-center gap-2 px-2.5 text-left transition hover:bg-white/10 cursor-pointer"
            >
              <div className="hidden md:flex flex-col items-end leading-tight">
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-mono text-[8px] font-bold tracking-[0.12em] uppercase"
                    style={{ color: rankInfo.tier.color }}
                  >
                    LV.{rankInfo.level}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[8px] font-bold text-[#fef3c7]">
                    <Coins className="h-2.5 w-2.5 text-[#fde68a]" />
                    {profile.credits.toLocaleString()}
                  </span>
                </div>
                <div className="font-display text-sm font-extrabold tracking-wider text-white uppercase leading-none">
                  {playerName}
                </div>
              </div>
              <div
                className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/30 font-display text-xs font-black text-white"
                style={{
                  background: `linear-gradient(135deg, ${currentOp.visual.accentGlowHex}66, rgba(10,14,22,0.94))`,
                }}
              >
                <User className="h-3.5 w-3.5 text-white" />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#070a12] ${
                    signedInUser ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
              </div>
            </button>

            <button
              type="button"
              data-testid="top-right-settings-btn"
              aria-label="Open Settings"
              title="Settings, Audio, Controls & Share"
              onClick={() => {
                setProfilePanelTab('settings');
                setShowProfilePanel(true);
              }}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center text-slate-100 transition hover:bg-white/12 hover:text-[#fde68a] cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* LEFT-SIDE HOME LOBBY MENU RAIL (Guns, Characters, Pets, Vehicles, Backpacks, Emotes) */}
      {isHomeScreen && (
        <div className="pointer-events-auto fixed left-2.5 sm:left-4 top-1/2 z-30 flex -translate-y-1/2 items-center gap-2.5 [@media(max-height:500px)]:top-auto [@media(max-height:500px)]:bottom-2.5 [@media(max-height:500px)]:translate-y-0">
          <nav
            aria-label="Home Lobby Left Menu"
            data-testid="left-side-home-menu"
            className={`${OBSIDIAN_PANEL} flex flex-col items-stretch gap-1 p-1.5 w-[74px] sm:w-[86px] [@media(max-height:500px)]:gap-0.5 [@media(max-height:500px)]:p-1 [@media(max-height:500px)]:w-[72px]`}
          >
            {rightMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => {
                    setShowTeammatesDrawer(false);
                    setShowLobbyEmoteWheel(false);
                    setShowCustomizeStrip(false);
                    onTabChange(item.id);
                  }}
                  className="group flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg border border-transparent py-1.5 text-slate-200 transition hover:border-[#fde68a]/65 hover:bg-white/12 hover:text-white active:scale-[0.97] cursor-pointer [@media(max-height:500px)]:min-h-[40px] [@media(max-height:500px)]:gap-0.5 [@media(max-height:500px)]:py-1"
                >
                  <Icon className="h-4.5 w-4.5 text-slate-100 group-hover:text-[#fde68a] [@media(max-height:500px)]:h-4 [@media(max-height:500px)]:w-4" />
                  <span className="font-mono text-[8px] font-bold tracking-[0.06em] uppercase leading-none">
                    {item.label}
                  </span>
                </button>
              );
            })}

            <div className="my-0.5 h-px w-full bg-white/14" />

            <button
              type="button"
              data-testid="lobby-emote-wheel-btn"
              onClick={() => {
                setShowTeammatesDrawer(false);
                setShowLobbyEmoteWheel((v) => !v);
              }}
              aria-label="Open Emote Wheel"
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg border py-1.5 transition cursor-pointer [@media(max-height:500px)]:min-h-[40px] [@media(max-height:500px)]:gap-0.5 [@media(max-height:500px)]:py-1 ${
                showLobbyEmoteWheel || lobbyEmote !== 'none'
                  ? 'border-[#fde68a] bg-[#f5b027]/25 text-[#fef3c7]'
                  : 'border-transparent text-slate-200 hover:border-[#fde68a]/60 hover:bg-white/12 hover:text-white'
              }`}
            >
              <Smile className="h-4.5 w-4.5 [@media(max-height:500px)]:h-4 [@media(max-height:500px)]:w-4" />
              <span className="font-mono text-[8px] font-bold tracking-[0.06em] uppercase leading-none">
                {lang.emotes}
              </span>
            </button>
          </nav>

          <AnimatePresence>
            {showLobbyEmoteWheel && (
              <motion.div
                initial={{ opacity: 0, scale: 0.88, x: -10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.88, x: -10 }}
                transition={{ duration: 0.16 }}
              >
                <CircularEmoteWheel
                  activeEmote={lobbyEmote}
                  onSelect={(id) => onLobbyEmoteChange(id)}
                  onClose={() => setShowLobbyEmoteWheel(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* RIGHT-SIDE SQUAD BUTTON & DRAWER (Adjusted cleanly like before) */}
      {isHomeScreen && (
        <div
          data-testid="right-side-squad-dock"
          className="pointer-events-auto fixed right-2.5 sm:right-4 top-1/2 z-30 flex -translate-y-1/2 items-center gap-2.5"
        >
          <AnimatePresence>
            {showTeammatesDrawer && (
              <motion.aside
                initial={{ opacity: 0, x: 24, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                data-testid="teammates-drawer"
                className={`${OBSIDIAN_PANEL} max-h-[76vh] w-[min(82vw,310px)] overflow-y-auto p-3.5 space-y-3`}
              >
                <div className="flex items-center justify-between border-b border-white/14 pb-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.16em] uppercase">
                      <span className={`h-2 w-2 rounded-full ${mpConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                      <span className={mpConnected ? 'text-emerald-300' : 'text-amber-300'}>
                        {mpConnected ? `SQUAD READY${pingMs !== null ? ` · ${pingMs}ms` : ''}` : 'CONNECTING'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-extrabold tracking-wider text-white uppercase leading-tight">
                      SQUAD &amp; FRIENDS
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTeammatesDrawer(false)}
                    aria-label="Close squad panel"
                    className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/14 bg-black/45 p-1">
                  <button
                    type="button"
                    data-testid="squad-tab-room"
                    onClick={() => setSquadDrawerTab('room')}
                    className={`rounded-md py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                      squadDrawerTab === 'room'
                        ? 'bg-[#f5b027]/25 text-[#fef3c7] border border-[#fde68a]/60'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ROOM
                  </button>
                  <button
                    type="button"
                    data-testid="squad-tab-friends"
                    onClick={() => setSquadDrawerTab('friends')}
                    className={`relative rounded-md py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                      squadDrawerTab === 'friends'
                        ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-300/60'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    FRIENDS ({friends.length})
                    {pendingSocialCount > 0 && (
                      <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[8px] font-black text-white">
                        {pendingSocialCount}
                      </span>
                    )}
                  </button>
                </div>

                {squadDrawerTab === 'room' ? (
                  <div className="space-y-2.5">
                    {mpError && (
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-400/50 bg-rose-950/60 px-2.5 py-1.5 font-mono text-[10px] text-rose-200">
                        <span>{mpError}</span>
                        {onClearMpError && (
                          <button type="button" onClick={onClearMpError} className="text-rose-100 hover:text-white cursor-pointer">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid="create-coop-room-btn"
                        onClick={() => onCreateRoom('coop')}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-[#fde68a]/70 bg-[#f5b027]/22 px-2.5 py-2 font-mono text-[10px] font-bold text-[#fef3c7] uppercase transition hover:bg-[#f5b027]/35 cursor-pointer"
                      >
                        <Users className="h-3.5 w-3.5" />
                        CREATE CO-OP
                      </button>
                      <button
                        type="button"
                        data-testid="create-1v1-room-btn"
                        onClick={() => onCreateRoom('1v1')}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-300/65 bg-cyan-500/20 px-2.5 py-2 font-mono text-[10px] font-bold text-cyan-100 uppercase transition hover:bg-cyan-500/35 cursor-pointer"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        CREATE 1v1
                      </button>
                    </div>

                    {roomCode && (
                      <div
                        data-testid="active-room-card"
                        className="rounded-lg border border-[#fde68a]/50 bg-[#f5b027]/10 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-mono text-[8px] tracking-[0.16em] text-[#fde68a] uppercase">
                              {roomMode === '1v1' ? '1v1 DUEL' : 'CO-OP SQUAD'} · {roomPlayers.length}/{roomMode === '1v1' ? 2 : 4}
                            </div>
                            <div
                              data-testid="active-room-code"
                              className="font-display text-2xl font-black tracking-[0.22em] text-white leading-none"
                            >
                              {roomCode}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={handleCopyRoomCode}
                              className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-black/45 px-2 py-1.5 font-mono text-[9px] font-bold text-white uppercase hover:border-[#fde68a] cursor-pointer"
                            >
                              {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                              {copiedCode ? 'COPIED' : 'CODE'}
                            </button>
                            {onLeaveRoom && (
                              <button
                                type="button"
                                data-testid="leave-room-btn"
                                onClick={onLeaveRoom}
                                title="Leave Room"
                                className="rounded-md border border-rose-400/45 bg-rose-500/20 p-1.5 text-rose-100 hover:bg-rose-500/35 cursor-pointer"
                              >
                                <LogOut className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {roomPlayers.length > 0 && (
                          <div className="space-y-1 border-t border-white/10 pt-1.5">
                            {roomPlayers.map((pl) => {
                              const isSelf = pl.id === localMpPlayerId;
                              const isHost = pl.id === roomHostId;
                              const voicePeer = voiceState.peers.find((vp) => vp.peerId === pl.id);
                              const speaking = isSelf ? voiceState.localSpeaking : Boolean(voicePeer?.speaking);
                              return (
                                <div
                                  key={pl.id}
                                  className={`flex items-center justify-between rounded-md border px-2 py-1 font-mono text-[9px] uppercase ${
                                    speaking
                                      ? 'border-emerald-300/75 bg-emerald-500/15 text-emerald-100'
                                      : 'border-white/12 bg-black/40 text-slate-100'
                                  }`}
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${
                                        pl.ready || isHost ? 'bg-emerald-400' : 'bg-amber-400'
                                      }`}
                                    />
                                    <span className="truncate font-bold">{pl.name}</span>
                                    {isSelf && <span className="text-[8px] text-cyan-300">(YOU)</span>}
                                    {isHost && <span className="text-[8px] text-[#fde68a]">(HOST)</span>}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {voicePeer && !isSelf && (
                                      <button
                                        type="button"
                                        onClick={() => onTogglePeerMute(pl.id)}
                                        title={voicePeer.mutedLocally ? 'Unmute Teammate' : 'Mute Teammate'}
                                        className="rounded bg-white/10 p-0.5 text-slate-200 hover:bg-white/20 cursor-pointer"
                                      >
                                        {voicePeer.mutedLocally ? (
                                          <VolumeX className="h-3 w-3 text-rose-300" />
                                        ) : (
                                          <Volume2 className="h-3 w-3 text-emerald-300" />
                                        )}
                                      </button>
                                    )}
                                    <span className="text-[8px] text-slate-300">{pl.ready || isHost ? 'READY' : 'WAIT'}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                          {onToggleReady && (
                            <button
                              type="button"
                              data-testid="room-ready-btn"
                              onClick={onToggleReady}
                              className={`rounded-md border py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                                localReady
                                  ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                                  : 'border-white/20 bg-black/45 text-slate-200 hover:border-[#fde68a]'
                              }`}
                            >
                              {localReady ? 'READY ✓' : 'SET READY'}
                            </button>
                          )}
                          {isRoomHost && onStartRoomMatch ? (
                            <button
                              type="button"
                              data-testid="room-start-match-btn"
                              onClick={onStartRoomMatch}
                              className="rounded-md border border-[#fde68a] bg-[#f5b027] py-1.5 font-mono text-[9px] font-black text-black uppercase hover:brightness-105 cursor-pointer"
                            >
                              START SQUAD
                            </button>
                          ) : (
                            <div className="flex items-center justify-center rounded-md border border-white/12 bg-black/35 font-mono text-[8px] text-slate-300 uppercase">
                              HOST STARTS
                            </div>
                          )}
                        </div>

                        <div
                          data-testid="squad-voice-panel"
                          className="rounded-md border border-cyan-300/35 bg-cyan-950/35 p-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold text-cyan-200 uppercase">
                              {voiceState.joined ? (
                                <Mic className={`h-3.5 w-3.5 ${voiceState.localSpeaking ? 'text-emerald-300' : 'text-cyan-300'}`} />
                              ) : (
                                <MicOff className="h-3.5 w-3.5 text-slate-400" />
                              )}
                              VOICE {voiceState.joined ? `(${voiceState.peers.length + 1})` : 'OFF'}
                            </span>
                            <div className="flex items-center gap-1">
                              {voiceState.joined ? (
                                <>
                                  <button
                                    type="button"
                                    data-testid="voice-mute-btn"
                                    onClick={onToggleMicMute}
                                    className={`rounded border px-2 py-0.5 font-mono text-[8px] font-bold uppercase cursor-pointer ${
                                      voiceState.micMuted
                                        ? 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                                        : 'border-emerald-300/60 bg-emerald-500/20 text-emerald-100'
                                    }`}
                                  >
                                    {voiceState.micMuted ? 'MUTED' : 'MIC ON'}
                                  </button>
                                  <button
                                    type="button"
                                    data-testid="voice-leave-btn"
                                    onClick={onLeaveVoice}
                                    className="rounded border border-rose-400/50 bg-rose-500/20 p-1 text-rose-100 hover:bg-rose-500/35 cursor-pointer"
                                    title="Leave Voice Chat"
                                  >
                                    <PhoneOff className="h-3 w-3" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  data-testid="voice-join-btn"
                                  onClick={onJoinVoice}
                                  className="inline-flex items-center gap-1 rounded border border-cyan-300/65 bg-cyan-500/25 px-2 py-0.5 font-mono text-[8px] font-bold text-cyan-100 uppercase hover:bg-cyan-500/40 cursor-pointer"
                                >
                                  <PhoneCall className="h-3 w-3" />
                                  JOIN
                                </button>
                              )}
                            </div>
                          </div>
                          {voiceState.error && <div className="font-mono text-[8px] text-rose-300">{voiceState.error}</div>}
                        </div>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (joinCodeInput.trim().length >= 3) {
                          onJoinRoom(joinCodeInput.trim().toUpperCase(), mode === '1v1' ? '1v1' : 'coop');
                        }
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        maxLength={6}
                        value={joinCodeInput}
                        onChange={(e) => onJoinCodeInputChange(e.target.value.toUpperCase())}
                        placeholder="ENTER ROOM CODE"
                        data-testid="join-room-code-input"
                        className="flex-1 rounded-lg border border-white/18 bg-black/50 px-2.5 py-1.5 font-mono text-[10px] uppercase text-white placeholder:text-slate-400 focus:border-[#fde68a] focus:outline-none"
                      />
                      <button
                        type="submit"
                        data-testid="join-room-submit-btn"
                        className="rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 font-mono text-[10px] font-bold text-white uppercase hover:bg-white/25 cursor-pointer"
                      >
                        JOIN
                      </button>
                    </form>

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="whatsapp-share-btn"
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300/75 bg-emerald-500/28 px-2.5 py-2 font-mono text-[9px] font-bold text-emerald-50 uppercase transition hover:bg-emerald-500/42"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WHATSAPP
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-black/45 px-2.5 py-2 font-mono text-[9px] font-bold text-slate-100 uppercase hover:border-[#fde68a]/60 cursor-pointer"
                      >
                        {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedInvite ? 'COPIED' : 'COPY LINK'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div data-testid="friends-social-panel" className="space-y-2.5">
                    {!signedInUser ? (
                      <div className="rounded-lg border border-[#fde68a]/35 bg-[#f5b027]/10 p-3 text-center space-y-2">
                        <p className="font-mono text-[10px] text-slate-200">
                          Sign in with Google to add friends, see online status, and send instant squad invites.
                        </p>
                        <button
                          type="button"
                          onClick={onSignInGoogle}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#fde68a]/70 bg-[#f5b027]/25 px-3 py-1.5 font-mono text-[10px] font-bold text-[#fef3c7] uppercase hover:bg-[#f5b027]/40 cursor-pointer"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          SIGN IN WITH GOOGLE
                        </button>
                      </div>
                    ) : (
                      <>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            onSearchFriends(friendSearchInput);
                          }}
                          className="flex gap-1.5"
                        >
                          <input
                            type="text"
                            value={friendSearchInput}
                            onChange={(e) => setFriendSearchInput(e.target.value)}
                            placeholder="SEARCH CALLSIGN..."
                            data-testid="friend-search-input"
                            className="min-w-0 flex-1 rounded-lg border border-white/18 bg-black/45 px-2.5 py-1.5 font-mono text-[10px] text-white placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg border border-cyan-300/50 bg-cyan-500/20 px-2.5 py-1.5 font-mono text-[9px] font-bold text-cyan-100 uppercase hover:bg-cyan-500/35 cursor-pointer"
                          >
                            <Search className="h-3.5 w-3.5" />
                          </button>
                        </form>

                        {socialNotice && (
                          <div className="rounded-md border border-cyan-300/35 bg-cyan-500/15 px-2.5 py-1 font-mono text-[9px] text-cyan-100">
                            {socialNotice}
                          </div>
                        )}

                        {friendSearchResults.length > 0 && (
                          <div className="space-y-1 rounded-lg border border-white/12 bg-black/35 p-2">
                            <div className="font-mono text-[8px] text-cyan-200 uppercase">SEARCH RESULTS</div>
                            {friendSearchResults.map((u) => (
                              <div
                                key={u.uid}
                                className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1 font-mono text-[9px]"
                              >
                                <span className="truncate font-bold text-white uppercase">
                                  {u.callsign} · LV.{u.level}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSendFriendRequest(u.uid, u.callsign)}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-500/25 px-2 py-0.5 text-[8px] font-bold text-emerald-100 uppercase hover:bg-emerald-500/40 cursor-pointer"
                                >
                                  <UserPlus className="h-3 w-3" />
                                  ADD
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {incomingSquadInvites.length > 0 && (
                          <div className="space-y-1 rounded-lg border border-[#fde68a]/45 bg-[#f5b027]/12 p-2">
                            <div className="font-mono text-[8px] font-bold text-[#fde68a] uppercase">
                              SQUAD INVITES ({incomingSquadInvites.length})
                            </div>
                            {incomingSquadInvites.map((inv) => (
                              <div
                                key={inv.id}
                                className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1.5 font-mono text-[9px]"
                              >
                                <div className="min-w-0">
                                  <div className="truncate font-bold text-white uppercase">{inv.fromCallsign}</div>
                                  <div className="text-[8px] text-amber-200 uppercase">
                                    ROOM {inv.roomCode} · {inv.mode}
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onRespondSquadInvite(inv, true)}
                                    className="rounded bg-emerald-400 px-2 py-0.5 text-[8px] font-black text-black uppercase cursor-pointer"
                                  >
                                    JOIN
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRespondSquadInvite(inv, false)}
                                    className="rounded bg-white/15 px-1.5 py-0.5 text-[8px] text-slate-200 uppercase cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {incomingFriendRequests.length > 0 && (
                          <div className="space-y-1 rounded-lg border border-cyan-300/35 bg-cyan-500/10 p-2">
                            <div className="font-mono text-[8px] font-bold text-cyan-200 uppercase">
                              FRIEND REQUESTS ({incomingFriendRequests.length})
                            </div>
                            {incomingFriendRequests.map((req) => (
                              <div
                                key={req.id}
                                className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1 font-mono text-[9px]"
                              >
                                <span className="truncate font-bold text-white uppercase">{req.fromCallsign}</span>
                                <div className="flex gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onRespondFriendRequest(req, true)}
                                    className="rounded bg-emerald-400 px-2 py-0.5 text-[8px] font-black text-black uppercase cursor-pointer"
                                  >
                                    ACCEPT
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRespondFriendRequest(req, false)}
                                    className="rounded bg-white/15 px-1.5 py-0.5 text-[8px] text-slate-200 uppercase cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1 rounded-lg border border-white/12 bg-black/32 p-2">
                          <div className="font-mono text-[8px] text-slate-300 uppercase">
                            MY FRIENDS ({friends.length})
                          </div>
                          {friends.length === 0 ? (
                            <div className="font-mono text-[9px] text-slate-400">
                              No friends yet. Search a callsign above to squad up.
                            </div>
                          ) : (
                            <div className="max-h-36 space-y-1 overflow-y-auto">
                              {friends.map((f) => (
                                <div
                                  key={f.friendshipId}
                                  className="flex items-center justify-between gap-1.5 rounded border border-white/10 bg-black/45 px-2 py-1.5 font-mono text-[9px]"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${f.online ? 'bg-emerald-400' : 'bg-slate-500'}`}
                                    />
                                    <div className="min-w-0">
                                      <div className="truncate font-bold text-white uppercase">{f.friendCallsign}</div>
                                      <div className="text-[7px] text-slate-400 uppercase">
                                        {f.online ? (f.activeRoomCode ? `IN ROOM ${f.activeRoomCode}` : 'ONLINE') : 'OFFLINE'}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => onInviteFriendToRoom(f.friendUid)}
                                      className="inline-flex items-center gap-1 rounded bg-[#f5b027]/25 border border-[#fde68a]/50 px-1.5 py-0.5 text-[8px] font-bold text-[#fef3c7] uppercase hover:bg-[#f5b027]/40 cursor-pointer"
                                    >
                                      <Send className="h-2.5 w-2.5" />
                                      INVITE
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveFriend(f.friendshipId)}
                                      title="Remove Friend"
                                      className="rounded bg-white/10 p-0.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </motion.aside>
            )}
          </AnimatePresence>

          <nav
            aria-label="Squad Dock"
            data-testid="right-side-home-menu"
            className={`${OBSIDIAN_PANEL} flex flex-col items-stretch gap-1 p-1.5 w-[68px] sm:w-[78px]`}
          >
            <button
              type="button"
              onClick={() => {
                setShowLobbyEmoteWheel(false);
                const next = !showTeammatesDrawer;
                setShowTeammatesDrawer(next);
                if (next) onRefreshRooms();
              }}
              aria-label="Toggle Squad & Friends Panel"
              data-testid="teammates-plus-btn"
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg border py-2 transition cursor-pointer ${
                showTeammatesDrawer || roomCode
                  ? 'border-[#fde68a] bg-[#f5b027]/26 text-[#fef3c7]'
                  : 'border-white/20 bg-white/10 text-white hover:border-[#fde68a]/80 hover:bg-white/16'
              }`}
            >
              {showTeammatesDrawer ? <X className="h-4.5 w-4.5" /> : <Users className="h-4.5 w-4.5 text-[#fde68a]" />}
              <span className="font-mono text-[8px] font-bold tracking-[0.1em] uppercase leading-none">
                {roomCode ? roomCode : 'SQUAD'}
              </span>
              {pendingSocialCount > 0 && !showTeammatesDrawer && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[8px] font-black text-white">
                  {pendingSocialCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="squad-quick-bot-btn"
              onClick={onToggleBotTeammate}
              aria-label="Toggle AI Squad Bot"
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 transition cursor-pointer ${
                botTeammateEnabled
                  ? 'border-cyan-300/80 bg-cyan-500/22 text-cyan-100'
                  : 'border-transparent text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Bot className="h-4 w-4" />
              <span className="font-mono text-[7px] font-bold tracking-[0.06em] uppercase leading-none">
                {botTeammateEnabled ? 'BOT ON' : 'AI BOT'}
              </span>
            </button>
          </nav>
        </div>
      )}

      {/* SLIM RIGHT-SIDE MAP SELECTION PANEL (Keeps full 3D lobby visible!) */}
      <AnimatePresence>
        {isMapsOpen && (
          <motion.section
            key="maps-slide-panel"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.16 }}
            data-testid="drawer-maps"
            className="pointer-events-auto fixed right-2.5 sm:right-4 bottom-2.5 sm:bottom-4 top-14 sm:top-16 z-30 flex w-[min(84vw,292px)] flex-col overflow-hidden rounded-2xl border border-white/24 bg-[linear-gradient(155deg,rgba(10,16,28,0.92)_0%,rgba(5,9,16,0.95)_100%)] p-3 shadow-[0_20px_56px_rgba(0,0,0,0.82)]"
          >
            <div className="flex items-start justify-between gap-2 border-b border-white/14 pb-2.5">
              <div className="min-w-0">
                <div className="font-mono text-[8px] tracking-[0.18em] text-[#fde68a] uppercase">
                  SELECT ARENA
                </div>
                <h2 className="truncate font-display text-xl sm:text-2xl font-black tracking-wider text-white uppercase leading-tight">
                  {currentMap.name}
                </h2>
              </div>
              <button
                type="button"
                data-testid="close-maps-panel-btn"
                onClick={() => onTabChange('deploy')}
                aria-label="Close Maps Panel"
                className="shrink-0 rounded-lg border border-white/18 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-0.5">
              {MAP_THEME_LIST.map((m) => {
                const active = m.id === mapThemeId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`map-card-${m.id}`}
                    onClick={() => onMapThemeChange(m.id)}
                    className={`group relative flex min-h-[62px] w-full items-center gap-2.5 overflow-hidden rounded-xl border p-1.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#fde68a] bg-[#f5b027]/16 shadow-[0_0_16px_rgba(245,176,39,0.25)]'
                        : 'border-white/14 bg-black/50 hover:border-white/40'
                    }`}
                  >
                    <div className="relative h-12 w-18 shrink-0 overflow-hidden rounded-lg border border-white/20">
                      <Image
                        src={m.loadingImage}
                        alt={m.name}
                        fill
                        sizes="72px"
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-display text-sm sm:text-base font-extrabold tracking-wider text-white uppercase leading-tight">
                          {m.name}
                        </span>
                        {active && (
                          <span className="shrink-0 rounded bg-[#f5b027] px-1 py-0.5 font-mono text-[6.5px] font-black text-black uppercase">
                            ON
                          </span>
                        )}
                      </div>
                      <div className="truncate font-mono text-[7.5px] uppercase" style={{ color: m.accentHex }}>
                        {m.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}

              <div className="pt-1">
                <div className="mb-1 font-mono text-[8px] tracking-[0.18em] text-slate-300/80 uppercase">
                  DROP SECTOR
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DROP_ZONE_LIST.map((dz) => (
                    <button
                      key={dz.id}
                      type="button"
                      onClick={() => onDropZoneChange(dz.id)}
                      className={`rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                        dz.id === dropZoneId
                          ? 'border-[#fde68a]/85 bg-[#f5b027]/22 text-white'
                          : 'border-white/14 bg-black/40 text-slate-200/80 hover:border-white/30'
                      }`}
                    >
                      <div className="truncate font-mono text-[8.5px] font-bold uppercase">{dz.name}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2.5 space-y-1.5 border-t border-white/12 pt-2.5">
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleTimeOfDay}
                  className="flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg border border-white/18 bg-white/8 px-2 font-mono text-[8.5px] font-bold text-slate-100 uppercase hover:border-[#fde68a] cursor-pointer"
                >
                  {isNightMode ? <Moon className="h-3 w-3 text-sky-300" /> : <Sun className="h-3 w-3 text-amber-300" />}
                  <span>{isNightMode ? 'NIGHT' : 'DAY'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenInteractiveMap}
                  className="flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-cyan-300/45 bg-cyan-500/18 px-2.5 font-mono text-[8.5px] font-bold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>ZOOM</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="map-confirm-apply-btn"
                  onClick={() => onTabChange('deploy')}
                  className="min-h-[38px] rounded-lg border border-white/25 bg-white/12 font-mono text-[9px] font-bold text-white uppercase hover:border-[#fde68a] cursor-pointer"
                >
                  APPLY
                </button>
                <button
                  type="button"
                  onClick={onEnterArena}
                  className="flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-[#fde68a]/90 bg-[linear-gradient(135deg,#f8d16a_0%,#e29922_100%)] font-display text-base font-black tracking-wider text-[#090c10] uppercase cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{lang.enterArena}</span>
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* SELECTION SCREEN: TOP 2-MODE / 3-STATE BAR + LEFT THUMBNAIL STRIP + RIGHT STATS CARD */}
      {isSelectionScreen && (
        <div className="pointer-events-none my-1 flex flex-1 flex-col gap-1.5 overflow-hidden">
          {/* Top-center View Mode Switcher: Live Lobby | Preview Only -> (Object Only / Character + Object) */}
          <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-1.5">
            <div
              data-testid="lobby-view-mode-switcher"
              className="flex items-center gap-1 rounded-lg border border-white/20 bg-[#080d18]/92 p-0.5 shadow-lg"
            >
              <button
                type="button"
                data-testid="view-mode-live"
                onClick={() => onLobbyViewModeChange('live')}
                className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[9px] font-bold tracking-wider uppercase transition cursor-pointer ${
                  lobbyViewMode === 'live' ? 'bg-[#f5b027] text-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>LIVE LOBBY</span>
              </button>
              <button
                type="button"
                data-testid="view-mode-inspect"
                onClick={() =>
                  onLobbyViewModeChange(lobbyViewMode === 'live' ? 'preview_object' : lobbyViewMode)
                }
                className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[9px] font-bold tracking-wider uppercase transition cursor-pointer ${
                  lobbyViewMode !== 'live' ? 'bg-cyan-400 text-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Eye className="h-3 w-3" />
                <span>PREVIEW ONLY</span>
              </button>
            </div>

            {lobbyViewMode !== 'live' && (
              <div
                data-testid="preview-submode-switcher"
                className="flex items-center gap-1 rounded-lg border border-cyan-300/45 bg-[#07121f]/94 p-0.5 shadow-lg"
              >
                <button
                  type="button"
                  data-testid="view-mode-object"
                  onClick={() => onLobbyViewModeChange('preview_object')}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 font-mono text-[9px] font-bold uppercase transition cursor-pointer ${
                    lobbyViewMode === 'preview_object'
                      ? 'bg-cyan-300 text-black'
                      : 'text-cyan-100/80 hover:text-white'
                  }`}
                >
                  OBJECT ONLY
                </button>
                <button
                  type="button"
                  data-testid="view-mode-combo"
                  onClick={() => onLobbyViewModeChange('preview_combo')}
                  className={`min-h-[34px] rounded-md px-2.5 py-1 font-mono text-[9px] font-bold uppercase transition cursor-pointer ${
                    lobbyViewMode === 'preview_combo'
                      ? 'bg-[#fde68a] text-black'
                      : 'text-amber-100/80 hover:text-white'
                  }`}
                >
                  CHAR + OBJECT
                </button>
              </div>
            )}
          </div>

          <div className="pointer-events-none flex min-h-0 flex-1 items-start justify-between gap-2">
            {/* LEFT-SIDE VERTICAL THUMBNAIL PICKER */}
            <aside
              data-testid={`left-selector-${normalizedTab}`}
              className={`${OBSIDIAN_PANEL} pointer-events-auto flex max-h-full w-[166px] sm:w-[214px] flex-col gap-1.5 overflow-hidden p-2`}
            >
              {normalizedTab === 'pets' && (
                <div className="grid grid-cols-3 gap-1 rounded-md border border-white/12 bg-black/50 p-0.5">
                  {(
                    [
                      { id: 'all', label: 'ALL' },
                      { id: 'animal', label: 'ANIM' },
                      { id: 'fantasy', label: 'MYTH' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      data-testid={`pet-filter-${f.id}`}
                      onClick={() => setPetFilter(f.id)}
                      className={`min-h-[28px] rounded font-mono text-[8px] font-bold uppercase cursor-pointer ${
                        petFilter === f.id ? 'bg-[#f5b027] text-black' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain touch-pan-y pr-0.5">
                {normalizedTab === 'armory' &&
                  WEAPON_LIST.map((w) => {
                    const active = w.id === weaponId;
                    const m = weaponMastery[w.id] || { kills: 0, headshots: 0 };
                    const thumb = getThumbnailForWeapon(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        data-testid={`weapon-card-${w.id}`}
                        onClick={() => {
                          onArmoryInspectModeChange('weapon');
                          onWeaponChange(w.id);
                        }}
                        className={`flex min-h-[54px] w-full shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#fde68a] bg-[#f5b027]/20 text-white'
                            : 'border-white/14 bg-black/50 text-slate-200 hover:border-white/40'
                        }`}
                      >
                        <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-md border border-white/18 bg-[#0b1220]">
                          {thumb ? (
                            <Image src={thumb} alt={w.name} fill sizes="48px" referrerPolicy="no-referrer" className="object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center"><Crosshair className="h-4 w-4 text-amber-300" /></div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-sm font-extrabold uppercase leading-tight">{w.name}</div>
                          <div className="font-mono text-[8px] text-slate-300/85 uppercase">
                            DMG {w.damage} · {m.kills}K
                          </div>
                        </div>
                      </button>
                    );
                  })}

                {normalizedTab === 'vault' &&
                  OPERATOR_LIST.map((op) => {
                    const active = op.id === operatorId;
                    const thumb = getThumbnailForOperator(op.id);
                    return (
                      <button
                        key={op.id}
                        type="button"
                        data-testid={`operator-card-${op.id}`}
                        onClick={() => onOperatorChange(op.id)}
                        className={`flex min-h-[54px] w-full shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#fde68a] bg-[#f5b027]/20 text-white'
                            : 'border-white/14 bg-black/50 text-slate-200 hover:border-white/40'
                        }`}
                      >
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-white/25">
                          <Image src={thumb} alt={op.fullName} fill sizes="40px" referrerPolicy="no-referrer" className="object-cover object-top" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: op.visual.accentGlowHex }} />
                            <span className="truncate font-display text-sm font-extrabold uppercase leading-tight">{op.firstName}</span>
                          </div>
                          <div className="truncate font-mono text-[8px] text-slate-300/85 uppercase">{op.role}</div>
                        </div>
                      </button>
                    );
                  })}

                {normalizedTab === 'garage' &&
                  VEHICLE_LIST.map((v) => {
                    const active = v.id === vehicleId;
                    const thumb = getThumbnailForVehicle(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        data-testid={`vehicle-card-${v.id}`}
                        onClick={() => onVehicleChange(v.id)}
                        className={`flex min-h-[54px] w-full shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#fde68a] bg-[#f5b027]/20 text-white'
                            : 'border-white/14 bg-black/50 text-slate-200 hover:border-white/40'
                        }`}
                      >
                        <div className="relative h-10 w-12 shrink-0 overflow-hidden rounded-md border border-white/18 bg-[#0b1220]">
                          <Image src={thumb} alt={v.name} fill sizes="48px" referrerPolicy="no-referrer" className="object-cover" />
                          <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 p-0.5">
                            {v.kind === 'bike' ? <Bike className="h-2.5 w-2.5 text-cyan-300" /> : <Car className="h-2.5 w-2.5 text-amber-300" />}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-sm font-extrabold uppercase leading-tight">{v.name}</div>
                          <div className="font-mono text-[8px] text-slate-300/85 uppercase">
                            {Math.round(v.maxSpeed * 3.6)} KM/H · {v.armor}H
                          </div>
                        </div>
                      </button>
                    );
                  })}

                {normalizedTab === 'backpacks' &&
                  BACKPACK_LIST.map((bp) => {
                    const active = bp.id === backpackId;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        data-testid={`backpack-card-${bp.id}`}
                        onClick={() => onBackpackChange(bp.id)}
                        className={`flex min-h-[54px] w-full shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#fde68a] bg-[#f5b027]/20 text-white'
                            : 'border-white/14 bg-black/50 text-slate-200 hover:border-white/40'
                        }`}
                      >
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/22"
                          style={{ background: `radial-gradient(circle, ${bp.accentHex}44 0%, rgba(8,12,20,0.95) 80%)` }}
                        >
                          <Backpack className="h-5 w-5" style={{ color: bp.accentHex }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-sm font-extrabold uppercase leading-tight">{bp.name}</div>
                          <div className="font-mono text-[8px] text-cyan-200/90 uppercase">{bp.capacityLabel}</div>
                        </div>
                      </button>
                    );
                  })}

                {normalizedTab === 'pets' &&
                  filteredPets.map((pet) => {
                    const active = pet.id === petId;
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        data-testid={`pet-card-${pet.id}`}
                        onClick={() => onPetChange(pet.id)}
                        className={`flex min-h-[52px] w-full shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-[#fde68a] bg-[#f5b027]/20 text-white'
                            : 'border-white/14 bg-black/50 text-slate-200 hover:border-white/40'
                        }`}
                      >
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/22"
                          style={{ background: `radial-gradient(circle, ${pet.accentHex}4a 0%, rgba(8,12,20,0.95) 80%)` }}
                        >
                          <PawPrint className="h-4.5 w-4.5" style={{ color: pet.accentHex }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-display text-sm font-extrabold uppercase leading-tight">{pet.name}</div>
                          <div className="truncate font-mono text-[8px] text-slate-300/85 uppercase">{pet.species}</div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </aside>

            {/* Open 360° Drag Zone in Center */}
            <div className="pointer-events-none flex-1" />

            {/* RIGHT-SIDE COMPACT STATS, ADVANTAGES & 360° CONTROLS */}
            <aside
              data-testid="selection-stats-card"
              className={`${OBSIDIAN_PANEL} pointer-events-auto hidden sm:block max-h-full w-[228px] overflow-y-auto p-3 space-y-2`}
            >
              {normalizedTab === 'armory' &&
                (armoryInspectMode === 'implant' ? (
                  <>
                    <div className="border-b border-white/12 pb-1.5">
                      <div className="font-mono text-[8px] tracking-[0.18em] text-cyan-300 uppercase">
                        CYBER IMPLANT · {currentImplant.slot}
                      </div>
                      <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                        {currentImplant.name}
                      </h2>
                    </div>
                    <div className="space-y-1.5">
                      <StatBarRow label="ARMOR BONUS" valueText={`+${currentImplant.armorBonus}`} pct={Math.min(100, 35 + currentImplant.armorBonus * 2.5)} color="#38bdf8" />
                      <StatBarRow label="SPEED BOOST" valueText={`${Math.round(currentImplant.speedMult * 100)}%`} pct={Math.min(100, currentImplant.speedMult * 80)} color="#34d399" />
                      <StatBarRow label="RECOIL CTRL" valueText={`${Math.round((2 - currentImplant.recoilMult) * 100)}%`} pct={Math.min(100, (2 - currentImplant.recoilMult) * 80)} color="#a78bfa" />
                    </div>
                    <div className="rounded-lg border border-cyan-300/35 bg-cyan-500/12 px-2 py-1.5 font-mono text-[9px] text-cyan-100">
                      {currentImplant.bonusLabel}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2 border-b border-white/12 pb-1.5">
                      <div>
                        <div className="font-mono text-[8px] tracking-[0.18em] text-[#fde68a] uppercase">
                          {currentWeapon.category} · {currentWeapon.caliber}
                        </div>
                        <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                          {currentWeapon.name}
                        </h2>
                      </div>
                      <span className="rounded border border-amber-300/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#fde68a]">
                        x{currentWeapon.headshotMult.toFixed(1)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <StatBarRow label="DAMAGE" valueText={`${currentWeapon.damage}`} pct={(currentWeapon.damage / 95) * 100} color="#f5b027" />
                      <StatBarRow label="FIRE RATE" valueText={`${currentWeapon.fireRate.toFixed(1)}/s`} pct={(currentWeapon.fireRate / 13) * 100} color="#38bdf8" />
                      <StatBarRow label="ACCURACY" valueText={`${clampPct((1 - currentWeapon.spreadAds / 0.028) * 100)}%`} pct={(1 - currentWeapon.spreadAds / 0.028) * 100} color="#34d399" />
                      <StatBarRow label="RANGE" valueText={`${currentWeapon.range}m`} pct={(currentWeapon.range / 170) * 100} color="#fb923c" />
                    </div>
                    <div className="rounded-lg border border-[#fde68a]/35 bg-[#f5b027]/12 px-2 py-1 font-mono text-[8px] text-amber-100 leading-relaxed">
                      {weaponBonusNotes}
                    </div>
                  </>
                ))}

              {normalizedTab === 'vault' && (
                <>
                  <div className="border-b border-white/12 pb-1.5">
                    <div className="font-mono text-[8px] tracking-[0.18em] uppercase" style={{ color: currentOp.visual.accentGlowHex }}>
                      {currentOp.role} · {currentOp.origin}
                    </div>
                    <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                      {currentOp.fullName}
                    </h2>
                  </div>
                  <div className="space-y-1.5">
                    <StatBarRow label="ARMOR" valueText={`${currentOp.stats.armor}`} pct={currentOp.stats.armor} color="#f5b027" />
                    <StatBarRow label="MOBILITY" valueText={`${currentOp.stats.mobility}`} pct={currentOp.stats.mobility} color="#34d399" />
                    <StatBarRow label="PRECISION" valueText={`${currentOp.stats.precision}`} pct={currentOp.stats.precision} color="#38bdf8" />
                    <StatBarRow label="TACTICS" valueText={`${currentOp.stats.tactics}`} pct={currentOp.stats.tactics} color="#c084fc" />
                  </div>
                  <div className="rounded-lg border border-[#fde68a]/35 bg-[#f5b027]/12 px-2 py-1 font-mono text-[8px] text-amber-100 leading-relaxed">
                    <span className="font-bold text-[#fde68a] uppercase">{currentOp.specialMove.name}: </span>
                    {currentOp.specialMove.description}
                  </div>
                </>
              )}

              {normalizedTab === 'pets' && (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-white/12 pb-1.5">
                    <div>
                      <div className="font-mono text-[8px] tracking-[0.18em] uppercase" style={{ color: currentPet.accentHex }}>
                        {currentPet.species}
                      </div>
                      <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                        {currentPet.name}
                      </h2>
                    </div>
                    <span className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[7px] font-bold text-slate-200 uppercase">
                      {currentPet.category}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <StatBarRow label="AGILITY" valueText={`${currentPetStats.agility}`} pct={currentPetStats.agility} color="#34d399" />
                    <StatBarRow label="AURA" valueText={`${currentPetStats.aura}`} pct={currentPetStats.aura} color={currentPet.accentHex} />
                    <StatBarRow label="STEALTH" valueText={`${currentPetStats.stealth}`} pct={currentPetStats.stealth} color="#38bdf8" />
                  </div>
                  <div className="rounded-lg border border-cyan-300/35 bg-cyan-500/12 px-2 py-1 font-mono text-[8px] text-cyan-100 leading-relaxed">
                    {currentPet.perk}
                  </div>
                </>
              )}

              {normalizedTab === 'garage' && (
                <>
                  <div className="border-b border-white/12 pb-1.5">
                    <div className="font-mono text-[8px] tracking-[0.18em] text-cyan-300 uppercase">{currentVehicle.category}</div>
                    <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                      {currentVehicle.name}
                    </h2>
                  </div>
                  <div className="space-y-1.5">
                    <StatBarRow label="TOP SPEED" valueText={`${Math.round(currentVehicle.maxSpeed * 3.6)} KM/H`} pct={(currentVehicle.maxSpeed / 42) * 100} color="#f5b027" />
                    <StatBarRow label="ARMOR" valueText={`${currentVehicle.armor} HP`} pct={(currentVehicle.armor / 360) * 100} color="#38bdf8" />
                    <StatBarRow label="ACCEL" valueText={`${currentVehicle.accel} m/s²`} pct={(currentVehicle.accel / 28) * 100} color="#34d399" />
                  </div>
                </>
              )}

              {normalizedTab === 'backpacks' && (
                <>
                  <div className="border-b border-white/12 pb-1.5">
                    <div className="font-mono text-[8px] tracking-[0.18em] uppercase" style={{ color: currentBackpack.accentHex }}>
                      {currentBackpack.tier}
                    </div>
                    <h2 className="font-display text-lg font-black tracking-wider text-white uppercase leading-tight">
                      {currentBackpack.name}
                    </h2>
                  </div>
                  <div className="space-y-1.5">
                    <StatBarRow label="CAPACITY" valueText={currentBackpack.capacityLabel} pct={currentPackStats.capacity} color="#f5b027" />
                    <StatBarRow label="ARMOR" valueText={`${currentPackStats.armor}%`} pct={currentPackStats.armor} color="#38bdf8" />
                    <StatBarRow label="MOBILITY" valueText={`${currentPackStats.mobility}%`} pct={currentPackStats.mobility} color="#34d399" />
                  </div>
                  <div className="rounded-lg border border-[#fde68a]/35 bg-[#f5b027]/12 px-2 py-1 font-mono text-[8px] text-amber-100 leading-relaxed">
                    {currentBackpack.description}
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      )}

      {isHomeScreen && <div className="pointer-events-none flex-1" />}

      {/* HOME SCREEN FOOTER: Quick Pet & Vehicle Pills + SOLO/CO-OP/1v1 Stacked ABOVE PLAY */}
      {isHomeScreen && (
        <footer className="pointer-events-none flex items-end justify-between gap-2">
          {/* Quick Pet & Vehicle Lobby Selectors (with instant 3D swap FX) */}
          <div className="pointer-events-auto ml-[80px] sm:ml-[96px] flex flex-wrap items-center gap-1.5">
            <div
              data-testid="lobby-quick-pet"
              className={`${OBSIDIAN_PANEL} flex items-center gap-0.5 px-1.5 py-1`}
            >
              <PawPrint className="h-3.5 w-3.5 shrink-0 text-amber-300 mx-0.5" />
              <button
                type="button"
                data-testid="lobby-quick-pet-cycle"
                onClick={() => cyclePet(1)}
                className="max-w-[92px] truncate px-1 font-mono text-[8.5px] font-bold text-white uppercase hover:text-[#fde68a] cursor-pointer"
                title="Tap to swap pet"
              >
                {currentPet.id === 'none' ? 'NO PET' : currentPet.name}
              </button>
              <button
                type="button"
                onClick={() => cyclePet(1)}
                aria-label="Next Pet"
                className="flex h-6 w-6 items-center justify-center rounded bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>

            <div
              data-testid="lobby-quick-vehicle"
              className={`${OBSIDIAN_PANEL} flex items-center gap-0.5 px-1.5 py-1`}
            >
              {currentVehicle.kind === 'bike' ? (
                <Bike className="h-3.5 w-3.5 shrink-0 text-cyan-300 mx-0.5" />
              ) : (
                <Car className="h-3.5 w-3.5 shrink-0 text-cyan-300 mx-0.5" />
              )}
              <button
                type="button"
                data-testid="lobby-quick-vehicle-cycle"
                onClick={() => cycleVehicle(1)}
                className="max-w-[100px] truncate px-1 font-mono text-[8.5px] font-bold text-white uppercase hover:text-cyan-200 cursor-pointer"
                title="Tap to swap vehicle"
              >
                {currentVehicle.name}
              </button>
              <button
                type="button"
                onClick={() => cycleVehicle(1)}
                aria-label="Next Vehicle"
                className="flex h-6 w-6 items-center justify-center rounded bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-1.5">
            <div data-testid="lobby-mode-selector" className={`${OBSIDIAN_PANEL} flex items-center gap-0.5 p-1`}>
              {(
                [
                  { id: 'solo', label: 'SOLO' },
                  { id: 'coop', label: 'CO-OP' },
                  { id: '1v1', label: '1v1' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`mode-btn-${m.id}`}
                  onClick={() => onModeChange(m.id)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[9px] font-bold tracking-[0.12em] uppercase transition cursor-pointer ${
                    mode === m.id ? 'bg-[#f5b027]/28 text-[#fef3c7] border border-[#fde68a]/65' : 'border border-transparent text-slate-300/85 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="enter-arena-btn"
              onClick={onEnterArena}
              className="group flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#fde68a]/90 bg-[linear-gradient(135deg,#f8d16a_0%,#e29922_52%,#b56b12_100%)] px-8 sm:px-10 py-2.5 sm:py-3 text-[#090c10] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_12px_34px_rgba(245,176,39,0.42)] transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-current" />
              <span className="font-display text-xl sm:text-2xl font-black tracking-[0.14em] uppercase">
                {lang.enterArena}
              </span>
            </button>
          </div>
        </footer>
      )}

      {/* FULL-SCREEN SELECTION BOTTOM BAR + SLIM HORIZONTAL TAB LINE */}
      {isSelectionScreen && (
        <div
          data-testid={`bottom-selector-${normalizedTab}`}
          className="pointer-events-auto relative mx-auto flex w-full max-w-6xl flex-col gap-1.5"
        >
          <AnimatePresence>
            {showCustomizeStrip && (normalizedTab === 'armory' || normalizedTab === 'vault' || normalizedTab === 'garage') && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.16 }}
                data-testid="customize-popover-strip"
                className={`${OBSIDIAN_PANEL} max-h-40 sm:max-h-48 overflow-y-auto p-2.5 sm:p-3`}
              >
                {normalizedTab === 'armory' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="holo-mode-weapon"
                          onClick={() => onArmoryInspectModeChange('weapon')}
                          className={`rounded-md border px-2.5 py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                            armoryInspectMode === 'weapon'
                              ? 'border-cyan-300 bg-cyan-400/20 text-white'
                              : 'border-white/12 bg-black/35 text-slate-300'
                          }`}
                        >
                          WEAPON
                        </button>
                        <button
                          type="button"
                          data-testid="holo-mode-implant"
                          onClick={() => onArmoryInspectModeChange('implant')}
                          className={`rounded-md border px-2.5 py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                            armoryInspectMode === 'implant'
                              ? 'border-cyan-300 bg-cyan-400/20 text-white'
                              : 'border-white/12 bg-black/35 text-slate-300'
                          }`}
                        >
                          CYBER IMPLANT
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCustomizeStrip(false)}
                        className="rounded-md bg-white/10 p-1 text-slate-200 hover:bg-white/20 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {armoryInspectMode === 'implant' ? (
                      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                        {IMPLANT_LIST.map((imp) => (
                          <button
                            key={imp.id}
                            type="button"
                            onClick={() => onImplantChange(imp.id)}
                            className={`shrink-0 rounded-md border px-2.5 py-1.5 text-left font-mono text-[9px] uppercase cursor-pointer ${
                              imp.id === implantId
                                ? 'border-cyan-300 bg-cyan-500/20 text-white font-bold'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            <div>{imp.name}</div>
                            <div className="text-[8px] text-cyan-200/80">{imp.bonusLabel}</div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <div className="font-mono text-[8px] tracking-[0.16em] text-[#fde68a] uppercase">FINISH</div>
                          <div className="flex flex-wrap gap-1">
                            {WEAPON_SKIN_LIST.map((ws) => (
                              <button
                                key={ws.id}
                                type="button"
                                onClick={() => onWeaponSkinChange(ws.id)}
                                className={`rounded border px-2 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  ws.id === weaponSkinId
                                    ? 'border-[#fde68a] bg-[#f5b027]/25 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {ws.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="font-mono text-[8px] tracking-[0.16em] text-cyan-200 uppercase">ATTACHMENTS</div>
                          <div className="flex flex-wrap gap-1">
                            {(['standard', 'suppressor', 'compensator'] as const).map((mz) => (
                              <button
                                key={mz}
                                type="button"
                                onClick={() => onWeaponAttachmentsChange({ ...weaponAttachments, muzzle: mz })}
                                className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  weaponAttachments.muzzle === mz
                                    ? 'border-cyan-300 bg-cyan-400/22 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {mz}
                              </button>
                            ))}
                            {([
                              { id: 'iron', label: 'Iron' },
                              { id: 'holo', label: 'Holo' },
                              { id: 'sniper_8x', label: '8x' },
                            ] as const).map((op) => (
                              <button
                                key={op.id}
                                type="button"
                                onClick={() => onWeaponAttachmentsChange({ ...weaponAttachments, optic: op.id })}
                                className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  weaponAttachments.optic === op.id
                                    ? 'border-cyan-300 bg-cyan-400/22 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {op.label}
                              </button>
                            ))}
                            {(['standard', 'angled', 'laser'] as const).map((gr) => (
                              <button
                                key={gr}
                                type="button"
                                onClick={() => onWeaponAttachmentsChange({ ...weaponAttachments, grip: gr })}
                                className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  weaponAttachments.grip === gr
                                    ? 'border-cyan-300 bg-cyan-400/22 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {gr}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="font-mono text-[8px] tracking-[0.16em] text-amber-200 uppercase">
                            GRENADE [G] · BOOSTER [X]
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {GRENADE_LIST.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => onTacticalGearChange({ ...tacticalGear, grenadeId: g.id })}
                                className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  tacticalGear.grenadeId === g.id
                                    ? 'border-orange-300 bg-orange-500/25 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {g.name.split(' ')[0]}
                              </button>
                            ))}
                            {BOOSTER_LIST.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => onTacticalGearChange({ ...tacticalGear, boosterId: b.id })}
                                className={`rounded border px-1.5 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                                  tacticalGear.boosterId === b.id
                                    ? 'border-emerald-300 bg-emerald-500/25 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {b.name.split(' ')[0]}
                              </button>
                            ))}
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void fetchTacticalIntel(intelQuery || `${currentWeapon.name} real world ballistics`);
                            }}
                            className="flex gap-1"
                          >
                            <input
                              type="text"
                              value={intelQuery}
                              onChange={(e) => setIntelQuery(e.target.value)}
                              placeholder={`Intel on ${currentWeapon.caliber}...`}
                              className="min-w-0 flex-1 rounded border border-white/15 bg-black/50 px-2 py-1 font-mono text-[9px] text-white placeholder:text-slate-400 focus:border-[#fde68a] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={intelLoading}
                              className="inline-flex items-center gap-1 rounded border border-[#fde68a]/60 bg-[#f5b027]/20 px-2 py-1 font-mono text-[8px] font-bold text-[#fef3c7] cursor-pointer"
                            >
                              <Search className="h-3 w-3" />
                              {intelLoading ? '...' : 'INTEL'}
                            </button>
                          </form>
                          {intelError && <div className="font-mono text-[8px] text-rose-300">{intelError}</div>}
                          {intelResult && (
                            <div className="rounded border border-white/10 bg-black/45 p-1.5 text-[9px] text-slate-200">
                              <p className="line-clamp-2">{intelResult.summary}</p>
                              {intelResult.sources.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {intelResult.sources.slice(0, 2).map((src, idx) => (
                                    <a
                                      key={`${src.uri}-${idx}`}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[8px] text-cyan-300 underline"
                                    >
                                      {src.title.slice(0, 20)}
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {normalizedTab === 'vault' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <div className="font-mono text-[8px] tracking-[0.16em] text-[#fde68a] uppercase">ARMOR SKIN</div>
                      <div className="flex flex-wrap gap-1">
                        {OPERATOR_SKIN_LIST.map((sk) => (
                          <button
                            key={sk.id}
                            type="button"
                            onClick={() => onOperatorSkinChange(sk.id)}
                            className={`rounded border px-2 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                              sk.id === operatorSkinId
                                ? 'border-[#fde68a] bg-[#f5b027]/25 text-white font-bold'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            {sk.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="font-mono text-[8px] tracking-[0.16em] text-cyan-200 uppercase">VISOR TINT</div>
                      <div className="flex flex-wrap gap-1">
                        {VISOR_TINT_LIST.map((vt) => (
                          <button
                            key={vt.id}
                            type="button"
                            onClick={() => {
                              onVisorTintChange(vt.id);
                              onTacticalGearChange({ ...tacticalGear, visorTintId: vt.id });
                            }}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                              visorTintId === vt.id
                                ? 'border-cyan-300 bg-cyan-400/22 text-white font-bold'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: vt.tintHex }} />
                            {vt.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[8px] tracking-[0.16em] text-emerald-200 uppercase">IMPLANT</span>
                        <button
                          type="button"
                          onClick={() => setShowCustomizeStrip(false)}
                          className="rounded bg-white/10 p-0.5 text-slate-200 hover:bg-white/20 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {IMPLANT_LIST.map((imp) => (
                          <button
                            key={imp.id}
                            type="button"
                            onClick={() => onImplantChange(imp.id)}
                            className={`rounded border px-2 py-1 font-mono text-[8px] uppercase cursor-pointer ${
                              imp.id === implantId
                                ? 'border-emerald-300 bg-emerald-500/22 text-white font-bold'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            {imp.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {normalizedTab === 'garage' && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[8px] tracking-[0.18em] text-[#fde68a] uppercase mr-1">
                        CHASSIS FINISH:
                      </span>
                      {VEHICLE_SKIN_LIST.map((vs) => (
                        <button
                          key={vs.id}
                          type="button"
                          onClick={() => onVehicleSkinChange(vs.id)}
                          className={`rounded border px-2.5 py-1 font-mono text-[9px] uppercase cursor-pointer ${
                            vs.id === vehicleSkinId
                              ? 'border-[#fde68a] bg-[#f5b027]/25 text-white font-bold'
                              : 'border-white/12 bg-black/35 text-slate-300'
                          }`}
                        >
                          {vs.name}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCustomizeStrip(false)}
                      className="rounded bg-white/10 p-1 text-slate-200 hover:bg-white/20 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <div className={`${OBSIDIAN_PANEL} flex items-center gap-1 p-1`}>
              {(normalizedTab === 'armory' || normalizedTab === 'vault' || normalizedTab === 'garage') && (
                <button
                  type="button"
                  data-testid="toggle-customize-strip-btn"
                  onClick={() => setShowCustomizeStrip((v) => !v)}
                  className={`flex h-8 items-center gap-1 rounded-md border px-2 font-mono text-[8px] font-bold uppercase transition cursor-pointer ${
                    showCustomizeStrip
                      ? 'border-cyan-300 bg-cyan-400/25 text-white'
                      : 'border-white/18 bg-black/45 text-slate-200 hover:border-white/40'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>{normalizedTab === 'armory' ? 'GEAR' : 'SKINS'}</span>
                </button>
              )}

              {onZoomShowcase && (
                <>
                  <button
                    type="button"
                    data-testid="showcase-zoom-in-btn"
                    onClick={() => onZoomShowcase(-0.14)}
                    title="Zoom In"
                    aria-label="Zoom In"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/18 bg-black/45 text-slate-200 hover:border-cyan-300 hover:text-white cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    data-testid="showcase-zoom-out-btn"
                    onClick={() => onZoomShowcase(0.14)}
                    title="Zoom Out"
                    aria-label="Zoom Out"
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-white/18 bg-black/45 text-slate-200 hover:border-cyan-300 hover:text-white cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onToggleShowcaseAutoRotate}
                data-testid="showcase-autorotate-btn"
                title="Auto Spin"
                className={`flex h-8 w-8 items-center justify-center rounded-md border transition cursor-pointer ${
                  showcaseAutoRotate
                    ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100'
                    : 'border-white/18 bg-black/45 text-slate-200 hover:border-white/40'
                }`}
              >
                <RotateCw className={`h-3.5 w-3.5 ${showcaseAutoRotate ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onResetShowcaseView}
                title="Reset View"
                className="hidden sm:flex h-8 items-center rounded-md border border-white/18 bg-black/45 px-2 font-mono text-[8px] font-bold text-slate-200 uppercase hover:border-white/40 cursor-pointer"
              >
                RESET
              </button>

              <button
                type="button"
                data-testid="bottom-bar-play-btn"
                onClick={onEnterArena}
                className="flex h-8 items-center gap-1 rounded-md border border-[#fde68a]/85 bg-[linear-gradient(135deg,#f8d16a_0%,#e29922_100%)] px-3.5 font-display text-sm font-black tracking-wider text-[#090c10] uppercase cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{lang.enterArena}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UNIFIED PROFILE, SETTINGS & GLOBAL RANKS MODAL */}
      <AnimatePresence>
        {showProfilePanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Operative Profile and Settings"
            data-testid="profile-settings-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className={`${OBSIDIAN_PANEL} max-h-[88vh] w-full max-w-2xl overflow-y-auto p-4 sm:p-5 space-y-4`}
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/30 font-display text-sm font-black text-white"
                    style={{
                      background: `linear-gradient(135deg, ${currentOp.visual.accentGlowHex}66, rgba(10,14,22,0.92))`,
                    }}
                  >
                    {currentOp.firstName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-mono text-[9px] tracking-[0.2em] uppercase" style={{ color: rankInfo.tier.color }}>
                      LV.{rankInfo.level} · {rankInfo.tier.name}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-black tracking-wider text-white uppercase leading-none">
                      {playerName}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfilePanel(false)}
                  aria-label="Close Profile Panel"
                  className="rounded-lg border border-white/15 bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-white/14 bg-black/40 p-1">
                <button
                  type="button"
                  data-testid="profile-tab-profile"
                  onClick={() => setProfilePanelTab('profile')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    profilePanelTab === 'profile'
                      ? 'bg-[#f5b027]/25 text-[#fef3c7] border border-[#fde68a]/60'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  PROFILE
                </button>
                <button
                  type="button"
                  data-testid="profile-tab-settings"
                  onClick={() => setProfilePanelTab('settings')}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    profilePanelTab === 'settings'
                      ? 'bg-[#f5b027]/25 text-[#fef3c7] border border-[#fde68a]/60'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                  SETTINGS
                </button>
                <button
                  type="button"
                  data-testid="profile-tab-ranks"
                  onClick={() => {
                    setProfilePanelTab('ranks');
                    onRefreshLeaderboard();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    profilePanelTab === 'ranks'
                      ? 'bg-[#f5b027]/25 text-[#fef3c7] border border-[#fde68a]/60'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  RANKS
                </button>
              </div>

              {profilePanelTab === 'profile' && (
                <ProfilePanel
                  playerName={playerName}
                  onPlayerNameChange={onPlayerNameChange}
                  profile={profile}
                  onProfileChange={onProfileChange}
                  operatorId={operatorId}
                  weaponId={weaponId}
                  vehicleId={vehicleId}
                  petId={petId}
                  totalKills={cloudProfile?.totalKills ?? 0}
                  totalHeadshots={cloudProfile?.totalHeadshots ?? 0}
                  totalWins={cloudProfile?.totalWins ?? 0}
                  matchesPlayed={cloudProfile?.matchesPlayed ?? 0}
                  rankLevel={rankInfo.level}
                  rankTierName={rankInfo.tier.name}
                  rankColor={rankInfo.tier.color}
                  rankProgressPct={rankInfo.progressPct}
                  signedInEmail={signedInUser?.email ?? null}
                  onSignInGoogle={onSignInGoogle}
                />
              )}

              {profilePanelTab === 'settings' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 rounded-lg border border-white/12 bg-black/40 p-1">
                    {(
                      [
                        { id: 'gameplay', label: 'GAMEPLAY' },
                        { id: 'graphics', label: 'GRAPHICS' },
                        { id: 'audio', label: 'AUDIO' },
                        { id: 'controls', label: 'CONTROLS' },
                        { id: 'account', label: 'ACCOUNT' },
                        { id: 'app', label: 'SHARE' },
                      ] as Array<{ id: SettingsCategory; label: string }>
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        data-testid={`settings-cat-${cat.id}`}
                        onClick={() => setSettingsCategory(cat.id)}
                        className={`rounded-md py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                          settingsCategory === cat.id
                            ? 'bg-white/20 text-[#fef3c7] border border-[#fde68a]/60'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {settingsCategory === 'gameplay' && (
                    <div className="space-y-2.5 font-mono text-[11px] text-slate-200">
                      <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                        <span>SOLO BOT DIFFICULTY</span>
                        <div className="flex gap-1">
                          {(['recruit', 'veteran', 'nightmare'] as BotDifficulty[]).map((diff) => (
                            <button
                              key={diff}
                              type="button"
                              onClick={() => onSettingsChange({ ...settings, botDifficulty: diff })}
                              className={`rounded px-2 py-1 text-[9px] uppercase cursor-pointer ${
                                settings.botDifficulty === diff
                                  ? 'bg-[#f5b027] text-black font-bold'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {diff}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                          <span>AIM ASSIST</span>
                          <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, aimAssist: !settings.aimAssist })}
                            className={`rounded px-2.5 py-1 font-bold uppercase cursor-pointer ${
                              settings.aimAssist ? 'bg-emerald-400 text-black' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {settings.aimAssist ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                          <span>GYRO AIM</span>
                          <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, gyroAim: !settings.gyroAim })}
                            className={`rounded px-2.5 py-1 font-bold uppercase cursor-pointer ${
                              settings.gyroAim ? 'bg-cyan-400 text-black' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {settings.gyroAim ? 'ON' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-cyan-300/25 bg-cyan-500/8 p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-white uppercase">
                            <Bot className="h-3.5 w-3.5 text-cyan-300" />
                            SOLO AI SQUAD PARTNER
                          </span>
                          <button
                            type="button"
                            data-testid="toggle-bot-teammate-btn"
                            onClick={onToggleBotTeammate}
                            className={`rounded px-2.5 py-1 text-[9px] font-bold uppercase cursor-pointer ${
                              botTeammateEnabled
                                ? 'bg-emerald-400 text-black'
                                : 'border border-white/20 bg-black/40 text-slate-200'
                            }`}
                          >
                            {botTeammateEnabled ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        {botTeammateEnabled && (
                          <div className="grid grid-cols-5 gap-1">
                            {OPERATOR_LIST.map((op) => (
                              <button
                                key={op.id}
                                type="button"
                                onClick={() => onTeammateOperatorChange(op.id)}
                                className={`rounded border px-1.5 py-1 text-[8px] uppercase cursor-pointer ${
                                  op.id === teammateOperatorId
                                    ? 'border-cyan-300 bg-cyan-400/20 text-white font-bold'
                                    : 'border-white/12 bg-black/35 text-slate-300'
                                }`}
                              >
                                {op.firstName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                        <span>CAMERA PERSPECTIVE [V]</span>
                        <div className="flex gap-1">
                          {(['tpp', 'fpp'] as const).map((cam) => (
                            <button
                              key={cam}
                              type="button"
                              onClick={() => onSettingsChange({ ...settings, cameraMode: cam })}
                              className={`rounded px-2.5 py-1 text-[10px] uppercase cursor-pointer ${
                                settings.cameraMode === cam
                                  ? 'bg-cyan-400 text-black font-bold'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {cam === 'tpp' ? '3RD PERSON' : '1ST PERSON'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/12 bg-black/35 p-2.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-cyan-200 uppercase">
                          <Languages className="h-3.5 w-3.5" />
                          LANGUAGE
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              { id: 'en', label: 'EN' },
                              { id: 'hi', label: 'हिन्दी' },
                              { id: 'ja', label: '日本語' },
                              { id: 'es', label: 'ES' },
                            ] as Array<{ id: AppLanguage; label: string }>
                          ).map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => onSettingsChange({ ...settings, language: l.id })}
                              className={`rounded border py-1 text-[10px] font-bold cursor-pointer ${
                                settings.language === l.id
                                  ? 'border-cyan-300 bg-cyan-400/20 text-white'
                                  : 'border-white/12 bg-black/35 text-slate-300'
                              }`}
                            >
                              {l.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {settingsCategory === 'graphics' && (
                    <div className="space-y-2.5 font-mono text-[11px] text-slate-200">
                      <div className="rounded-lg border border-white/14 bg-black/35 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#fde68a] uppercase">
                          <span className="inline-flex items-center gap-1.5">
                            {isNightMode ? <Moon className="h-3.5 w-3.5 text-sky-300" /> : <Sun className="h-3.5 w-3.5 text-amber-300" />}
                            LIGHTING TIME OF DAY
                          </span>
                          <span className="text-slate-300">ALL 5 MAPS</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, timeOfDay: 'day' })}
                            className={`flex items-center justify-center gap-1.5 rounded border py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                              settings.timeOfDay === 'day'
                                ? 'border-[#fde68a] bg-[#f5b027]/25 text-white'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            <Sun className="h-3.5 w-3.5 text-amber-300" />
                            DAY MODE
                          </button>
                          <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, timeOfDay: 'night' })}
                            className={`flex items-center justify-center gap-1.5 rounded border py-1.5 text-[10px] font-bold uppercase cursor-pointer ${
                              settings.timeOfDay === 'night'
                                ? 'border-sky-300 bg-sky-500/25 text-white'
                                : 'border-white/12 bg-black/35 text-slate-300'
                            }`}
                          >
                            <Moon className="h-3.5 w-3.5 text-sky-300" />
                            NIGHT MODE
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/14 bg-black/35 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#fde68a] uppercase">
                          <span className="inline-flex items-center gap-1.5">
                            <Monitor className="h-3.5 w-3.5" />
                            GRAPHICS QUALITY TIER
                          </span>
                          <span className="text-slate-300">PBR + ACES</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {(['auto', 'low', 'medium', 'high', 'ultra'] as GraphicsQualityTier[]).map((tier) => (
                            <button
                              key={tier}
                              type="button"
                              data-testid={`gfx-tier-${tier}`}
                              onClick={() => onSettingsChange({ ...settings, graphicsQuality: tier })}
                              className={`rounded border py-1.5 text-[10px] uppercase cursor-pointer ${
                                settings.graphicsQuality === tier
                                  ? 'border-[#fde68a] bg-[#f5b027]/25 text-white font-bold'
                                  : 'border-white/12 bg-black/35 text-slate-300'
                              }`}
                            >
                              {tier}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-1 text-[10px]">
                          <span>PERFORMANCE HUD (FPS)</span>
                          <button
                            type="button"
                            onClick={() => onSettingsChange({ ...settings, showFpsCounter: !settings.showFpsCounter })}
                            className={`rounded px-2.5 py-1 font-bold uppercase cursor-pointer ${
                              settings.showFpsCounter ? 'bg-emerald-400 text-black' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {settings.showFpsCounter ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between pt-1 text-[10px]">
                          <span>DEBUG OVERLAY</span>
                          <button
                            type="button"
                            data-testid="toggle-debug-overlay"
                            onClick={() => onSettingsChange({ ...settings, showDebugOverlay: !settings.showDebugOverlay })}
                            className={`rounded px-2.5 py-1 font-bold uppercase cursor-pointer ${
                              settings.showDebugOverlay ? 'bg-cyan-400 text-black' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {settings.showDebugOverlay ? 'ON' : 'OFF'}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="block rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                          <div className="mb-1 flex justify-between text-[9px]">
                            <span>FOV</span>
                            <span className="text-[#fde68a]">{settings.fovBase}°</span>
                          </div>
                          <input
                            type="range"
                            min={52}
                            max={78}
                            step={1}
                            value={settings.fovBase}
                            onChange={(e) => onSettingsChange({ ...settings, fovBase: Number(e.target.value) })}
                            className="w-full accent-[#f5b027]"
                          />
                        </label>

                        <label className="block rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                          <div className="mb-1 flex justify-between text-[9px]">
                            <span>IMPACT VFX</span>
                            <span className="text-[#fde68a]">
                              {settings.bloodIntensity <= 0.02 ? 'OFF' : `${Math.round(settings.bloodIntensity * 100)}%`}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={2.0}
                            step={0.05}
                            value={settings.bloodIntensity}
                            onChange={(e) => onSettingsChange({ ...settings, bloodIntensity: Number(e.target.value) })}
                            className="w-full accent-[#f5b027]"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {settingsCategory === 'audio' && (
                    <div className="rounded-lg border border-white/12 bg-black/38 p-3 space-y-2.5 font-mono text-[10px] text-slate-200">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={onToggleMute}
                          aria-label="Toggle Mute"
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md cursor-pointer ${
                            muted ? 'bg-rose-500/30 text-rose-200' : 'bg-cyan-400/20 text-cyan-200'
                          }`}
                        >
                          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                        </button>
                        <div className="flex-1">
                          <div className="mb-0.5 flex justify-between text-[9px]">
                            <span>MASTER</span>
                            <span className="text-[#fde68a]">
                              {muted ? 'MUTED' : `${Math.round(settings.masterVolume * 100)}%`}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={settings.masterVolume}
                            onChange={(e) => onSettingsChange({ ...settings, masterVolume: Number(e.target.value) })}
                            className="w-full accent-[#f5b027]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2">
                        {(
                          [
                            { key: 'musicVolume', label: 'MUSIC' },
                            { key: 'sfxVolume', label: 'SFX' },
                            { key: 'voiceVolume', label: 'VOICE' },
                          ] as const
                        ).map((ch) => (
                          <label key={ch.key} className="block">
                            <div className="mb-0.5 flex justify-between text-[8px]">
                              <span>{ch.label}</span>
                              <span className="text-[#fde68a]">{Math.round((settings[ch.key] ?? 0.8) * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={settings[ch.key] ?? 0.8}
                              onChange={(e) => onSettingsChange({ ...settings, [ch.key]: Number(e.target.value) })}
                              className="w-full accent-[#f5b027]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {settingsCategory === 'controls' && (
                    <div className="space-y-2.5 font-mono text-[11px] text-slate-200">
                      <label className="block rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                        <div className="mb-1 flex justify-between">
                          <span className="inline-flex items-center gap-1">
                            <Sliders className="h-3.5 w-3.5 text-amber-300" />
                            AIM SENSITIVITY
                          </span>
                          <span className="text-[#fde68a]">{settings.sensitivity.toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.35}
                          max={2.2}
                          step={0.05}
                          value={settings.sensitivity}
                          onChange={(e) => onSettingsChange({ ...settings, sensitivity: Number(e.target.value) })}
                          className="w-full accent-[#f5b027]"
                        />
                      </label>

                      <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                        <span>HIGH-CONTRAST OPTICAL SCOPE</span>
                        <button
                          type="button"
                          onClick={() =>
                            onSettingsChange({ ...settings, highContrastScope: !settings.highContrastScope })
                          }
                          className={`rounded px-3 py-1 font-bold uppercase cursor-pointer ${
                            settings.highContrastScope ? 'bg-cyan-400 text-black' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {settings.highContrastScope ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                        <span>ANDROID TOUCH CONTROLS</span>
                        <div className="flex gap-1">
                          {(['auto', 'always', 'off'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => onSettingsChange({ ...settings, mobileTouchControls: opt })}
                              className={`rounded px-2.5 py-1 text-[10px] uppercase cursor-pointer ${
                                settings.mobileTouchControls === opt
                                  ? 'bg-[#f5b027] text-black font-bold'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {onResetHudLayout && (
                        <div className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2">
                          <span>TOUCH HUD LAYOUT</span>
                          <button
                            type="button"
                            data-testid="settings-reset-hud"
                            onClick={onResetHudLayout}
                            className="rounded border border-amber-300/40 bg-amber-500/18 px-3 py-1 text-[10px] font-bold uppercase text-amber-100 hover:bg-amber-500/30 cursor-pointer"
                          >
                            RESET HUD
                          </button>
                        </div>
                      )}

                      <div className="rounded-lg border border-white/14 bg-black/40 p-2.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#fde68a] uppercase">
                          <Keyboard className="h-3.5 w-3.5" />
                          WINDOWS PC &amp; VEHICLE KEYS
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] text-slate-200/85">
                          <div><span className="text-white font-bold">WASD</span> — Move / Drive</div>
                          <div><span className="text-white font-bold">MOUSE</span> — Aim &amp; Look</div>
                          <div><span className="text-white font-bold">LMB / RMB</span> — Fire / Scope</div>
                          <div><span className="text-white font-bold">R / 1–5</span> — Reload / Guns</div>
                          <div><span className="text-white font-bold">SPACE / C</span> — Jump / Crouch</div>
                          <div><span className="text-white font-bold">SHIFT</span> — Sprint / Nitro</div>
                          <div><span className="text-white font-bold">E / F</span> — Door-Car / Loot</div>
                          <div><span className="text-white font-bold">G / X / V</span> — Grenade / Boost / Cam</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {settingsCategory === 'account' && (
                    <div className="rounded-lg border border-white/14 bg-black/35 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-[10px] tracking-[0.16em] text-cyan-200 uppercase">
                            GOOGLE LOGIN &amp; CLOUD SAVE
                          </div>
                          <div className="text-xs text-slate-200 mt-0.5">
                            {signedInUser
                              ? `Signed in as ${signedInUser.displayName} (${signedInUser.email})`
                              : 'Guest Mode active. Sign in with Google to save progress, friends & rank across Android and PC.'}
                          </div>
                        </div>
                        {signedInUser ? (
                          <button
                            type="button"
                            onClick={onSignOutGoogle}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-2 font-mono text-[10px] font-bold text-rose-100 uppercase hover:bg-rose-500/35 cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            SIGN OUT
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onSignInGoogle}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#fde68a]/65 bg-[#f5b027]/25 px-3 py-2 font-mono text-[10px] font-bold text-[#fef3c7] uppercase hover:bg-[#f5b027]/40 cursor-pointer"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            SIGN IN GOOGLE
                          </button>
                        )}
                      </div>
                      {authError && (
                        <div className="rounded border border-rose-400/40 bg-rose-950/50 px-2.5 py-1.5 font-mono text-[10px] text-rose-200">
                          {authError}
                        </div>
                      )}
                    </div>
                  )}

                  {settingsCategory === 'app' && (
                    <div className="space-y-2.5">
                      <div
                        data-testid="settings-share-section"
                        className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3 space-y-2 font-mono"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-emerald-200 uppercase">
                          <Share2 className="h-3.5 w-3.5" />
                          SHARE IRON REGIME
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 rounded border border-emerald-400/60 bg-emerald-500/25 py-2 text-[9px] font-bold text-emerald-100 uppercase hover:bg-emerald-500/40"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WHATSAPP
                          </a>
                          <button
                            type="button"
                            onClick={handleCopyInvite}
                            className="inline-flex items-center justify-center gap-1 rounded border border-white/20 bg-black/45 py-2 text-[9px] font-bold text-white uppercase hover:border-[#fde68a]/60 cursor-pointer"
                          >
                            {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedInvite ? 'COPIED' : 'COPY'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleNativeShare()}
                            className="inline-flex items-center justify-center gap-1 rounded border border-sky-300/50 bg-sky-500/20 py-2 text-[9px] font-bold text-sky-100 uppercase hover:bg-sky-500/35 cursor-pointer"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            SHARE
                          </button>
                        </div>
                        {shareFeedback && <div className="text-[9px] text-emerald-300">{shareFeedback}</div>}
                      </div>

                      <div
                        data-testid="settings-download-section"
                        className="rounded-lg border border-cyan-300/30 bg-cyan-500/10 p-3 space-y-2 font-mono"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-cyan-200 uppercase">
                          <Download className="h-3.5 w-3.5" />
                          INSTALL ON ANDROID &amp; WINDOWS PC
                        </div>
                        <PWAInstallButton />
                        <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                          <a
                            href="/download"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 rounded border border-white/20 bg-black/40 px-2.5 py-2 font-bold text-slate-100 uppercase hover:border-cyan-300/60"
                          >
                            <Smartphone className="h-3.5 w-3.5 text-emerald-300" />
                            ANDROID APP
                          </a>
                          <a
                            href="/download"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 rounded border border-white/20 bg-black/40 px-2.5 py-2 font-bold text-slate-100 uppercase hover:border-cyan-300/60"
                          >
                            <Laptop className="h-3.5 w-3.5 text-sky-300" />
                            WINDOWS PC
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {profilePanelTab === 'ranks' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-300 uppercase">
                    <span>GLOBAL LEADERBOARD</span>
                    <button
                      type="button"
                      onClick={onRefreshLeaderboard}
                      className="text-cyan-300 hover:underline cursor-pointer"
                    >
                      REFRESH
                    </button>
                  </div>

                  {leaderboard.length === 0 ? (
                    <p className="rounded-lg border border-white/10 bg-black/35 p-3 font-mono text-xs text-slate-300/80">
                      Sign in with Google under Settings → Account and finish a match to join the global leaderboard.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {leaderboard.map((row, idx) => (
                        <div
                          key={`${row.callsign}-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-white/12 bg-black/35 px-3 py-2 font-mono text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 font-bold text-[#fde68a]">#{idx + 1}</span>
                            <div>
                              <div className="font-bold text-white uppercase">{row.callsign}</div>
                              <div className="text-[10px] text-slate-400 uppercase">{row.selectedOperator}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-emerald-300">{row.totalKills} KILLS</div>
                            <div className="text-[10px] text-slate-400">{row.totalWins} WINS</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* COMPACT ZERO-BLUR STORE / CART MODAL */}
      <AnimatePresence>
        {showCartStore && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Tactical Supply Store"
            data-testid="store-cart-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className={`${OBSIDIAN_PANEL} max-h-[84vh] w-full max-w-xl flex flex-col overflow-hidden p-4 space-y-3`}
            >
              <div className="flex items-center justify-between border-b border-white/14 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fde68a]/50 bg-[#f5b027]/18 text-[#fde68a]">
                    <ShoppingCart className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="font-mono text-[8px] tracking-[0.2em] text-[#fde68a] uppercase">
                      ARMORY SUPPLY
                    </div>
                    <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase leading-none">
                      TACTICAL STORE
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg border border-[#fde68a]/40 bg-black/45 px-2.5 py-1 font-mono text-[10px] font-bold text-[#fef3c7]">
                    <Coins className="h-3.5 w-3.5 text-[#fde68a]" />
                    <span>{profile.credits.toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    data-testid="close-cart-store-btn"
                    onClick={() => setShowCartStore(false)}
                    aria-label="Close Store"
                    className="rounded-lg border border-white/18 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1 rounded-lg border border-white/12 bg-black/45 p-1">
                {(
                  [
                    { id: 'skins', label: 'SKINS' },
                    { id: 'weapons', label: 'GUNS' },
                    { id: 'pets', label: 'PETS' },
                    { id: 'vehicles', label: 'RIDES' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStoreCategory(cat.id)}
                    className={`rounded-md py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                      storeCategory === cat.id ? 'bg-[#f5b027] text-black' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {storeNotice && (
                <div className="rounded-lg border border-emerald-300/50 bg-emerald-500/18 px-3 py-1.5 font-mono text-[10px] font-bold text-emerald-100 uppercase">
                  {storeNotice}
                </div>
              )}

              <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-2 pr-0.5">
                {storeCategory === 'skins' &&
                  OPERATOR_SKIN_LIST.map((sk) => {
                    const equipped = sk.id === operatorSkinId;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => handleStorePurchaseOrEquip(sk.name, equipped ? 0 : 0, () => onOperatorSkinChange(sk.id))}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="h-3 w-3 rounded-full border border-white/40" style={{ backgroundColor: sk.accentHex || '#f5b027' }} />
                          <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                            {equipped ? 'EQUIPPED' : 'EQUIP'}
                          </span>
                        </div>
                        <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">{sk.name}</div>
                      </button>
                    );
                  })}

                {storeCategory === 'weapons' &&
                  WEAPON_SKIN_LIST.map((ws) => {
                    const equipped = ws.id === weaponSkinId;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => handleStorePurchaseOrEquip(ws.name, 0, () => onWeaponSkinChange(ws.id))}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
                          <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                            {equipped ? 'EQUIPPED' : 'EQUIP'}
                          </span>
                        </div>
                        <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">{ws.name}</div>
                      </button>
                    );
                  })}

                {storeCategory === 'pets' &&
                  PET_LIST.filter((pt) => pt.id !== 'none').map((pt) => {
                    const equipped = pt.id === petId;
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => handleStorePurchaseOrEquip(pt.name, 0, () => onPetChange(pt.id))}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <PawPrint className="h-3.5 w-3.5" style={{ color: pt.accentHex }} />
                          <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                            {equipped ? 'EQUIPPED' : 'EQUIP'}
                          </span>
                        </div>
                        <div>
                          <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">{pt.name}</div>
                          <div className="font-mono text-[7.5px] text-slate-300 uppercase">{pt.species}</div>
                        </div>
                      </button>
                    );
                  })}

                {storeCategory === 'vehicles' &&
                  VEHICLE_LIST.map((vh) => {
                    const equipped = vh.id === vehicleId;
                    return (
                      <button
                        key={vh.id}
                        type="button"
                        onClick={() => handleStorePurchaseOrEquip(vh.name, 0, () => onVehicleChange(vh.id))}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          {vh.kind === 'bike' ? <Bike className="h-3.5 w-3.5 text-cyan-300" /> : <Car className="h-3.5 w-3.5 text-amber-300" />}
                          <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                            {equipped ? 'EQUIPPED' : 'EQUIP'}
                          </span>
                        </div>
                        <div>
                          <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">{vh.name}</div>
                          <div className="font-mono text-[7.5px] text-slate-300 uppercase">{Math.round(vh.maxSpeed * 3.6)} KM/H</div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MainMenuHub;
