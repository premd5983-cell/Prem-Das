'use client';

import React, { useState } from 'react';
import {
  Crosshair,
  Car,
  Package,
  Building2,
  Skull,
  Shield,
  Zap,
  Sparkles,
} from 'lucide-react';
import {
  VEHICLE_LIST,
  WEAPON_LIST,
  WeaponId,
  VehicleId,
} from '@/lib/world/types';

interface WorldEncyclopediaPanelProps {
  selectedWeaponId: WeaponId;
  selectedVehicleId: VehicleId;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectVehicle: (id: VehicleId) => void;
}

type WorldCategory = 'weapons' | 'vehicles' | 'loot' | 'buildings' | 'enemies';

const LOOT_TIERS = [
  {
    rarity: 'COMMON',
    color: '#cbd5e1',
    beam: 'Silver-White Light Pillar',
    drops: 'Match Ammo Packs (+50 rounds) scattered along ground floors & alleys.',
  },
  {
    rarity: 'RARE',
    color: '#38bdf8',
    beam: 'Sky-Cyan Light Pillar',
    drops: 'Field Trauma Medkits (+45 HP) & High-Velocity Ammo Crates (+60–75).',
  },
  {
    rarity: 'EPIC',
    color: '#c084fc',
    beam: 'Amethyst Violet Light Pillar',
    drops: 'Ballistic Titanium Armor Plates (+45–50 Armor) & Ordnance Grenade Packs (+2).',
  },
  {
    rarity: 'LEGENDARY',
    color: '#f59e0b',
    beam: 'Molten Gold Light Pillar',
    drops: 'Apex Supply Vaults & Intel Cores (+250–350 Iron Credits + 30–50 Armor).',
  },
];

const BUILDING_ARCHETYPES = [
  {
    name: '2-Story Urban Apartment',
    floors: '2 FLOORS + ROOFTOP',
    features: 'Hinged breachable doors [E], interior stairs, windowed ambush angles, upper-floor loot.',
  },
  {
    name: 'Fortified Garrison Barracks',
    floors: '2 FLOORS + PARAPET',
    features: 'Reinforced concrete walls, double-door breach points, elevated sniper vantage.',
  },
  {
    name: 'Tactical Safe-House Villa',
    floors: '2 FLOORS + BALCONY',
    features: 'Warm interior lamp lighting, compact CQB corners, rapid vehicle parking outside.',
  },
  {
    name: 'Logistics Hangar Warehouse',
    floors: 'HIGH-BAY OPEN FLOOR',
    features: 'Wide vehicle drive-through bays, metallic shipping containers, flank cover.',
  },
];

const ENEMY_ARCHETYPES = [
  {
    name: 'Assault Rifleman',
    weapon: 'M4A1 Sovereign',
    hp: '110 HP',
    tactics: 'Maintains 20m midrange engagement, opens closed building doors to pursue.',
  },
  {
    name: 'CQB Flanker',
    weapon: 'MP5SD Phantom',
    hp: '95 HP',
    tactics: 'High sprint speed, closes to 11m and strafes aggressively around cover.',
  },
  {
    name: 'Marksman Sniper',
    weapon: 'M24 Valkyrie',
    hp: '90 HP',
    tactics: 'Holds 42–84m sightlines from elevated vantage points with high per-shot damage.',
  },
  {
    name: 'Heavy Breacher',
    weapon: 'M870 Breacher',
    hp: '155 HP',
    tactics: 'High armor pool, advances steadily into close quarters with buckshot blasts.',
  },
];

function StatBar({ label, value, color = '#38bdf8' }: { label: string; value: number; color?: string }) {
  const clamped = Math.max(8, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between font-mono text-[9px] text-slate-300/80 uppercase">
        <span>{label}</span>
        <span className="text-white">{clamped}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${clamped}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function WorldEncyclopediaPanel({
  selectedWeaponId,
  selectedVehicleId,
  onSelectWeapon,
  onSelectVehicle,
}: WorldEncyclopediaPanelProps) {
  const [cat, setCat] = useState<WorldCategory>('weapons');

  const tabs: Array<{ id: WorldCategory; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'weapons', label: 'WEAPONS', icon: Crosshair },
    { id: 'vehicles', label: 'VEHICLES', icon: Car },
    { id: 'loot', label: 'LOOT', icon: Package },
    { id: 'buildings', label: 'BUILDINGS', icon: Building2 },
    { id: 'enemies', label: 'HOSTILES', icon: Skull },
  ];

  return (
    <div className="space-y-3" data-testid="world-encyclopedia-panel">
      <div>
        <div className="font-mono text-[10px] tracking-[0.24em] text-[#fde68a] uppercase">
          FIELD DATABASE · INTEL
        </div>
        <h2 className="font-display text-2xl font-extrabold tracking-[0.06em] text-white uppercase">
          WORLD CODEX
        </h2>
      </div>

      {/* Category Switcher */}
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = cat === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCat(t.id)}
              className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-center transition cursor-pointer ${
                active
                  ? 'border-[#fde68a]/70 bg-[#f5b027]/20 text-white'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="font-mono text-[8px] font-bold tracking-[0.08em]">{t.label}</span>
            </button>
          );
        })}
      </div>

      {cat === 'weapons' && (
        <div className="space-y-2">
          {WEAPON_LIST.map((w) => {
            const active = w.id === selectedWeaponId;
            const dmgPct = Math.min(100, (w.damage * w.pellets) / 1.85);
            const rangePct = Math.min(100, (w.range / 380) * 100);
            const accPct = Math.max(25, Math.min(100, 100 - w.spreadAds * 1800));
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectWeapon(w.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#fde68a]/70 bg-[#f5b027]/15'
                    : 'border-white/12 bg-black/30 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white uppercase">{w.name}</span>
                  <span className="font-mono text-[9px] text-sky-300 uppercase">{w.caliber}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <StatBar label="DMG" value={dmgPct} color="#f59e0b" />
                  <StatBar label="RNG" value={rangePct} color="#38bdf8" />
                  <StatBar label="ACC" value={accPct} color="#22c55e" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {cat === 'vehicles' && (
        <div className="space-y-2">
          {VEHICLE_LIST.map((v) => {
            const active = v.id === selectedVehicleId;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVehicle(v.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-[#fde68a]/70 bg-[#f5b027]/15'
                    : 'border-white/12 bg-black/30 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white uppercase">{v.name}</span>
                  <span className="font-mono text-[9px] text-[#fde68a] uppercase">{v.category}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <StatBar label="SPEED" value={(v.maxSpeed / 54) * 100} color="#38bdf8" />
                  <StatBar label="HANDLING" value={(v.turnRate / 3.6) * 100} color="#22c55e" />
                  <StatBar label="ARMOR" value={(v.armor / 600) * 100} color="#f59e0b" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {cat === 'loot' && (
        <div className="space-y-2">
          {LOOT_TIERS.map((tier) => (
            <div key={tier.rarity} className="rounded-xl border border-white/14 bg-black/35 p-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: tier.color }} />
                  <span className="font-display text-sm font-bold tracking-[0.08em]" style={{ color: tier.color }}>
                    {tier.rarity}
                  </span>
                </div>
                <span className="font-mono text-[9px] text-slate-300/75">{tier.beam}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-200/85">{tier.drops}</p>
            </div>
          ))}
        </div>
      )}

      {cat === 'buildings' && (
        <div className="space-y-2">
          {BUILDING_ARCHETYPES.map((b) => (
            <div key={b.name} className="rounded-xl border border-white/14 bg-black/35 p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white uppercase">{b.name}</span>
                <span className="font-mono text-[9px] text-sky-300">{b.floors}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">{b.features}</p>
            </div>
          ))}
        </div>
      )}

      {cat === 'enemies' && (
        <div className="space-y-2">
          {ENEMY_ARCHETYPES.map((e) => (
            <div key={e.name} className="rounded-xl border border-white/14 bg-black/35 p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white uppercase">{e.name}</span>
                <div className="flex items-center gap-2 font-mono text-[9px]">
                  <span className="text-rose-300">{e.hp}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-[#fde68a]">{e.weapon}</span>
                </div>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">{e.tactics}</p>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-500/10 p-2.5 text-[11px] text-sky-100">
            <Shield className="h-4 w-4 shrink-0 text-sky-300" />
            <span>Adjust enemy difficulty (Recruit / Veteran / Nightmare) inside Settings anytime.</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#fde68a]/25 bg-[#f5b027]/10 p-2.5 text-[11px] text-[#fef3c7]">
            <Zap className="h-4 w-4 shrink-0 text-[#fde68a]" />
            <span>Land 3, 5, or 7 consecutive eliminations to unlock live Killstreak Supply Rewards.</span>
          </div>
        </div>
      )}
    </div>
  );
}
