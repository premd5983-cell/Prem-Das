'use client';

import React from 'react';
import Image from 'next/image';
import { RotateCw, Smartphone } from 'lucide-react';

interface MatchBackdropProps {
  imageSrc: string;
  hidden: boolean;
}

export function MatchBackdrop({ imageSrc, hidden }: MatchBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-500 ${
        hidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <Image
        src={imageSrc}
        alt=""
        fill
        priority
        sizes="100vw"
        referrerPolicy="no-referrer"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.0)_0%,rgba(22,46,78,0.28)_100%)]" />
    </div>
  );
}

export function MapsQuotaBanner() {
  return (
    <div className="fixed top-2 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-amber-400/60 bg-[#1a1308]/95 px-4 py-2 font-mono text-xs text-amber-200 shadow-lg">
      Google Maps Platform preview quota reached — 3D World Maps remain 100% active.
    </div>
  );
}

interface PortraitRotateOverlayProps {
  onContinue: () => void;
}

export function PortraitRotateOverlay({ onContinue }: PortraitRotateOverlayProps) {
  return (
    <div
      data-testid="portrait-rotate-overlay"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#04070e]/95 p-6"
    >
      <div className="w-full max-w-xs rounded-2xl border border-white/25 bg-[linear-gradient(135deg,rgba(255,255,255,0.13)_0%,rgba(12,18,30,0.92)_100%)] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/45 bg-amber-500/15 text-amber-200">
          <div className="relative">
            <Smartphone className="h-7 w-7 rotate-90" />
            <RotateCw className="absolute -right-2 -top-2 h-4 w-4 text-cyan-300" />
          </div>
        </div>
        <h2 className="font-display text-xl font-black tracking-[0.14em] text-white uppercase">
          Rotate to Landscape
        </h2>
        <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-300/90">
          Iron Regime is built for wide horizontal dual-thumb controls and cinematic visibility. Turn your phone sideways for the best combat experience.
        </p>
        <button
          type="button"
          data-testid="dismiss-portrait-overlay"
          onClick={onContinue}
          className="mt-4 w-full rounded-xl border border-white/25 bg-white/10 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white hover:bg-white/20 cursor-pointer"
        >
          Continue Anyway
        </button>
      </div>
    </div>
  );
}
