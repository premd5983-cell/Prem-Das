'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'motion/react';
import {
  Bot,
  Check,
  Copy,
  Download,
  Keyboard,
  Languages,
  Laptop,
  LogIn,
  LogOut,
  MessageCircle,
  Monitor,
  Moon,
  Settings,
  Share2,
  Sliders,
  Smartphone,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  BotDifficulty,
  GameSettings,
  GraphicsQualityTier,
  OPERATOR_LIST,
  OperatorId,
  PetId,
  PlayerProfileData,
  VehicleId,
  WeaponId,
} from '@/lib/world/types';
import { PWAInstallButton } from './PWAInstallButton';

const ProfilePanel = dynamic(
  () => import('./ProfilePanel').then((m) => m.ProfilePanel),
  { ssr: false },
);

export type SettingsCategory = 'gameplay' | 'graphics' | 'audio' | 'controls' | 'account' | 'app';

export interface ProfileSettingsModalProps {
  panelClassName: string;
  currentOperatorFirstName: string;
  currentOperatorAccentHex: string;
  rankInfo: {
    level: number;
    progressPct: number;
    tier: { name: string; color: string };
  };
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  profile: PlayerProfileData;
  onProfileChange: (next: PlayerProfileData) => void;
  operatorId: OperatorId;
  weaponId: WeaponId;
  vehicleId: VehicleId;
  petId: PetId;
  cloudProfile: {
    callsign: string;
    email: string;
    totalKills: number;
    totalHeadshots: number;
    totalWins: number;
    matchesPlayed: number;
  } | null;
  signedInUser: { uid: string; email: string; displayName: string } | null;
  authError: string | null;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  profilePanelTab: 'profile' | 'settings' | 'ranks';
  onProfilePanelTabChange: (tab: 'profile' | 'settings' | 'ranks') => void;
  settingsCategory: SettingsCategory;
  onSettingsCategoryChange: (cat: SettingsCategory) => void;
  settings: GameSettings;
  onSettingsChange: (next: GameSettings) => void;
  isNightMode: boolean;
  muted: boolean;
  onToggleMute: () => void;
  botTeammateEnabled: boolean;
  onToggleBotTeammate: () => void;
  teammateOperatorId: OperatorId;
  onTeammateOperatorChange: (id: OperatorId) => void;
  onResetHudLayout?: () => void;
  whatsappHref: string;
  copiedInvite: boolean;
  shareFeedback: string | null;
  onCopyInvite: () => void;
  onNativeShare: () => Promise<void>;
  leaderboard: Array<{
    callsign: string;
    selectedOperator: string;
    totalKills: number;
    totalHeadshots: number;
    totalWins: number;
    matchesPlayed: number;
  }>;
  onRefreshLeaderboard: () => void;
  onClose: () => void;
}

export function ProfileSettingsModal({
  panelClassName,
  currentOperatorFirstName,
  currentOperatorAccentHex,
  rankInfo,
  playerName,
  onPlayerNameChange,
  profile,
  onProfileChange,
  operatorId,
  weaponId,
  vehicleId,
  petId,
  cloudProfile,
  signedInUser,
  authError,
  onSignInGoogle,
  onSignOutGoogle,
  profilePanelTab,
  onProfilePanelTabChange,
  settingsCategory,
  onSettingsCategoryChange,
  settings,
  onSettingsChange,
  isNightMode,
  muted,
  onToggleMute,
  botTeammateEnabled,
  onToggleBotTeammate,
  teammateOperatorId,
  onTeammateOperatorChange,
  onResetHudLayout,
  whatsappHref,
  copiedInvite,
  shareFeedback,
  onCopyInvite,
  onNativeShare,
  leaderboard,
  onRefreshLeaderboard,
  onClose,
}: ProfileSettingsModalProps) {
  return (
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
        className={`${panelClassName} max-h-[88vh] w-full max-w-2xl overflow-y-auto p-4 sm:p-5 space-y-4`}
      >
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/30 font-display text-sm font-black text-white"
              style={{
                background: `linear-gradient(135deg, ${currentOperatorAccentHex}66, rgba(10,14,22,0.92))`,
              }}
            >
              {currentOperatorFirstName.slice(0, 2).toUpperCase()}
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
            onClick={onClose}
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
            onClick={() => onProfilePanelTabChange('profile')}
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
            onClick={() => onProfilePanelTabChange('settings')}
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
              onProfilePanelTabChange('ranks');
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
                  onClick={() => onSettingsCategoryChange(cat.id)}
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
                      onClick={onCopyInvite}
                      className="inline-flex items-center justify-center gap-1 rounded border border-white/20 bg-black/45 py-2 text-[9px] font-bold text-white uppercase hover:border-[#fde68a]/60 cursor-pointer"
                    >
                      {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedInvite ? 'COPIED' : 'COPY'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onNativeShare()}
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
  );
}
