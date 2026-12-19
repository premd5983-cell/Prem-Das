'use client';

import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function ServiceWorkerRegistrar() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncOnline = () => setOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted preview frames
      });
    }

    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-300/60 bg-[#141008]/95 px-4 py-2 font-mono text-[11px] text-amber-200 shadow-xl"
    >
      <WifiOff className="h-4 w-4 text-amber-300" />
      <span>OFFLINE MODE — SOLO OPS &amp; CACHED ASSETS READY</span>
    </div>
  );
}
