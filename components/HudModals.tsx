'use client';

import React from 'react';
import { Backpack, Cpu, X } from 'lucide-react';
import {
  BOOSTER_LIST,
  BOOSTERS,
  EMOTE_LIST,
  EmoteId,
  GRENADE_LIST,
  GRENADES,
  IMPLANT_LIST,
  ImplantId,
  MAP_THEMES,
  OPERATORS,
  RemotePlayerRenderState,
  TacticalGearLoadout,
  VISOR_TINT_LIST,
  WEAPON_LIST,
  WEAPONS,
  WeaponAttachments,
  WeaponId,
  WorldSimState,
} from '@/lib/world/types';

const HUD_GLASS =
  'rounded-2xl border border-white/24 bg-[linear-gradient(135deg,rgba(20,29,46,0.9)_0%,rgba(10,15,26,0.92)_52%,rgba(6,9,16,0.96)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.58)]';

interface HudModalsProps {
  sim: WorldSimState;
  remotePlayers: RemotePlayerRenderState[];
  playerName: string;
  showTouchControls: boolean;
  elapsedMins: number;
  elapsedSecs: number;
  aliveBots: number;
  scoreboardOpen: boolean;
  bagOpen: boolean;
  emoteWheelOpen: boolean;
  onToggleScoreboard: () => void;
  onToggleBag: () => void;
  onToggleEmoteWheel: () => void;
  onSwitchWeapon: (id: WeaponId) => void;
  onChangeTacticalGear: (next: TacticalGearLoadout) => void;
  onChangeAttachments: (next: WeaponAttachments) => void;
  onChangeImplant: (id: ImplantId) => void;
  onTriggerEmote: (id: EmoteId) => void;
}

export function HudModals({
  sim,
  remotePlayers,
  playerName,
  showTouchControls,
  elapsedMins,
  elapsedSecs,
  aliveBots,
  scoreboardOpen,
  bagOpen,
  emoteWheelOpen,
  onToggleScoreboard,
  onToggleBag,
  onToggleEmoteWheel,
  onSwitchWeapon,
  onChangeTacticalGear,
  onChangeAttachments,
  onChangeImplant,
  onTriggerEmote,
}: HudModalsProps) {
  const p = sim.player;
  const mapTheme = MAP_THEMES[sim.mapThemeId] || MAP_THEMES.tokyo;
  const op = OPERATORS[sim.operatorId] || OPERATORS.kaelen;
  const weapon = WEAPONS[p.weaponId];
  const grenadeSpec = GRENADES[sim.tacticalGear.grenadeId] || GRENADES.frag_m67;
  const boosterSpec = BOOSTERS[sim.tacticalGear.boosterId] || BOOSTERS.combat_stim;

  return (
    <>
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
    </>
  );
}
