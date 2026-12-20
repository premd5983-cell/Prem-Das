'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { ChevronRight, Shield, Crosshair, Cpu, MapPin } from 'lucide-react';
import {
  GameMode,
  IMPLANTS,
  ImplantId,
  MAP_THEMES,
  MapThemeId,
  OPERATORS,
  OperatorId,
  WEAPONS,
  WeaponId,
} from '@/lib/world/types';
import { IronReignLogo } from './IronReignLogo';

interface LoadingAndStartScreenProps {
  phase: 'splash' | 'loading' | 'tap_to_start' | 'match_loading';
  mapThemeId?: MapThemeId;
  operatorId?: OperatorId;
  teammateOperatorId?: OperatorId | null;
  teammateLabel?: string | null;
  playerName?: string;
  weaponId?: WeaponId;
  implantId?: ImplantId;
  mode?: GameMode;
  onSplashComplete?: () => void;
  onLoadingComplete: () => void;
  onStart: () => void;
  onMatchLoadComplete?: () => void;
}

const BOOT_STAGES = [
  'INITIALIZING ENGINE',
  'LOADING ASSETS',
  'PREPARING ARENA',
  'READY',
];

const MATCH_STAGES = [
  'LOCKING DROP VECTOR',
  'PREPARING ARENA',
  'SYNCING SQUAD LOADOUT',
  'DEPLOYING',
];

export function LoadingAndStartScreen({
  phase,
  mapThemeId = 'tokyo',
  operatorId = 'kaelen',
  teammateOperatorId = null,
  teammateLabel = null,
  playerName = 'OPERATIVE',
  weaponId = 'm4a1',
  implantId = 'neural_reflex',
  mode = 'solo',
  onSplashComplete,
  onLoadingComplete,
  onStart,
  onMatchLoadComplete,
}: LoadingAndStartScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fillProgress, setFillProgress] = useState(0);
  const [starting, setStarting] = useState(false);

  const mapTheme = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;
  const op = OPERATORS[operatorId] || OPERATORS.kaelen;
  const weapon = WEAPONS[weaponId] || WEAPONS.m4a1;
  const implant = IMPLANTS[implantId] || IMPLANTS.neural_reflex;

  // Step 1: Minimal Logo Splash auto-advance
  useEffect(() => {
    if (phase !== 'splash') return;
    const timer = window.setTimeout(() => {
      onSplashComplete?.();
    }, 950);
    const onSkip = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        onSplashComplete?.();
      }
    };
    window.addEventListener('keydown', onSkip);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onSkip);
    };
  }, [phase, onSplashComplete]);

  // Step 2: Progress animation for boot loading & match deployment
  useEffect(() => {
    if (phase !== 'loading' && phase !== 'match_loading') return;
    let frame = 0;
    const start = performance.now();
    const duration = phase === 'match_loading' ? 1400 : 1200;
    const tick = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct >= 100) {
        if (phase === 'match_loading') {
          onMatchLoadComplete?.();
        } else {
          onLoadingComplete();
        }
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, onLoadingComplete, onMatchLoadComplete]);

  const triggerStart = React.useCallback(() => {
    if (starting) return;
    setStarting(true);
    const start = performance.now();
    const dur = 280;
    const step = (now: number) => {
      const p = Math.min(100, ((now - start) / dur) * 100);
      setFillProgress(p);
      if (p >= 100) {
        onStart();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [starting, onStart]);

  useEffect(() => {
    if (phase !== 'tap_to_start') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        triggerStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, triggerStart]);

  // Minimal Logo Splash
  if (phase === 'splash') {
    return (
      <div
        onClick={() => onSplashComplete?.()}
        data-testid="boot-splash-screen"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(155deg,#2c6cb8_0%,#6ba8e5_52%,#cfe6fa_100%)] cursor-pointer select-none"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative z-10 flex flex-col items-center px-6 text-center"
        >
          <IronReignLogo size="lg" glint />
        </motion.div>
      </div>
    );
  }

  const isMatchLoad = phase === 'match_loading';
  const stages = isMatchLoad ? MATCH_STAGES : BOOT_STAGES;
  const stageIndex = Math.min(stages.length - 1, Math.floor((progress / 100) * stages.length));
  const bgImage = isMatchLoad ? mapTheme.loadingImage : '/images/hero_loading_keyart.jpg';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#c4ddf4]"
      data-testid={
        isMatchLoad
          ? 'match-loading-screen'
          : phase === 'tap_to_start'
            ? 'tap-to-start-screen'
            : 'boot-loading-screen'
      }
    >
      {/* Full-bleed Daylight Key Art Banner */}
      <div className="absolute inset-0">
        <Image
          src={bgImage}
          alt={isMatchLoad ? `${mapTheme.name} arena` : 'Iron Regime'}
          fill
          priority
          referrerPolicy="no-referrer"
          className="object-cover object-center opacity-100 scale-[1.01]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1e3a5f]/38 via-transparent to-[#bae6fd]/12" />
      </div>

      {/* Main Centered Content — Ultra-Clean & Modern */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center justify-center px-6">
        {isMatchLoad ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full rounded-2xl border border-white/20 bg-[linear-gradient(135deg,rgba(20,28,44,0.88)_0%,rgba(10,16,28,0.92)_55%,rgba(6,10,18,0.96)_100%)] p-6 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_24px_70px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center justify-between">
              <div
                className="flex items-center gap-2 font-mono text-[11px] tracking-[0.24em] uppercase"
                style={{ color: mapTheme.accentHex }}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{mode.toUpperCase()} DEPLOYMENT</span>
              </div>
              <span className="font-mono text-xs font-bold" style={{ color: mapTheme.accentHex }}>
                {progress}%
              </span>
            </div>

            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold tracking-[0.06em] text-white uppercase">
              {mapTheme.name}
            </h1>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl border border-white/15 bg-black/40 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-300/70 uppercase">
                  <Shield className="h-3 w-3 text-[#f5b027]" /> OPERATIVE
                </div>
                <div className="mt-0.5 truncate font-display text-base font-bold text-white uppercase">
                  {playerName} · {op.firstName}
                </div>
              </div>
              <div className="rounded-xl border border-white/15 bg-black/40 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-300/70 uppercase">
                  <Shield className="h-3 w-3 text-cyan-300" /> WINGMAN
                </div>
                <div className="mt-0.5 truncate font-display text-base font-bold text-cyan-100 uppercase">
                  {teammateLabel || (teammateOperatorId ? OPERATORS[teammateOperatorId]?.firstName || 'VALKYRA' : 'SOLO')}
                </div>
              </div>
              <div className="rounded-xl border border-white/15 bg-black/40 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-300/70 uppercase">
                  <Crosshair className="h-3 w-3 text-sky-300" /> PRIMARY
                </div>
                <div className="mt-0.5 truncate font-display text-base font-bold text-white uppercase">{weapon.name}</div>
              </div>
              <div className="rounded-xl border border-white/15 bg-black/40 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-300/70 uppercase">
                  <Cpu className="h-3 w-3 text-emerald-300" /> IMPLANT
                </div>
                <div className="mt-0.5 truncate font-display text-base font-bold text-white uppercase">{implant.name}</div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-slate-200 uppercase">
                <span>{stages[stageIndex]}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full border border-white/20 bg-black/45 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-75"
                  style={{
                    width: `${progress}%`,
                    background: `linear-gradient(90deg, ${mapTheme.accentHex}, #ffffff)`,
                  }}
                />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex w-full max-w-md flex-col items-center rounded-3xl border border-white/45 bg-[linear-gradient(155deg,rgba(20,44,78,0.68)_0%,rgba(28,58,96,0.62)_55%,rgba(16,36,64,0.74)_100%)] px-8 py-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.48),0_24px_64px_rgba(15,23,42,0.34)]"
          >
            <IronReignLogo size="lg" glint />

            <div className="mt-9 w-full">
              {phase === 'loading' ? (
                <div className="w-full space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-slate-200/90 uppercase">
                    <span>{stages[stageIndex]}</span>
                    <span className="text-[#fde68a]">{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-white/20 bg-black/45 p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#d97706] via-[#f5b027] to-[#fef3c7] transition-all duration-75"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="tap-to-start-btn"
                  onClick={triggerStart}
                  className="group relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl border border-[#fde68a]/75 bg-[linear-gradient(135deg,rgba(245,176,39,0.28)_0%,rgba(15,23,42,0.88)_100%)] px-8 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_14px_38px_rgba(245,176,39,0.28)] transition hover:border-[#fde68a] hover:shadow-[0_0_32px_rgba(245,176,39,0.45)] active:scale-[0.985] cursor-pointer"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#d97706] to-[#f5b027] transition-all duration-75"
                    style={{ width: `${fillProgress}%` }}
                  />
                  <span className="relative z-10 font-display text-2xl font-extrabold tracking-[0.22em] text-white uppercase">
                    {starting ? 'ENTERING...' : 'TAP TO START'}
                  </span>
                  <ChevronRight className="relative z-10 h-6 w-6 text-[#fde68a] transition-transform group-hover:translate-x-1" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
