'use client';

import dynamic from 'next/dynamic';

const FightingGameShell = dynamic(() => import('./FightingGameShell'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-[#090b0e] text-[#f2f4f7]">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="font-display text-3xl font-black tracking-[0.22em] text-[#fde68a] uppercase">
          IRON REGIME
        </div>
        <div className="font-mono text-[11px] tracking-[0.24em] text-slate-400 uppercase">
          Initializing Tactical Lobby...
        </div>
      </div>
    </div>
  ),
});

export function GameClientEntry({ googleMapsApiKey = '' }: { googleMapsApiKey?: string }) {
  return <FightingGameShell googleMapsApiKey={googleMapsApiKey} />;
}
