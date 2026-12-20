'use client';

import React from 'react';
import { Flame } from 'lucide-react';
import type { DirectionalCue, KillStreakBannerInfo } from '@/lib/world/combatFeedback';
import type { HudLayoutConfig, WorldSimState } from '@/lib/world/types';
import type { DamagePopup } from './TacticalHud';

interface HudCombatOverlaysProps {
  sim: WorldSimState;
  isScoped: boolean;
  scopeColor: string;
  highContrastScope: boolean;
  zoomMult: number;
  weaponScopeType?: string;
  dynamicGap: number;
  boosterColorHex: string;
  showDamageNumbers: boolean;
  damagePopups?: DamagePopup[];
  directionalCues?: DirectionalCue[];
  killStreakBanner?: KillStreakBannerInfo | null;
  hudEditMode: boolean;
  hudLayout: HudLayoutConfig;
  onHudLayoutChange: (next: HudLayoutConfig) => void;
  onResetHudLayout: () => void;
  onToggleHudEdit: () => void;
}

export function HudCombatOverlays({
  sim,
  isScoped,
  scopeColor,
  highContrastScope,
  zoomMult,
  weaponScopeType,
  dynamicGap,
  boosterColorHex,
  showDamageNumbers,
  damagePopups,
  directionalCues,
  killStreakBanner,
  hudEditMode,
  hudLayout,
  onHudLayoutChange,
  onResetHudLayout,
  onToggleHudEdit,
}: HudCombatOverlaysProps) {
  const p = sim.player;

  return (
    <>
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
            background: `radial-gradient(circle, transparent 62%, ${boosterColorHex}2e 100%)`,
          }}
        />
      )}

      {/* Directional Threat, Gunshot & Footstep Arcs around center crosshair */}
      {directionalCues && directionalCues.length > 0 && p.phase === 'ground' && (
        <div
          data-testid="directional-cue-ring"
          className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none"
        >
          <div className="relative h-44 w-44 sm:h-52 sm:w-52">
            {directionalCues.map((cue) => {
              const colorCls =
                cue.kind === 'damage'
                  ? 'bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.95)] h-2 w-12'
                  : cue.kind === 'gunshot'
                    ? 'bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.85)] h-1.5 w-8'
                    : 'bg-cyan-300/90 shadow-[0_0_10px_rgba(103,232,249,0.75)] h-1 w-6';
              return (
                <div
                  key={cue.id}
                  style={{
                    transform: `rotate(${cue.angleDeg}deg)`,
                    opacity: Math.max(0.2, Math.min(1, cue.strength)),
                  }}
                  className="absolute inset-0 flex items-start justify-center"
                >
                  <span className={`rounded-full ${colorCls}`} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* HIGH-FIDELITY OPTICAL SCOPE RETICLE (ADS) */}
      {isScoped && (
        <div className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div
            className="absolute inset-0"
            style={{
              background:
                weaponScopeType === 'sniper' || sim.weaponAttachments.optic === 'sniper_8x'
                  ? 'radial-gradient(circle, transparent 27%, rgba(4,7,12,0.92) 44%, rgba(2,4,8,0.98) 100%)'
                  : 'radial-gradient(circle, transparent 36%, rgba(4,7,12,0.52) 72%, rgba(2,4,8,0.76) 100%)',
            }}
          />

          <div className="relative flex h-64 w-64 sm:h-80 sm:w-80 items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border-2 shadow-[0_0_24px_rgba(0,0,0,0.65)]"
              style={{ borderColor: `${scopeColor}66` }}
            />
            <div
              className="absolute left-3 right-3 top-1/2 h-[1.5px] -translate-y-1/2"
              style={{ backgroundColor: `${scopeColor}aa` }}
            />
            <div
              className="absolute top-3 bottom-3 left-1/2 w-[1.5px] -translate-x-1/2"
              style={{ backgroundColor: `${scopeColor}aa` }}
            />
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

      {/* Escalating Kill-Streak Combo Banner */}
      {killStreakBanner && (
        <div
          data-testid="killstreak-banner"
          className="pointer-events-none fixed top-20 left-1/2 z-30 -translate-x-1/2"
        >
          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.65)] ${
              killStreakBanner.accent === 'crimson'
                ? 'border-rose-400/80 bg-[#22070d]/92 text-rose-100'
                : killStreakBanner.accent === 'gold'
                  ? 'border-[#fde68a]/85 bg-[#1b1407]/92 text-[#fde68a]'
                  : 'border-cyan-300/80 bg-[#071822]/92 text-cyan-100'
            }`}
          >
            <Flame className="h-4 w-4 shrink-0" />
            <div className="leading-none">
              <div className="font-display text-lg font-black tracking-[0.14em] uppercase">
                {killStreakBanner.label}
              </div>
              <div className="mt-0.5 font-mono text-[8.5px] font-bold tracking-[0.16em] opacity-85 uppercase">
                {killStreakBanner.subtext}
              </div>
            </div>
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
    </>
  );
}
