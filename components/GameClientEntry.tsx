'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';

const FightingGameShell = dynamic(() => import('./FightingGameShell'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 overflow-hidden bg-[#0a0f18] text-[#f2f4f7]">
      <Image
        src="/images/hero_loading_keyart.jpg"
        alt="Iron Regime Tactical Lobby"
        fill
        priority
        sizes="100vw"
        referrerPolicy="no-referrer"
        className="object-cover object-center opacity-70"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,10,18,0.18)_0%,rgba(6,10,18,0.86)_100%)]" />
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="font-display text-3xl sm:text-4xl font-black tracking-[0.22em] text-[#fde68a] uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          IRON REGIME
        </div>
        <div className="h-1 w-44 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#f5b027] to-[#fde68a]" />
        </div>
        <div className="font-mono text-[10px] tracking-[0.24em] text-slate-200/90 uppercase">
          Loading Tactical Lobby...
        </div>
      </div>
    </div>
  ),
});

export function GameClientEntry({ googleMapsApiKey = '' }: { googleMapsApiKey?: string }) {
  return <FightingGameShell googleMapsApiKey={googleMapsApiKey} />;
}
