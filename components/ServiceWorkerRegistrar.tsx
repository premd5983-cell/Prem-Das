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
      const host = window.location.hostname;
      const isDevPreview =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.includes('ais-dev-');

      if (isDevPreview) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              void reg.unregister();
            });
          })
          .catch(() => {});
        if ('caches' in window) {
          caches
            .keys()
            .then((keys) => {
              keys
                .filter((k) => k.startsWith('iron-regime-pwa-'))
                .forEach((k) => {
                  void caches.delete(k);
                });
            })
            .catch(() => {});
        }
      } else {
        navigator.serviceWorker
          .register('/sw.js', { updateViaCache: 'none' })
          .catch(() => {
            // Ignore registration errors in restricted preview frames
          });
      }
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
