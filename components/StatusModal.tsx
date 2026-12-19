'use client';

import React from 'react';
import { Crosshair, Play, RotateCcw, Home, Trophy, Skull, SlidersHorizontal } from 'lucide-react';
import { IronReignLogo } from './IronReignLogo';

export interface StatusModalProps {
  mode: 'paused' | 'gameover';
  outcome: 'none' | 'victory' | 'defeat';
  kills: number;
  headshots: number;
  damageDealt: number;
  elapsedTime: number;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
  onCustomizeHud?: () => void;
}

export function StatusModal({
  mode,
  outcome,
  kills,
  headshots,
  damageDealt,
  elapsedTime,
  onResume,
  onRestart,
  onReturnToMenu,
  onCustomizeHud,
}: StatusModalProps) {
  const isVictory = outcome === 'victory';
  const mins = Math.floor(elapsedTime / 60);
  const secs = Math.floor(elapsedTime % 60);
  const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'paused' ? 'Mission Paused' : isVictory ? 'Mission Victory' : 'Operator Down'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05080f]/78 backdrop-blur-sm"
    >
      <div className="w-full max-w-[470px] rounded-2xl border border-white/25 bg-[linear-gradient(135deg,rgba(255,255,255,0.12)_0%,rgba(12,18,30,0.92)_48%,rgba(6,10,18,0.98)_100%)] p-6 sm:p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_28px_80px_rgba(0,0,0,0.88)] flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <IronReignLogo size="sm" />
          <span
            className={`rounded-lg text-[10px] font-mono uppercase tracking-[0.2em] px-2.5 py-1 border ${
              mode === 'paused'
                ? 'text-amber-200 border-amber-400/40 bg-amber-500/15'
                : isVictory
                  ? 'text-emerald-200 border-emerald-400/45 bg-emerald-500/15'
                  : 'text-rose-200 border-rose-400/45 bg-rose-500/15'
            }`}
          >
            {mode === 'paused' ? 'STANDBY' : isVictory ? 'SECTOR SECURED' : 'KIA'}
          </span>
        </div>

        {mode === 'paused' ? (
          <>
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-black tracking-[0.12em] uppercase text-white leading-none">
                Tactical Pause
              </h2>
              <p className="text-xs text-slate-300/80 mt-2 leading-relaxed">
                WASD Move · Mouse Aim · LMB/F Fire · RMB Scope · E Car/Bike/Door · M Map · Tab Bag · B Emotes · Q Special · 1-5 Weapons
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 border-y border-white/15 py-3.5 text-center">
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-widest text-slate-300/70">Kills</div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">{kills}</div>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-widest text-slate-300/70">Headshots</div>
                <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">{headshots}</div>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-widest text-slate-300/70">Time</div>
                <div className="font-mono text-xl font-bold text-cyan-300 tabular-nums">{timeStr}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f5c04a] to-[#d98a1e] hover:brightness-110 text-[#090c10] font-display text-base font-black tracking-[0.14em] uppercase transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Operation
              </button>
              {onCustomizeHud && (
                <button
                  type="button"
                  data-testid="pause-customize-hud"
                  onClick={onCustomizeHud}
                  className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 text-xs font-bold uppercase tracking-[0.14em] border border-cyan-300/35 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Customize Touch HUD
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-bold uppercase tracking-[0.14em] border border-white/15 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Redeploy Fresh
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold uppercase tracking-[0.14em] transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Return to Command Lobby
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                  isVictory
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                }`}
              >
                {isVictory ? <Trophy className="w-6 h-6" /> : <Skull className="w-6 h-6" />}
              </div>
              <div>
                <h2 className="font-display text-4xl font-black tracking-[0.12em] uppercase text-white leading-none">
                  {isVictory ? 'Victory' : 'Eliminated'}
                </h2>
                <p className="text-xs text-slate-300/80 mt-1">
                  {isVictory
                    ? 'All hostiles neutralized. Combat telemetry synced.'
                    : 'Operative downed in sector. Redeploy or adjust loadout.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-y border-white/15 py-4 text-center">
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-300/70">Kills</div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums">{kills}</div>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-300/70">Headshots</div>
                <div className="font-mono text-2xl font-bold text-amber-300 tabular-nums">{headshots}</div>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-300/70">Damage</div>
                <div className="font-mono text-2xl font-bold text-rose-300 tabular-nums">
                  {Math.round(damageDealt)}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.05] border border-white/12 py-2">
                <div className="text-[10px] uppercase tracking-wider text-slate-300/70">Time</div>
                <div className="font-mono text-2xl font-bold text-cyan-300 tabular-nums">{timeStr}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f5c04a] to-[#d98a1e] hover:brightness-110 text-[#090c10] font-display text-base font-black tracking-[0.14em] uppercase transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
                {isVictory ? 'Enter Next Arena' : 'Redeploy Now'}
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-bold uppercase tracking-[0.14em] border border-white/15 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                Return to Command Lobby
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default StatusModal;
