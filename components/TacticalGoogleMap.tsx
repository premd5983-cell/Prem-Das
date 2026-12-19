'use client';

import React, { useEffect } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { Check, Crosshair, MapPin, ShieldAlert } from 'lucide-react';
import {
  DROP_ZONE_LIST,
  DROP_ZONES,
  DropZoneId,
} from '@/lib/world/types';

interface TacticalGoogleMapProps {
  apiKey: string;
  selectedDropZoneId: DropZoneId;
  onSelectDropZone: (id: DropZoneId) => void;
}

/**
 * Real-world Satellite Tactical Drop Zone Planner powered by Google Maps Platform
 * (`@vis.gl/react-google-maps` + Modern `AdvancedMarker`).
 * Clicking any drop zone marker or tactical sector card locks the C-130 insertion coordinates
 * for the 640m x 640m 3D Valkyrie Valley battlefield.
 */
export default function TacticalGoogleMap({
  apiKey,
  selectedDropZoneId,
  onSelectDropZone,
}: TacticalGoogleMapProps) {
  const activeZone = DROP_ZONES[selectedDropZoneId];

  // Register Case A Demo-Key Quota & Auth failure listeners once per mount
  useEffect(() => {
    const w = window as Window & {
      gm_authFailure?: () => void;
      __gmpConsolePatched?: boolean;
    };
    const fireQuotaEvent = () => {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    };

    const prevAuthFailure = w.gm_authFailure;
    w.gm_authFailure = () => {
      fireQuotaEvent();
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
    };

    if (!w.__gmpConsolePatched) {
      w.__gmpConsolePatched = true;
      const origErr = console.error.bind(console);
      console.error = (...args: unknown[]) => {
        const joined = args.map((a) => String(a ?? '')).join(' ');
        if (/OverQuotaMapError|QuotaExceededError|OVER_QUERY_LIMIT/i.test(joined)) {
          fireQuotaEvent();
        }
        origErr(...args);
      };
    }

    return () => {
      w.gm_authFailure = prevAuthFailure;
    };
  }, []);

  return (
    <div
      className="flex w-full max-w-[920px] flex-col gap-3.5"
      data-testid="war-map-panel"
    >
      {/* Top Satellite Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-[#0c1119]/95 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-amber-400">
            <Crosshair className="h-3.5 w-3.5" />
            <span>LIVE SATELLITE RECON · DROP ZONE PLANNER</span>
          </div>
          <h2 className="mt-0.5 font-display text-3xl font-black uppercase tracking-[0.04em] text-white">
            {activeZone.name}
          </h2>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase">
          <div className="border border-white/12 bg-black/50 px-3 py-1.5 text-stone-300">
            SECTOR <strong className="text-white">{activeZone.sector}</strong>
          </div>
          <div className="flex items-center gap-1.5 border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>THREAT: {activeZone.threat}</span>
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Google Maps Satellite View + Drop Zone Sector Selector */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
        <div className="relative h-[380px] w-full overflow-hidden border border-white/15 bg-[#0b1017]">
          {apiKey ? (
            <APIProvider apiKey={apiKey} libraries={['marker']}>
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={{ lat: activeZone.lat, lng: activeZone.lng }}
                center={{ lat: activeZone.lat, lng: activeZone.lng }}
                defaultZoom={13}
                mapTypeId="hybrid"
                gestureHandling="greedy"
                disableDefaultUI={false}
                streetViewControl={false}
                fullscreenControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="h-full w-full"
              >
                {DROP_ZONE_LIST.map((zone) => {
                  const isSelected = zone.id === selectedDropZoneId;
                  return (
                    <AdvancedMarker
                      key={zone.id}
                      position={{ lat: zone.lat, lng: zone.lng }}
                      title={`${zone.name} (${zone.sector})`}
                      onClick={() => onSelectDropZone(zone.id)}
                    >
                      <Pin
                        background={isSelected ? '#f59e0b' : '#1e293b'}
                        borderColor={isSelected ? '#fef3c7' : '#f59e0b'}
                        glyphColor={isSelected ? '#090c12' : '#fbbf24'}
                        scale={isSelected ? 1.3 : 1.0}
                      />
                    </AdvancedMarker>
                  );
                })}
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center font-mono text-xs text-stone-400">
              <MapPin className="mb-2 h-6 w-6 text-amber-400" />
              <p>Satellite uplink waiting for Google Maps API key configuration.</p>
            </div>
          )}
        </div>

        {/* Selectable Drop Zones List */}
        <div className="flex flex-col gap-2">
          {DROP_ZONE_LIST.map((zone) => {
            const active = zone.id === selectedDropZoneId;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onSelectDropZone(zone.id)}
                data-testid={`dropzone-card-${zone.id}`}
                className={`flex flex-1 flex-col justify-between border p-3 text-left transition-colors ${
                  active
                    ? 'border-amber-400 bg-[#17202e]/95 text-white'
                    : 'border-white/12 bg-[#0c1119]/92 text-stone-300 hover:border-white/35'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-amber-400">
                      {zone.sector}
                    </div>
                    <div className="font-display text-xl font-bold uppercase leading-tight text-white">
                      {zone.name}
                    </div>
                  </div>
                  {active && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center bg-amber-400 text-stone-950">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-stone-400">{zone.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
