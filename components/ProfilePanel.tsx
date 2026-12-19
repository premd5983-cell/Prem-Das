'use client';

import React from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Crosshair,
  Shield,
  Target,
  Trophy,
  User,
  Car,
  PawPrint,
} from 'lucide-react';
import {
  OPERATORS,
  OperatorId,
  PETS,
  PetId,
  PlayerProfileData,
  VEHICLES,
  VehicleId,
  WEAPON_LIST,
  WEAPONS,
  WeaponId,
} from '@/lib/world/types';

interface ProfilePanelProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  profile: PlayerProfileData;
  onProfileChange: (next: PlayerProfileData) => void;
  operatorId: OperatorId;
  weaponId: WeaponId;
  vehicleId: VehicleId;
  petId: PetId;
  totalKills: number;
  totalHeadshots: number;
  totalWins: number;
  matchesPlayed: number;
  rankLevel: number;
  rankTierName: string;
  rankColor: string;
  rankProgressPct: number;
  signedInEmail: string | null;
  onSignInGoogle: () => void;
}

const ACHIEVEMENT_CATALOG = [
  { id: 'first_deployment', name: 'First Drop', desc: 'Complete your first tactical deployment.' },
  { id: 'sharpshooter', name: 'Deadeye Marksman', desc: 'Land 10 career precision headshots.' },
  { id: 'apex_victor', name: 'Regime Champion', desc: 'Win 3 full arena matches.' },
  { id: 'loot_hunter', name: 'Supply Raider', desc: 'Collect 5 high-tier supply crates.' },
];

export function ProfilePanel({
  playerName,
  onPlayerNameChange,
  profile,
  onProfileChange,
  operatorId,
  weaponId,
  vehicleId,
  petId,
  totalKills,
  totalHeadshots,
  totalWins,
  matchesPlayed,
  rankLevel,
  rankTierName,
  rankColor,
  rankProgressPct,
  signedInEmail,
  onSignInGoogle,
}: ProfilePanelProps) {
  const op = OPERATORS[operatorId] || OPERATORS.kaelen;
  const weapon = WEAPONS[weaponId] || WEAPONS.m4a1;
  const vehicle = VEHICLES[vehicleId] || VEHICLES.raptor;
  const pet = PETS[petId] || PETS.none;
  const deaths = Math.max(1, matchesPlayed - totalWins);
  const kdRatio = (totalKills / deaths).toFixed(2);
  const accuracy =
    profile.shotsFired > 0
      ? `${Math.min(100, Math.round((profile.shotsHit / profile.shotsFired) * 100))}%`
      : '—';

  const unlockedSet = new Set(profile.unlockedAchievements);
  if (totalHeadshots >= 10) unlockedSet.add('sharpshooter');
  if (totalWins >= 3) unlockedSet.add('apex_victor');

  return (
    <div className="space-y-3" data-testid="profile-panel">
      {/* Header & Rank */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-[0.24em] text-[#fde68a] uppercase">
            OPERATIVE DOSSIER
          </div>
          <h2 className="font-display text-2xl font-extrabold tracking-[0.06em] text-white uppercase">
            {playerName || 'OPERATIVE'}
          </h2>
        </div>
        <div className="rounded-xl border border-[#fde68a]/35 bg-[#f5b027]/15 px-2.5 py-1 text-right">
          <div className="flex items-center justify-end gap-1 font-mono text-[10px] font-bold text-[#fde68a]">
            <Coins className="h-3 w-3" />
            <span>{profile.credits.toLocaleString()} CR</span>
          </div>
          <div className="font-mono text-[8px] text-slate-300 uppercase">LVL {rankLevel}</div>
        </div>
      </div>

      {/* Rank Bar & Tier Ladder */}
      <div className="rounded-xl border border-white/14 bg-black/35 p-2.5 space-y-2">
        <div className="flex items-center justify-between font-mono text-[10px]">
          <span className="font-bold uppercase" style={{ color: rankColor }}>
            LV.{rankLevel} · {rankTierName}
          </span>
          <span className="text-slate-300">{rankProgressPct}% TO LVL {rankLevel + 1}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${Math.max(8, rankProgressPct)}%`, backgroundColor: rankColor }}
          />
        </div>
        <div className="grid grid-cols-5 gap-1 pt-0.5 font-mono text-[7px] text-center uppercase">
          {[
            { label: 'BRONZE', min: 1, col: '#fb923c' },
            { label: 'SILVER', min: 3, col: '#cbd5e1' },
            { label: 'PLATINUM', min: 8, col: '#38bdf8' },
            { label: 'OBSIDIAN', min: 15, col: '#a855f7' },
            { label: 'MARSHAL', min: 25, col: '#f5b027' },
          ].map((t) => {
            const reached = rankLevel >= t.min;
            return (
              <div
                key={t.label}
                className={`rounded-md border px-1 py-1 ${
                  reached ? 'border-white/25 bg-white/10 font-bold' : 'border-white/8 bg-black/25 opacity-45'
                }`}
                style={{ color: reached ? t.col : '#94a3b8' }}
              >
                {t.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Editable Callsign & Tagline */}
      <div className="space-y-2 rounded-xl border border-white/14 bg-black/35 p-2.5">
        <div>
          <label className="font-mono text-[9px] tracking-[0.16em] text-slate-300/80 uppercase">
            CALLSIGN
          </label>
          <input
            type="text"
            maxLength={18}
            value={playerName}
            onChange={(e) => onPlayerNameChange(e.target.value.toUpperCase())}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 font-mono text-xs text-white outline-none focus:border-[#fde68a]/70"
          />
        </div>
        <div>
          <label className="font-mono text-[9px] tracking-[0.16em] text-slate-300/80 uppercase">
            TAGLINE / BIO
          </label>
          <input
            type="text"
            maxLength={48}
            value={profile.tagline}
            onChange={(e) => onProfileChange({ ...profile, tagline: e.target.value })}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 font-mono text-[11px] text-slate-100 outline-none focus:border-[#fde68a]/70"
          />
        </div>
        <div>
          <label className="font-mono text-[9px] tracking-[0.16em] text-slate-300/80 uppercase">
            FAVORITE WEAPON
          </label>
          <select
            value={profile.favoriteWeaponId}
            onChange={(e) => onProfileChange({ ...profile, favoriteWeaponId: e.target.value as WeaponId })}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b111d] px-2.5 py-1.5 font-mono text-[11px] text-white outline-none focus:border-[#fde68a]/70"
          >
            {WEAPON_LIST.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Career Stats Grid */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { label: 'MATCHES', val: matchesPlayed },
          { label: 'WINS', val: totalWins },
          { label: 'KILLS', val: totalKills },
          { label: 'HEADSHOTS', val: totalHeadshots },
          { label: 'K/D RATIO', val: kdRatio },
          { label: 'ACCURACY', val: accuracy },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-white/12 bg-black/35 px-2 py-2 text-center">
            <div className="font-mono text-[8px] tracking-[0.14em] text-slate-300/75 uppercase">{s.label}</div>
            <div className="mt-0.5 font-display text-lg font-extrabold text-white">{s.val}</div>
          </div>
        ))}
      </div>

      {/* Equipped Loadout Strip (Operator, Weapon, Vehicle, Small Companion Pet) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <div className="rounded-lg border border-white/12 bg-white/[0.04] p-2">
          <div className="flex items-center gap-1 font-mono text-[8px] text-slate-300/75 uppercase">
            <Shield className="h-2.5 w-2.5 text-[#fde68a]" /> OPERATOR
          </div>
          <div className="mt-0.5 truncate font-display text-xs font-bold text-white uppercase">{op.firstName}</div>
        </div>
        <div className="rounded-lg border border-white/12 bg-white/[0.04] p-2">
          <div className="flex items-center gap-1 font-mono text-[8px] text-slate-300/75 uppercase">
            <Crosshair className="h-2.5 w-2.5 text-sky-300" /> WEAPON
          </div>
          <div className="mt-0.5 truncate font-display text-xs font-bold text-white uppercase">{weapon.name}</div>
        </div>
        <div className="rounded-lg border border-white/12 bg-white/[0.04] p-2">
          <div className="flex items-center gap-1 font-mono text-[8px] text-slate-300/75 uppercase">
            <Car className="h-2.5 w-2.5 text-emerald-300" /> VEHICLE
          </div>
          <div className="mt-0.5 truncate font-display text-xs font-bold text-white uppercase">{vehicle.name}</div>
        </div>
        <div className="rounded-lg border border-white/12 bg-white/[0.04] p-2">
          <div className="flex items-center gap-1 font-mono text-[8px] text-slate-300/75 uppercase">
            <PawPrint className="h-2.5 w-2.5 text-amber-300" /> PET
          </div>
          <div className="mt-0.5 truncate font-display text-xs font-bold text-white uppercase">{pet.name}</div>
        </div>
      </div>

      {/* Daily Missions */}
      <div className="space-y-1.5 rounded-xl border border-white/14 bg-black/35 p-2.5">
        <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-[#fde68a] uppercase">
          <Target className="h-3 w-3" /> DAILY MISSIONS
        </div>
        {profile.dailyMissions.map((m) => {
          const pct = Math.min(100, Math.round((m.current / m.target) * 100));
          const done = m.current >= m.target;
          return (
            <div key={m.id} className="space-y-1 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className={done ? 'text-emerald-300 line-through' : 'text-slate-200'}>{m.title}</span>
                <span className="font-mono text-[9px] text-[#fde68a]">+{m.rewardCredits} CR</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: done ? '#22c55e' : '#38bdf8' }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Achievements */}
      <div className="space-y-1.5 rounded-xl border border-white/14 bg-black/35 p-2.5">
        <div className="flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.16em] text-sky-300 uppercase">
          <Award className="h-3 w-3" /> ACHIEVEMENTS ({unlockedSet.size}/{ACHIEVEMENT_CATALOG.length})
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ACHIEVEMENT_CATALOG.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-lg border p-2 ${
                  isUnlocked
                    ? 'border-emerald-400/40 bg-emerald-500/12'
                    : 'border-white/10 bg-black/25 opacity-60'
                }`}
              >
                <div className="flex items-center gap-1">
                  {isUnlocked ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-300 shrink-0" />
                  ) : (
                    <Trophy className="h-3 w-3 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate font-display text-[11px] font-bold text-white uppercase">
                    {ach.name}
                  </span>
                </div>
                <p className="mt-0.5 text-[9px] leading-snug text-slate-300/80">{ach.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cloud Sync Status */}
      {!signedInEmail ? (
        <button
          type="button"
          onClick={onSignInGoogle}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/15 py-2 font-mono text-[10px] font-bold tracking-[0.14em] text-sky-100 uppercase hover:bg-sky-500/25 cursor-pointer"
        >
          <User className="h-3.5 w-3.5" />
          SIGN IN WITH GOOGLE FOR CLOUD SYNC
        </button>
      ) : (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 font-mono text-[10px] text-emerald-200">
          CLOUD SYNCED · {signedInEmail}
        </div>
      )}
    </div>
  );
}
