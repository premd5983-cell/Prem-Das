'use client';

import React, { useEffect, useState } from 'react';
import { Download, MonitorSmartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    queueMicrotask(() => setIsInstalled(isStandalone));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, install };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install Iron Regime App"
        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[linear-gradient(135deg,rgba(255,255,255,0.14)_0%,rgba(12,18,30,0.78)_100%)] px-2.5 py-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#fef3c7] uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:border-[#fde68a]/70"
      >
        {isInstallable ? <Download className="h-3.5 w-3.5" /> : <MonitorSmartphone className="h-3.5 w-3.5" />}
        {compact ? <span className="hidden sm:inline">INSTALL</span> : 'INSTALL APP'}
      </button>

      {showGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/25 bg-[linear-gradient(135deg,rgba(255,255,255,0.12)_0%,rgba(12,18,30,0.92)_50%,rgba(7,10,18,0.98)_100%)] p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div className="flex items-center gap-2">
                <MonitorSmartphone className="h-5 w-5 text-[#f5b027]" />
                <h3 className="font-display text-2xl font-bold tracking-wider uppercase">
                  Install Iron Regime
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs sm:text-sm text-slate-200/90">
              <div className="rounded-xl border border-white/15 bg-black/35 p-3">
                <div className="font-mono text-[10px] font-bold tracking-wider text-[#fde68a] uppercase">
                  ANDROID (FULL-SCREEN MOBILE APP)
                </div>
                <p className="mt-1 leading-relaxed">
                  Open this URL in <strong>Google Chrome</strong> on Android, tap the menu (<strong>⋮</strong>), and tap <strong>Install app</strong> for full-screen gameplay with dual-thumb touch controls. For a standalone <code>.apk</code> package, wrap the published URL using Google&apos;s Bubblewrap (Trusted Web Activity).
                </p>
              </div>

              <div className="rounded-xl border border-white/15 bg-black/35 p-3">
                <div className="font-mono text-[10px] font-bold tracking-wider text-sky-300 uppercase">
                  WINDOWS PC (DESKTOP APP)
                </div>
                <p className="mt-1 leading-relaxed">
                  Open this URL in <strong>Chrome</strong> or <strong>Microsoft Edge</strong> on Windows and click the <strong>Install icon</strong> in the address bar to pin Iron Regime to your taskbar &amp; Start Menu with full keyboard &amp; mouse controls.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#d97706] to-[#f5b027] py-2.5 font-display text-lg font-bold tracking-[0.14em] text-[#090b0e] uppercase hover:brightness-110"
            >
              GOT IT
            </button>
          </div>
        </div>
      )}
    </>
  );
}
