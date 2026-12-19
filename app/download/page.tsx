'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Play,
  Smartphone,
  Monitor,
  Download,
  Copy,
  Check,
  Share2,
  ShieldCheck,
  Terminal,
  Keyboard,
  Gamepad2,
  ArrowLeft,
  Sparkles,
  Laptop,
} from 'lucide-react';
import { IronReignLogo } from '@/components/IronReignLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type DetectedPlatform = 'android' | 'windows' | 'ios' | 'macos' | 'other';

const GLASS =
  'rounded-2xl border border-white/22 bg-[linear-gradient(135deg,rgba(255,255,255,0.12)_0%,rgba(12,18,30,0.82)_48%,rgba(7,10,18,0.92)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_18px_52px_rgba(0,0,0,0.65)] backdrop-blur-md';

const PC_CONTROLS = [
  ['WASD', 'Move / Drive'],
  ['Mouse / LMB / RMB', 'Look / Fire / Scope'],
  ['Wheel', 'Scope Zoom (2×–8×)'],
  ['1 – 5 / R', 'Weapons / Reload'],
  ['Space / C / Z / Shift', 'Jump / Crouch / Prone / Sprint'],
  ['E / F / P', 'Vehicle & Door / Loot / Ping'],
  ['V / K / Q', 'Camera 1P·3P / Melee / Special'],
  ['G / X / B / M / Tab / T', 'Grenade / Boost / Bag / Map / Stats / Emotes'],
];

const RELEASE_VERSION = 'v2.0.0';
const DEFAULT_SHARE_ORIGIN = 'https://ais-pre-ohywaq37xx4oqnvfktze2l-54801722711.asia-east1.run.app';
const noopSubscribe = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => DEFAULT_SHARE_ORIGIN;

function detectPlatform(): DetectedPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows/i.test(ua)) return 'windows';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macos';
  return 'other';
}

export default function DownloadPage() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [platform, setPlatform] = useState<DetectedPlatform>('other');
  const shareUrl = useSyncExternalStore(noopSubscribe, getClientOrigin, getServerOrigin);

  useEffect(() => {
    queueMicrotask(() => setPlatform(detectPlatform()));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const res = await installEvent.userChoice;
    if (res.outcome === 'accepted') {
      setInstalled(true);
      setInstallEvent(null);
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(`${shareUrl}/download`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard restricted
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Play IRON REGIME ${RELEASE_VERSION} — 3D Multiplayer Tactical Battle Royale (Browser, Android & Windows): ${shareUrl}/download`,
  )}`;

  const platformBadgeLabel =
    platform === 'android'
      ? 'ANDROID DEVICE DETECTED — LANDSCAPE PWA READY'
      : platform === 'windows'
        ? 'WINDOWS PC DETECTED — 60+ FPS DESKTOP APP READY'
        : platform === 'ios'
          ? 'IOS DEVICE DETECTED — SAFARI ADD TO HOME SCREEN'
          : platform === 'macos'
            ? 'MACOS DETECTED — CHROMIUM DESKTOP WEBGL2 READY'
            : 'CROSS-PLATFORM WEBGL2 · ANDROID & WINDOWS READY';

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#06090f] text-slate-100">
      {/* Atmospheric Background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Image
          src="/images/map_tokyo_rain.jpg"
          alt="Iron Regime Tokyo Rainy Night"
          fill
          priority
          referrerPolicy="no-referrer"
          className="object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(16,24,42,0.55)_0%,rgba(6,9,15,0.94)_72%,#05070c_100%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/?menu=1"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 font-mono text-[11px] font-bold tracking-wider text-white uppercase backdrop-blur-md hover:border-[#fde68a]/60 hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
            BACK TO LOBBY
          </Link>

          <div className="flex items-center gap-2">
            <span
              data-testid="release-version-badge"
              className="rounded-xl border border-[#fde68a]/45 bg-[#f5b027]/15 px-3 py-2 font-mono text-[10px] font-bold tracking-widest text-[#fde68a] uppercase"
            >
              RELEASE {RELEASE_VERSION}
            </span>
            <button
              type="button"
              onClick={handleCopyShare}
              data-testid="copy-share-link-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 font-mono text-[11px] font-bold text-white uppercase backdrop-blur-md hover:bg-white/15 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'LINK COPIED' : 'COPY LINK'}
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2 font-mono text-[11px] font-bold text-emerald-200 uppercase backdrop-blur-md hover:bg-emerald-500/30"
            >
              <Share2 className="h-3.5 w-3.5" />
              WHATSAPP
            </a>
          </div>
        </div>

        {/* Hero Section */}
        <section className={`${GLASS} p-6 sm:p-10 text-center space-y-5`}>
          <div className="flex justify-center">
            <IronReignLogo size="lg" />
          </div>

          <div
            data-testid="os-detection-banner"
            className="mx-auto inline-flex items-center gap-2 rounded-xl border border-cyan-300/45 bg-cyan-500/15 px-3.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.16em] text-cyan-100 uppercase"
          >
            {platform === 'android' ? (
              <Smartphone className="h-3.5 w-3.5 text-emerald-300" />
            ) : platform === 'windows' ? (
              <Monitor className="h-3.5 w-3.5 text-cyan-300" />
            ) : (
              <Laptop className="h-3.5 w-3.5 text-amber-300" />
            )}
            <span>{platformBadgeLabel}</span>
          </div>

          <p className="mx-auto max-w-2xl font-mono text-xs sm:text-sm leading-relaxed text-slate-200/90">
            Photorealistic 3D tactical battle royale built with WebGL2 PBR rendering, 5 distinct weather arenas,
            driveable 4×4 / GT / Superbike physics, 3D backpacks &amp; companion pets, Firebase cloud profiles &amp;
            friends, and live WebSocket multiplayer with WebRTC squad voice chat.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/?menu=1"
              data-testid="download-play-browser-btn"
              className="inline-flex items-center gap-2.5 rounded-2xl border border-[#fde68a] bg-gradient-to-r from-[#f8d16a] to-[#d98a1e] px-7 py-3.5 font-display text-xl font-black tracking-[0.16em] text-[#090c10] uppercase shadow-[0_0_28px_rgba(245,176,39,0.45)] hover:brightness-105"
            >
              <Play className="h-5 w-5 fill-current" />
              PLAY INSTANTLY
            </Link>

            {installEvent && !installed && (
              <button
                type="button"
                onClick={handleInstallPwa}
                data-testid="download-install-pwa-btn"
                className="inline-flex items-center gap-2 rounded-2xl border border-cyan-300/70 bg-cyan-500/20 px-6 py-3.5 font-display text-lg font-black tracking-[0.14em] text-cyan-100 uppercase hover:bg-cyan-500/30 cursor-pointer"
              >
                <Download className="h-5 w-5" />
                INSTALL APP (1-TAP PWA)
              </button>
            )}
            {installed && (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-emerald-300/60 bg-emerald-500/20 px-5 py-3 font-mono text-xs font-bold text-emerald-100 uppercase">
                <Sparkles className="h-4 w-4" />
                APP INSTALLED
              </span>
            )}
          </div>
        </section>

        {/* Platform Delivery Grid: Android APK/PWA & Windows PC */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Android Card */}
          <div
            data-testid="android-download-card"
            className={`${GLASS} p-6 space-y-4 ${platform === 'android' ? 'border-emerald-300/70 ring-1 ring-emerald-400/35' : ''}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/45 bg-emerald-500/15 text-emerald-300">
                  <Smartphone className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-mono text-[10px] tracking-[0.2em] text-emerald-300 uppercase">
                    ANDROID PHONES &amp; TABLETS
                  </div>
                  <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase">
                    Android PWA &amp; Signed APK
                  </h2>
                </div>
              </div>
              {platform === 'android' && (
                <span className="rounded-lg bg-emerald-400 px-2 py-0.5 font-mono text-[9px] font-black text-black uppercase">
                  RECOMMENDED
                </span>
              )}
            </div>

            <div className="space-y-2.5 font-mono text-[11px] leading-relaxed text-slate-200/90">
              <div className="rounded-xl border border-white/12 bg-black/45 p-3">
                <div className="font-bold text-[#fde68a] uppercase">Option 1 · Instant Landscape App (Live Now)</div>
                <p className="mt-1 text-slate-300">
                  Open this link in Android Chrome, tap the menu (⋮) and choose{' '}
                  <strong className="text-white">Install App / Add to Home Screen</strong>. Launches fullscreen in
                  landscape with offline caching and dual-thumb touch controls.
                </p>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/45 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-cyan-200 uppercase">
                  <Terminal className="h-3.5 w-3.5" />
                  Option 2 · Build Signed Android APK (Bubblewrap TWA)
                </div>
                <p className="text-slate-300">
                  Signed native <code className="text-emerald-200">.apk</code> binaries require the Android SDK and your
                  release keystore. Package this live URL on your machine:
                </p>
                <pre className="overflow-x-auto rounded-lg bg-black/75 p-2.5 text-[10px] text-emerald-200">
{`npm i -g @bubblewrap/cli
bubblewrap init --manifest ${shareUrl}/manifest.webmanifest
bubblewrap build`}
                </pre>
                <p className="text-[10px] text-slate-400">
                  Register your keystore SHA-1/SHA-256 fingerprint in Firebase Console → Project Settings for native
                  Google Sign-In inside the APK.
                </p>
              </div>
            </div>
          </div>

          {/* Windows PC Card */}
          <div
            data-testid="windows-download-card"
            className={`${GLASS} p-6 space-y-4 ${platform === 'windows' ? 'border-cyan-300/70 ring-1 ring-cyan-400/35' : ''}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/45 bg-cyan-500/15 text-cyan-300">
                  <Monitor className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-mono text-[10px] tracking-[0.2em] text-cyan-300 uppercase">
                    WINDOWS 10 / 11 PC
                  </div>
                  <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase">
                    Desktop App &amp; Electron EXE
                  </h2>
                </div>
              </div>
              {platform === 'windows' && (
                <span className="rounded-lg bg-cyan-400 px-2 py-0.5 font-mono text-[9px] font-black text-black uppercase">
                  RECOMMENDED
                </span>
              )}
            </div>

            <div className="space-y-2.5 font-mono text-[11px] leading-relaxed text-slate-200/90">
              <div className="rounded-xl border border-white/12 bg-black/45 p-3">
                <div className="font-bold text-[#fde68a] uppercase">Option 1 · Instant Windows Desktop App (Live Now)</div>
                <p className="mt-1 text-slate-300">
                  Open this link in Microsoft Edge or Chrome on Windows and click the{' '}
                  <strong className="text-white">Install Iron Regime</strong> icon in the address bar. Pins directly to
                  Start Menu &amp; Taskbar with pointer-lock aiming and 60+ FPS WebGL2 acceleration.
                </p>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/45 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-cyan-200 uppercase">
                  <Terminal className="h-3.5 w-3.5" />
                  Option 2 · Signed Windows Installer (.exe via Electron)
                </div>
                <p className="text-slate-300">
                  For a standalone signed <code className="text-cyan-200">.exe</code> installer, wrap this live URL
                  using Electron Builder on a Windows build host:
                </p>
                <pre className="overflow-x-auto rounded-lg bg-black/75 p-2.5 text-[10px] text-cyan-200">
{`npx nativefier "${shareUrl}" --name "IronRegime" --platform windows --full-screen`}
                </pre>
              </div>

              <div className="rounded-xl border border-white/12 bg-black/45 p-3">
                <div className="flex items-center gap-1.5 font-bold text-white uppercase mb-2">
                  <Keyboard className="h-3.5 w-3.5 text-amber-300" />
                  Windows PC Keymap
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                  {PC_CONTROLS.map(([keys, desc]) => (
                    <div key={keys} className="flex items-center justify-between gap-2 rounded bg-white/5 px-2 py-1">
                      <span className="font-bold text-[#fde68a]">{keys}</span>
                      <span className="text-slate-300 text-right">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Requirements & Highlights */}
        <section className={`${GLASS} p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-[11px]`}>
          <div className="flex items-start gap-3">
            <Gamepad2 className="h-5 w-5 shrink-0 text-amber-300 mt-0.5" />
            <div>
              <div className="font-bold text-white uppercase">Auto Quality Tiers</div>
              <p className="mt-1 text-slate-300">
                Low / Medium / High / Ultra PBR renderer scales shadows, pixel ratio &amp; particles automatically for
                phones and desktop GPUs.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-300 mt-0.5" />
            <div>
              <div className="font-bold text-white uppercase">5 Distinct Weather Arenas</div>
              <p className="mt-1 text-slate-300">
                Tokyo Rainy Night, Cyberpunk 2099, Dense Jungle, World War Classic, and Indian Heritage — with Day &amp;
                Night lighting and driveable vehicles.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Share2 className="h-5 w-5 shrink-0 text-cyan-300 mt-0.5" />
            <div>
              <div className="font-bold text-white uppercase">Firebase Cloud &amp; Voice Squads</div>
              <p className="mt-1 text-slate-300">
                Sign in with Google to sync loadouts, add friends, send real-time squad invites, and talk via WebRTC
                squad voice chat.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
