'use client';

import React from 'react';
import Image from 'next/image';
import {
  ARENA_LIST,
  ArenaId,
  FIGHTERS,
  FIGHTER_LIST,
  FighterId,
} from '@/lib/combat/types';

interface TitleOverlayProps {
  p1Id: FighterId;
  p2Id: FighterId;
  arenaId: ArenaId;
  onSelectP1: (id: FighterId) => void;
  onSelectP2: (id: FighterId) => void;
  onSelectArena: (id: ArenaId) => void;
  onStartMatch: () => void;
}

export default function TitleOverlay({
  p1Id,
  p2Id,
  arenaId,
  onSelectP1,
  onSelectP2,
  onSelectArena,
  onStartMatch,
}: TitleOverlayProps) {
  const activeFighter = FIGHTERS[p1Id];
  const activeOpponent = FIGHTERS[p2Id];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Measured cinema scrim strictly on the left editorial zone so the live 3D arena shines */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-full max-w-[640px] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,9,13,0.92) 0%, rgba(7,9,13,0.74) 64%, rgba(7,9,13,0.0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 pointer-events-none"
        style={{
          background:
            'linear-gradient(0deg, rgba(7,9,13,0.88) 0%, rgba(7,9,13,0.0) 100%)',
        }}
      />

      {/* Main Asymmetric Left-Third Lockup */}
      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-10 lg:px-14 pt-6 pb-12 overflow-y-auto">
        <div className="pointer-events-auto w-full max-w-[460px] flex flex-col gap-6">
          {/* Bespoke Inline SVG Title Emblem */}
          <div className="flex flex-col gap-2">
            <svg
              viewBox="0 0 420 82"
              className="w-[310px] sm:w-[380px] h-auto overflow-visible"
              role="img"
              aria-label="IRON REIGN"
            >
              <defs>
                <linearGradient id="steelText" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f5f7fa" />
                  <stop offset="52%" stopColor="#cbd3dc" />
                  <stop offset="100%" stopColor="#828d9a" />
                </linearGradient>
              </defs>
              {/* Forged structural accent bar */}
              <polygon points="0,10 56,10 48,14 0,14" fill="#d98a36" />
              <polygon points="64,10 180,10 176,12 64,12" fill="rgba(226,232,240,0.28)" />
              <text
                x="0"
                y="68"
                fill="url(#steelText)"
                fontFamily="var(--font-display), Barlow Condensed, sans-serif"
                fontWeight="800"
                fontSize="66"
                letterSpacing="5"
              >
                IRON REIGN
              </text>
            </svg>
            <p className="text-sm text-[#a6b0bc] max-w-[38ch] leading-relaxed">
              Close-quarters bare-knuckle combat across rain-drenched industrial arenas.
            </p>
          </div>

          {/* Fighter Roster Selection */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#94a0ae]">
                Select Fighter
              </span>
              <span className="text-xs text-[#d98a36] font-medium">
                {activeFighter.fullName} · {activeFighter.origin}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {FIGHTER_LIST.map((f) => {
                const selected = f.id === p1Id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onSelectP1(f.id);
                      if (f.id === p2Id) {
                        const fallback = FIGHTER_LIST.find((other) => other.id !== f.id);
                        if (fallback) onSelectP2(fallback.id);
                      }
                    }}
                    aria-pressed={selected}
                    className={`group relative overflow-hidden rounded-sm text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#d98a36] ${
                      selected
                        ? 'ring-2 ring-[#d98a36] bg-[#161b22]'
                        : 'ring-1 ring-white/15 bg-[#11151b] hover:ring-white/35'
                    }`}
                  >
                    <div className="relative aspect-[3/4] w-full bg-[#151a22] overflow-hidden">
                      <Image
                        src={f.portraitUrl}
                        alt={f.fullName}
                        fill
                        sizes="150px"
                        priority
                        referrerPolicy="no-referrer"
                        className={`object-cover object-top transition-transform duration-200 ${
                          selected ? 'scale-[1.03]' : 'opacity-80 group-hover:opacity-100'
                        }`}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-16"
                        style={{
                          background:
                            'linear-gradient(0deg, rgba(9,11,15,0.95) 0%, rgba(9,11,15,0) 100%)',
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2">
                        <div className="font-display text-base font-bold leading-tight tracking-wide text-[#f2f4f7] truncate">
                          {f.firstName}
                        </div>
                        <div className="text-[11px] text-[#9aa5b2] truncate">
                          {f.discipline.split(' · ')[0]}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Fighter Quick Specs (Clean unboxed metadata) */}
            <div className="grid grid-cols-4 gap-3 pt-1">
              {(
                [
                  ['Power', activeFighter.stats.power],
                  ['Speed', activeFighter.stats.speed],
                  ['Guard', activeFighter.stats.defense],
                  ['Reach', activeFighter.stats.reach],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] text-[#9ca7b4]">
                    <span>{label}</span>
                    <span className="font-mono tabular-nums text-[#e6ebf0]">{val}</span>
                  </div>
                  <div className="h-1 w-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#d98a36] transition-transform duration-200 origin-left"
                      style={{ transform: `scaleX(${val / 100})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Opponent & Arena Compact Selectors */}
          <div className="grid grid-cols-2 gap-4 pt-1 border-t border-white/10">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#8f9ba8]">
                Opponent
              </span>
              <div className="flex items-center gap-1.5">
                {FIGHTER_LIST.map((f) => {
                  const isOpp = f.id === p2Id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onSelectP2(f.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d98a36] ${
                        isOpp
                          ? 'bg-[#262e39] text-[#f4f6f9] ring-1 ring-[#d98a36]/80'
                          : 'bg-[#12161c] text-[#939fab] hover:text-white ring-1 ring-white/10'
                      }`}
                    >
                      {f.firstName}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-[#7f8b98] truncate">
                {activeOpponent.discipline}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#8f9ba8]">
                Arena
              </span>
              <div className="flex items-center gap-1.5">
                {ARENA_LIST.map((a) => {
                  const active = a.id === arenaId;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onSelectArena(a.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#d98a36] ${
                        active
                          ? 'bg-[#262e39] text-[#f4f6f9] ring-1 ring-[#d98a36]/80'
                          : 'bg-[#12161c] text-[#939fab] hover:text-white ring-1 ring-white/10'
                      }`}
                    >
                      {a.name.split(' ').slice(-1)[0]}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-[#7f8b98] truncate">
                {ARENA_LIST.find((a) => a.id === arenaId)?.location}
              </span>
            </div>
          </div>

          {/* Primary Action CTA */}
          <div className="flex items-center gap-4 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStartMatch}
              className="px-8 py-3.5 bg-[#d98a36] hover:bg-[#e59845] active:scale-[0.99] text-[#0c0e12] font-display text-xl font-extrabold tracking-[0.1em] uppercase rounded-sm transition-all duration-150 whitespace-nowrap shrink-0 shadow-[0_6px_24px_rgba(217,138,54,0.28)] focus-visible:outline-2 focus-visible:outline-white"
            >
              Enter Arena
            </button>
            <span className="text-xs text-[#9aa5b2]">
              Press Enter or Space to fight
            </span>
          </div>
        </div>
      </div>

      {/* Single Flat Borderless Control Hint Line */}
      <div className="relative z-10 pl-14 pr-6 sm:pl-16 sm:pr-10 lg:pl-14 lg:pr-14 pb-5">
        <p className="text-xs text-[#9aa5b2] tracking-wide">
          A / D Move · W Jump · S Guard &amp; Parry · J Jab Combo · K Heavy · L Kick · U Grapple · Space Dodge · I Finisher · Esc Pause
        </p>
      </div>
    </div>
  );
}
