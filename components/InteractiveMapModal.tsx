'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Compass,
  Satellite,
  Map as MapIcon,
  Crosshair,
} from 'lucide-react';
import {
  DROP_ZONE_LIST,
  DropZoneId,
  MAP_THEMES,
  MapThemeId,
  RemotePlayerRenderState,
  VEHICLES,
  WorldSimState,
} from '@/lib/world/types';
import dynamic from 'next/dynamic';
import { createEnterableBuildings, createWorldRocks } from '@/lib/world/physics';

const TacticalGoogleMap = dynamic(() => import('./TacticalGoogleMap'), {
  ssr: false,
});

interface InteractiveMapModalProps {
  open: boolean;
  onClose: () => void;
  mapThemeId: MapThemeId;
  dropZoneId: DropZoneId;
  onSelectDropZone?: (id: DropZoneId) => void;
  sim?: WorldSimState | null;
  remotePlayers?: RemotePlayerRenderState[];
  googleMapsApiKey?: string;
}

const WORLD_SPAN = 360; // -180m to +180m tactical playfield grid

export function InteractiveMapModal({
  open,
  onClose,
  mapThemeId,
  dropZoneId,
  onSelectDropZone,
  sim,
  remotePlayers = [],
  googleMapsApiKey = '',
}: InteractiveMapModalProps) {
  const [viewMode, setViewMode] = useState<'tactical' | 'satellite'>('tactical');
  const [zoom, setZoom] = useState(1.2);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const theme = MAP_THEMES[mapThemeId] || MAP_THEMES.tokyo;

  const buildings = useMemo(
    () => (sim ? sim.buildings : createEnterableBuildings(mapThemeId)),
    [sim, mapThemeId],
  );
  const rocks = useMemo(
    () => (sim ? sim.rocks : createWorldRocks(mapThemeId)),
    [sim, mapThemeId],
  );

  if (!open) return null;

  const clampZoom = (z: number) => Math.max(0.8, Math.min(3.6, Number(z.toFixed(2))));

  const toPct = (wx: number, wz: number) => ({
    left: `${50 + (wx / WORLD_SPAN) * 100}%`,
    top: `${50 + (wz / WORLD_SPAN) * 100}%`,
  });

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.22 : -0.22;
    setZoom((z) => clampZoom(z + delta));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    setPan((prev) => ({
      x: Math.max(-260, Math.min(260, prev.x + dx)),
      y: Math.max(-260, Math.min(260, prev.y + dy)),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Tactical Map"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm"
    >
      <div className="flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/25 bg-[linear-gradient(135deg,rgba(255,255,255,0.10)_0%,rgba(12,18,30,0.88)_45%,rgba(7,10,18,0.96)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_28px_80px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5" style={{ color: theme.accentHex }} />
            <div>
              <div className="font-mono text-[9px] tracking-[0.24em] text-slate-300/75 uppercase">
                INTERACTIVE SECTOR MAP · ZOOM {(zoom * 100).toFixed(0)}%
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-wider text-white uppercase leading-none">
                {theme.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-white/15 bg-black/40 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('tactical')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                  viewMode === 'tactical' ? 'bg-white/20 text-white' : 'text-slate-300/70 hover:text-white'
                }`}
              >
                <MapIcon className="h-3 w-3" />
                TACTICAL
              </button>
              <button
                type="button"
                onClick={() => setViewMode('satellite')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-[10px] font-bold uppercase transition ${
                  viewMode === 'satellite' ? 'bg-white/20 text-white' : 'text-slate-300/70 hover:text-white'
                }`}
              >
                <Satellite className="h-3 w-3" />
                SATELLITE
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close tactical map"
              className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 hover:border-white/35 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Map Canvas Body */}
        {viewMode === 'satellite' ? (
          <div className="flex-1 overflow-y-auto p-4 bg-[#070a10]">
            <TacticalGoogleMap
              apiKey={googleMapsApiKey}
              selectedDropZoneId={dropZoneId}
              onSelectDropZone={(dz) => onSelectDropZone?.(dz)}
            />
          </div>
        ) : (
          <div className="relative flex-1 overflow-hidden bg-[#070b12]">
            {/* Zoomable + Pannable World Surface */}
            <div
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="relative h-full w-full cursor-grab active:cursor-grabbing touch-none overflow-hidden"
            >
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className="relative h-full w-full transition-transform duration-75"
              >
                {/* Tactical Grid Lines */}
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                  }}
                />

                {/* Cross-City Expressways */}
                <div className="absolute left-1/2 top-[6%] bottom-[6%] w-5 -translate-x-1/2 bg-slate-700/65 border-x border-white/15" />
                <div className="absolute top-1/2 left-[6%] right-[6%] h-4 -translate-y-1/2 bg-slate-700/65 border-y border-white/15" />

                {/* 6 Multi-Story Enterable Buildings */}
                {buildings.map((b) => {
                  const pos = toPct(b.x, b.z);
                  const wPct = Math.max(2.6, (b.width / WORLD_SPAN) * 100);
                  const hPct = Math.max(2.4, (b.depth / WORLD_SPAN) * 100);
                  return (
                    <div
                      key={b.id}
                      style={{
                        left: pos.left,
                        top: pos.top,
                        width: `${wPct}%`,
                        height: `${hPct}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white/40 bg-slate-400/35 flex items-center justify-center"
                      title={b.name}
                    >
                      <span className="pointer-events-none whitespace-nowrap rounded bg-black/70 px-1 py-0.5 font-mono text-[7px] text-white/90 uppercase">
                        {b.name}
                      </span>
                    </div>
                  );
                })}

                {/* Climbable Rocks */}
                {rocks.slice(0, 18).map((r) => {
                  const pos = toPct(r.x, r.z);
                  return (
                    <span
                      key={r.id}
                      style={pos}
                      className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/55"
                    />
                  );
                })}

                {/* Drop Sectors */}
                {DROP_ZONE_LIST.map((dz) => {
                  const pos = toPct(dz.worldX, dz.worldZ);
                  const selected = dz.id === dropZoneId;
                  return (
                    <button
                      key={dz.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDropZone?.(dz.id);
                      }}
                      style={pos}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2 py-0.5 font-mono text-[8px] font-bold uppercase transition ${
                        selected
                          ? 'border-[#f5b027] bg-[#f5b027]/30 text-[#fef3c7] shadow-[0_0_14px_rgba(245,176,39,0.5)]'
                          : 'border-white/25 bg-black/55 text-slate-200 hover:border-white/50'
                      }`}
                    >
                      {dz.name}
                    </button>
                  );
                })}

                {/* Live Vehicles (SUV, Hypercar, Superbike!) */}
                {sim?.vehicles.map((v) => {
                  const pos = toPct(v.x, v.z);
                  const spec = VEHICLES[v.specId];
                  return (
                    <div
                      key={v.id}
                      style={pos}
                      title={spec.name}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                    >
                      <span
                        className={`block h-2.5 w-2.5 rounded-sm border border-white ${
                          spec.kind === 'bike' ? 'bg-cyan-400' : 'bg-sky-400'
                        }`}
                      />
                      <span className="mt-0.5 rounded bg-black/75 px-1 font-mono text-[7px] text-sky-200 uppercase">
                        {spec.kind === 'bike' ? 'BIKE' : spec.id === 'raptor' ? 'SUV' : 'GT'}
                      </span>
                    </div>
                  );
                })}

                {/* Live Shrinking Safe Zone Ring */}
                {sim?.safeZone && (() => {
                  const pos = toPct(sim.safeZone.centerX, sim.safeZone.centerZ);
                  const diamPct = Math.max(8, ((sim.safeZone.currentRadius * 2) / WORLD_SPAN) * 100);
                  return (
                    <div
                      style={{
                        left: pos.left,
                        top: pos.top,
                        width: `${diamPct}%`,
                        height: `${diamPct}%`,
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-400/75 bg-cyan-500/5 shadow-[0_0_24px_rgba(34,211,238,0.22)]"
                    />
                  );
                })()}

                {/* Uncollected Loot Crates */}
                {sim?.loot.map((item) => {
                  if (item.collected) return null;
                  const pos = toPct(item.x, item.z);
                  return (
                    <span
                      key={item.id}
                      style={pos}
                      title={`${item.label} (${item.rarity})`}
                      className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-black/60 ${
                        item.rarity === 'legendary'
                          ? 'bg-amber-300'
                          : item.rarity === 'epic'
                            ? 'bg-fuchsia-400'
                            : 'bg-sky-300'
                      }`}
                    />
                  );
                })}

                {/* Active Tactical Pings */}
                {sim?.pings.map((ping) => {
                  const pos = toPct(ping.x, ping.z);
                  return (
                    <div
                      key={ping.id}
                      style={pos}
                      title={ping.label}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span
                        style={{ backgroundColor: ping.colorHex }}
                        className="block h-3 w-3 animate-ping rounded-full opacity-80"
                      />
                    </div>
                  );
                })}

                {/* Live Hostile & Allied Bots */}
                {sim?.bots.map((bot) => {
                  if (!bot.alive) return null;
                  const pos = toPct(bot.x, bot.z);
                  return (
                    <span
                      key={bot.id}
                      style={pos}
                      title={bot.isAlly ? 'Allied AI Teammate' : 'Hostile Bot'}
                      className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 ${
                        bot.isAlly
                          ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
                          : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                      }`}
                    />
                  );
                })}

                {/* Online Remote Players */}
                {remotePlayers.map((rp) => {
                  const pos = toPct(rp.x, rp.z);
                  return (
                    <span
                      key={rp.id}
                      style={pos}
                      className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-emerald-400"
                    />
                  );
                })}

                {/* Extraction Beacon */}
                {sim?.mission.stage === 3 && (
                  <div
                    style={toPct(sim.mission.extractX, sim.mission.extractZ)}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <span className="block h-4 w-4 animate-ping rounded-full bg-[#f5b027]/70" />
                  </div>
                )}

                {/* Live Player Marker */}
                {sim && (
                  <div
                    style={toPct(sim.player.x, sim.player.z)}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#f5b027] shadow-[0_0_16px_rgba(245,176,39,0.9)]">
                      <Crosshair className="h-3 w-3 text-[#090b0e]" />
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Floating Liquid Glass Zoom Controls */}
            <div className="absolute right-4 bottom-4 flex flex-col gap-1.5 rounded-2xl border border-white/20 bg-black/65 p-2 shadow-xl backdrop-blur-md">
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z + 0.35))}
                aria-label="Zoom in map"
                className="rounded-xl border border-white/15 bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z - 0.35))}
                aria-label="Zoom out map"
                className="rounded-xl border border-white/15 bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.2);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Reset map view"
                className="rounded-xl border border-white/15 bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Map Legend */}
            <div className="absolute left-4 bottom-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-black/65 px-3 py-2 font-mono text-[10px] text-slate-200 backdrop-blur-md">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#f5b027]" /> YOU</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> HOSTILES</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> ALLY</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rotate-45 bg-amber-300" /> LOOT</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-cyan-400" /> SAFE ZONE</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> VEHICLES</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
