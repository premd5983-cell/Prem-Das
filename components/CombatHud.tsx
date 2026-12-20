'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Camera, ChevronDown, ChevronUp, Pause, Volume2, VolumeX } from 'lucide-react';
import { FIGHTERS, MatchState } from '@/lib/combat/types';
import type { CameraPreset } from '@/lib/three/arenaScene';

interface CombatHudProps {
  match: MatchState;
  muted: boolean;
  cameraPreset: CameraPreset;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onPause: () => void;
  onVirtualAction: (action: 'jab' | 'heavy' | 'kick' | 'grapple' | 'dodge' | 'finisher') => void;
}

function RoundPips({ won, total, align }: { won: number; total: number; align: 'left' | 'right' }) {
  return (
    <div className={`flex items-center gap-1.5 ${align === 'right' ? 'justify-end' : 'justify-start'}`}>
      {Array.from({ length: total }).map((_, idx) => {
        const filled = idx < won;
        return (
          <svg
            key={idx}
            viewBox="0 0 16 16"
            className="w-3.5 h-3.5"
            aria-hidden="true"
          >
            <polygon
              points="8,1 15,8 8,15 1,8"
              fill={filled ? '#d98a36' : 'rgba(12,15,20,0.8)'}
              stroke={filled ? '#f6c37d' : 'rgba(203,213,225,0.4)'}
              strokeWidth="1.5"
            />
          </svg>
        );
      })}
    </div>
  );
}

export default function CombatHud({
  match,
  muted,
  cameraPreset,
  onToggleMute,
  onCycleCamera,
  onPause,
  onVirtualAction,
}: CombatHudProps) {
  const [dockOpen, setDockOpen] = useState(false);

  const p1Profile = FIGHTERS[match.p1.id];
  const p2Profile = FIGHTERS[match.p2.id];

  const p1HpPct = Math.max(0, Math.min(100, (match.p1.hp / match.p1.maxHp) * 100));
  const p1GhostPct = Math.max(0, Math.min(100, (match.p1.ghostHp / match.p1.maxHp) * 100));
  const p1StamPct = Math.max(0, Math.min(100, (match.p1.stamina / match.p1.maxStamina) * 100));
  const p1AdrPct = Math.max(0, Math.min(100, (match.p1.adrenaline / match.p1.maxAdrenaline) * 100));

  const p2HpPct = Math.max(0, Math.min(100, (match.p2.hp / match.p2.maxHp) * 100));
  const p2GhostPct = Math.max(0, Math.min(100, (match.p2.ghostHp / match.p2.maxHp) * 100));
  const p2StamPct = Math.max(0, Math.min(100, (match.p2.stamina / match.p2.maxStamina) * 100));
  const p2AdrPct = Math.max(0, Math.min(100, (match.p2.adrenaline / match.p2.maxAdrenaline) * 100));

  const timerInt = Math.max(0, Math.ceil(match.roundTimer));
  const p1FinisherReady = match.p1.adrenaline >= match.p1.maxAdrenaline;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Subtle critical low-HP peripheral vignette */}
      {match.p1.hp > 0 && match.p1.hp <= 22 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 110px rgba(185, 38, 32, 0.42)',
          }}
        />
      )}

      {/* TOP FIGHT HUD BAR (Compact perimeter cluster, >= 85% playfield clear) */}
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 pt-3.5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 sm:gap-5">
          {/* P1 VITALITY CLUSTER */}
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div className="relative w-12 h-14 sm:w-14 sm:h-16 shrink-0 bg-[#12161c] border border-white/20 overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
              <Image
                src={p1Profile.portraitUrl}
                alt={p1Profile.fullName}
                fill
                sizes="56px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-[#f4f6f9] hud-stroke-sm truncate">
                    {p1Profile.fullName}
                  </span>
                  <RoundPips won={match.p1.roundsWon} total={match.roundsToWin} align="left" />
                </div>
                <span
                  aria-label="Player health"
                  className="font-mono text-xs sm:text-sm font-bold tabular-nums text-[#e5ebf2] hud-stroke-sm"
                >
                  {Math.round(match.p1.hp)}
                </span>
              </div>

              {/* Health Bar + Trailing Ghost Damage Bar */}
              <div className="relative h-4 sm:h-[18px] w-full bg-[rgba(8,10,14,0.88)] border border-white/25 overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                <div
                  className="absolute inset-y-0 left-0 bg-[#a8382c] origin-left"
                  style={{ width: `${p1GhostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 origin-left"
                  style={{
                    width: `${p1HpPct}%`,
                    backgroundColor: p1HpPct <= 25 ? '#cf3f34' : '#d98a36',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-white/25"
                />
              </div>

              {/* Stamina & Adrenaline Sub-bars */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="flex flex-col gap-0.5">
                  <div className="h-1.5 w-full bg-[rgba(8,10,14,0.85)] border border-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#7aa6c8]"
                      style={{ width: `${p1StamPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] tracking-[0.12em] uppercase text-[#a3b1c0] hud-stroke-sm">
                    Stamina
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="h-1.5 w-full bg-[rgba(8,10,14,0.85)] border border-white/15 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${p1AdrPct}%`,
                        backgroundColor: p1FinisherReady ? '#f3c15c' : '#8a6b3e',
                      }}
                    />
                  </div>
                  <span
                    className={`text-[10px] tracking-[0.12em] uppercase hud-stroke-sm ${
                      p1FinisherReady ? 'text-[#f3c15c] font-bold' : 'text-[#a3b1c0]'
                    }`}
                  >
                    {p1FinisherReady ? 'Press I · Execution' : 'Adrenaline'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* CENTER CLOCK & ROUND INDICATOR */}
          <div className="flex flex-col items-center px-2 sm:px-3 pt-0.5">
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase text-[#cbd5e1] hud-stroke-sm">
              Round {match.roundNumber}
            </span>
            <div
              aria-label="Round timer"
              className="font-mono text-3xl sm:text-4xl font-bold tabular-nums leading-none text-[#f8fafc] hud-stroke"
            >
              {String(timerInt).padStart(2, '0')}
            </div>
          </div>

          {/* P2 VITALITY CLUSTER (Mirrored) */}
          <div className="flex items-start gap-2.5 sm:gap-3 flex-row-reverse">
            <div className="relative w-12 h-14 sm:w-14 sm:h-16 shrink-0 bg-[#12161c] border border-white/20 overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.65)]">
              <Image
                src={p2Profile.portraitUrl}
                alt={p2Profile.fullName}
                fill
                sizes="56px"
                referrerPolicy="no-referrer"
                className="object-cover object-top"
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 flex-row-reverse">
                <div className="flex items-baseline gap-2 min-w-0 flex-row-reverse">
                  <span className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-[#f4f6f9] hud-stroke-sm truncate">
                    {p2Profile.fullName}
                  </span>
                  <RoundPips won={match.p2.roundsWon} total={match.roundsToWin} align="right" />
                </div>
                <span
                  aria-label="Opponent health"
                  className="font-mono text-xs sm:text-sm font-bold tabular-nums text-[#e5ebf2] hud-stroke-sm"
                >
                  {Math.round(match.p2.hp)}
                </span>
              </div>

              <div className="relative h-4 sm:h-[18px] w-full bg-[rgba(8,10,14,0.88)] border border-white/25 overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                <div
                  className="absolute inset-y-0 right-0 bg-[#a8382c]"
                  style={{ width: `${p2GhostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0"
                  style={{
                    width: `${p2HpPct}%`,
                    backgroundColor: p2HpPct <= 25 ? '#cf3f34' : '#738fa8',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-white/25"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="flex flex-col gap-0.5 items-end">
                  <div className="h-1.5 w-full bg-[rgba(8,10,14,0.85)] border border-white/15 overflow-hidden flex justify-end">
                    <div
                      className="h-full bg-[#8a6b3e]"
                      style={{ width: `${p2AdrPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] tracking-[0.12em] uppercase text-[#a3b1c0] hud-stroke-sm">
                    Adrenaline
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 items-end">
                  <div className="h-1.5 w-full bg-[rgba(8,10,14,0.85)] border border-white/15 overflow-hidden flex justify-end">
                    <div
                      className="h-full bg-[#7aa6c8]"
                      style={{ width: `${p2StamPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] tracking-[0.12em] uppercase text-[#a3b1c0] hud-stroke-sm">
                    Stamina
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Utility Icons Row (Right-aligned under P2, never overlapping bars) */}
        <div className="flex items-center justify-end gap-1.5 mt-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            aria-label={`Switch camera angle, currently ${cameraPreset}`}
            title={`Camera: ${cameraPreset} (C)`}
            className="pointer-events-auto h-8 px-2.5 flex items-center gap-1.5 bg-[rgba(10,13,18,0.82)] hover:bg-[rgba(24,30,39,0.92)] border border-white/15 text-[#d7dee8] text-[11px] font-medium rounded-sm transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline capitalize">{cameraPreset}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute / Unmute (M)"
            className="pointer-events-auto w-8 h-8 flex items-center justify-center bg-[rgba(10,13,18,0.82)] hover:bg-[rgba(24,30,39,0.92)] border border-white/15 text-[#d7dee8] rounded-sm transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause match"
            title="Pause (Esc)"
            className="pointer-events-auto w-8 h-8 flex items-center justify-center bg-[rgba(10,13,18,0.82)] hover:bg-[rgba(24,30,39,0.92)] border border-white/15 text-[#d7dee8] rounded-sm transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* DYNAMIC COMBO READOUTS & CENTER MATCH CALLOUT */}
      <div className="relative flex-1 flex items-center justify-center">
        {match.p1.currentCombo >= 2 && (
          <div className="absolute left-6 sm:left-10 top-1/3 flex flex-col">
            <span className="font-mono text-4xl sm:text-5xl font-bold tabular-nums text-[#f3c15c] hud-stroke leading-none">
              {match.p1.currentCombo}x
            </span>
            <span className="font-display text-sm font-bold tracking-[0.2em] uppercase text-[#e6edf5] hud-stroke-sm">
              Combo
            </span>
          </div>
        )}

        {match.p2.currentCombo >= 2 && (
          <div className="absolute right-6 sm:right-10 top-1/3 flex flex-col items-end">
            <span className="font-mono text-4xl sm:text-5xl font-bold tabular-nums text-[#d9534f] hud-stroke leading-none">
              {match.p2.currentCombo}x
            </span>
            <span className="font-display text-sm font-bold tracking-[0.2em] uppercase text-[#e6edf5] hud-stroke-sm">
              Combo
            </span>
          </div>
        )}

        {match.callout && (
          <div className="flex flex-col items-center text-center px-4">
            <div
              className={`font-display text-5xl sm:text-6xl font-extrabold tracking-[0.12em] uppercase hud-stroke leading-none ${
                match.callout.accent === 'gold'
                  ? 'text-[#f3c15c]'
                  : match.callout.accent === 'crimson'
                    ? 'text-[#e05248]'
                    : 'text-[#f1f5f9]'
              }`}
            >
              {match.callout.text}
            </div>
            {match.callout.subtext && (
              <div className="mt-1.5 font-sans text-xs sm:text-sm font-semibold tracking-[0.24em] uppercase text-[#d8e1eb] hud-stroke-sm">
                {match.callout.subtext}
              </div>
            )}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE BOTTOM COMBAT CONTROLS DOCK (Zero Viewport Occlusion) */}
      <div className="w-full flex flex-col items-center pb-3 px-4">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setDockOpen((prev) => !prev);
          }}
          aria-expanded={dockOpen}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 bg-[rgba(10,13,18,0.82)] hover:bg-[rgba(22,28,36,0.92)] border border-white/15 text-[11px] font-medium text-[#b4bfcc] rounded-sm transition-colors"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Moves' : 'Moves & Controls'}</span>
        </button>

        {dockOpen && (
          <div className="pointer-events-auto mt-1.5 max-w-[820px] w-full bg-[rgba(10,13,18,0.9)] border border-white/15 rounded-sm px-3 py-2 flex flex-wrap items-center justify-center gap-2">
            {(
              [
                ['J', 'Jab Combo', 'jab'],
                ['K', 'Overhand', 'heavy'],
                ['L', 'Roundhouse', 'kick'],
                ['U', 'Clinch Throw', 'grapple'],
                ['Space', 'Slip Dodge', 'dodge'],
                ['I', 'Execution', 'finisher'],
              ] as const
            ).map(([key, label, action]) => {
              const disabled = action === 'finisher' && !p1FinisherReady;
              return (
                <button
                  key={action}
                  type="button"
                  tabIndex={-1}
                  disabled={disabled}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onVirtualAction(action);
                  }}
                  className={`px-2.5 py-1.5 text-xs rounded-sm border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    disabled
                      ? 'bg-[#12161c] border-white/10 text-[#66717e] cursor-not-allowed'
                      : action === 'finisher'
                        ? 'bg-[#d98a36] border-[#f3c15c] text-[#0c0e12] font-bold'
                        : 'bg-[#181e27] hover:bg-[#232c38] border-white/15 text-[#e6ecf4]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">[{key}]</span>
                  <span>{label}</span>
                </button>
              );
            })}
            <span className="text-[11px] text-[#8d99a7] px-2">
              A/D Move · W Jump · S Block/Parry
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
