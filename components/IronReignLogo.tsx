'use client';

import React from 'react';
import { motion } from 'motion/react';

interface IronReignLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  glint?: boolean;
  className?: string;
}

/**
 * Weathered forged-steel shield emblem & engraved glinting wordmark for IRON REGIME.
 */
export function IronReignLogo({
  size = 'md',
  showSubtitle = false,
  glint = true,
  className = '',
}: IronReignLogoProps) {
  const uid = `iron-regime-${size}`;
  const crestDims = size === 'lg' ? 84 : size === 'sm' ? 36 : 48;
  const titleCls =
    size === 'lg'
      ? 'text-5xl sm:text-7xl tracking-[0.11em]'
      : size === 'sm'
        ? 'text-xl sm:text-2xl tracking-[0.12em]'
        : 'text-3xl sm:text-4xl tracking-[0.11em]';

  return (
    <div className={`inline-flex items-center gap-3.5 select-none ${className}`}>
      <div className="relative shrink-0 overflow-hidden rounded-xl">
        <svg
          width={crestDims}
          height={crestDims}
          viewBox="0 0 72 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="block drop-shadow-[0_8px_24px_rgba(245,176,39,0.34)]"
        >
          <defs>
            <linearGradient id={`${uid}-steel`} x1="6" y1="4" x2="66" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="22%" stopColor="#cbd5e1" />
              <stop offset="48%" stopColor="#475569" />
              <stop offset="72%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <linearGradient id={`${uid}-weathered`} x1="12" y1="6" x2="60" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2c3748" />
              <stop offset="44%" stopColor="#121824" />
              <stop offset="76%" stopColor="#1b2434" />
              <stop offset="100%" stopColor="#070a0f" />
            </linearGradient>
            <linearGradient id={`${uid}-gold`} x1="18" y1="12" x2="54" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="38%" stopColor="#f5b027" />
              <stop offset="74%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <linearGradient id={`${uid}-sheen`} x1="10" y1="6" x2="48" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Outer weathered steel armored shield */}
          <path
            d="M36 3L63 15.5V37.5C63 51.8 51.4 62.6 36 68C20.6 62.6 9 51.8 9 37.5V15.5L36 3Z"
            fill={`url(#${uid}-weathered)`}
            stroke={`url(#${uid}-steel)`}
            strokeWidth="2.8"
          />

          {/* Subtle machined weathering scars on steel plate */}
          <path
            d="M17 22L28 18M49 45L58 41M15 44L24 49"
            stroke="#94a3b8"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            strokeLinecap="round"
          />

          {/* Specular brushed diagonal sheen */}
          <path
            d="M36 5.5L60.5 16.8V30L11.5 41.5V16.8L36 5.5Z"
            fill={`url(#${uid}-sheen)`}
          />

          {/* Recessed machined gold perimeter inlay */}
          <path
            d="M36 10.5L55 19.5V36.8C55 46.8 46.8 54.4 36 58.5C25.2 54.4 17 46.8 17 36.8V19.5L36 10.5Z"
            fill="none"
            stroke={`url(#${uid}-gold)`}
            strokeWidth="1.5"
            strokeOpacity="0.78"
          />

          {/* Forged twin-wing Iron Regime chevron emblem */}
          <path
            d="M22 24L36 14.5L50 24L45.5 29.8L36 23.2L26.5 29.8L22 24Z"
            fill={`url(#${uid}-steel)`}
          />
          <path
            d="M25 34.5L36 27.2L47 34.5L43 46.8L36 53L29 46.8L25 34.5Z"
            fill={`url(#${uid}-gold)`}
          />
          <path d="M36 30.5L40.5 39L36 46L31.5 39L36 30.5Z" fill="#090d14" />

          {/* Corner steel rivets */}
          <circle cx="36" cy="8.2" r="1.15" fill="#e2e8f0" fillOpacity="0.85" />
          <circle cx="13.2" cy="18.2" r="1.05" fill="#cbd5e1" fillOpacity="0.7" />
          <circle cx="58.8" cy="18.2" r="1.05" fill="#cbd5e1" fillOpacity="0.7" />
        </svg>

        {glint && (
          <motion.span
            aria-hidden="true"
            initial={{ x: '-140%', opacity: 0 }}
            animate={{ x: '180%', opacity: [0, 0.75, 0] }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              repeatDelay: 3.4,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-24 bg-gradient-to-r from-transparent via-white/45 to-transparent"
          />
        )}
      </div>

      <div className="relative flex flex-col leading-none overflow-hidden">
        <span
          className={`relative font-display font-extrabold uppercase ${titleCls} drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]`}
        >
          <span className="bg-gradient-to-b from-white via-[#cbd5e1] to-[#64748b] bg-clip-text text-transparent">
            IRON{' '}
          </span>
          <span className="bg-gradient-to-b from-[#fef9c3] via-[#f5b027] to-[#92400e] bg-clip-text text-transparent">
            REGIME
          </span>
          {glint && (
            <motion.span
              aria-hidden="true"
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '220%', opacity: [0, 0.55, 0] }}
              transition={{
                duration: 1.9,
                repeat: Infinity,
                repeatDelay: 3.7,
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-16 -skew-x-20 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
          )}
        </span>
        {showSubtitle && (
          <span className="mt-1.5 font-mono text-[10px] tracking-[0.34em] text-slate-200/80 uppercase">
            FORGED STEEL · MULTIPLAYER COMBAT ENGINE
          </span>
        )}
      </div>
    </div>
  );
}
