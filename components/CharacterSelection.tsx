'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Shield, Zap, Crosshair, Cpu, Sparkles, Eye } from 'lucide-react';
import {
  EMOTE_LIST,
  EmoteId,
  IMPLANT_LIST,
  ImplantId,
  OPERATOR_LIST,
  OPERATOR_SKIN_LIST,
  OperatorId,
  OperatorSkinId,
  VISOR_TINT_LIST,
  VisorTintId,
} from '@/lib/world/types';

interface CharacterSelectionProps {
  selectedOperator: OperatorId;
  selectedSkin: OperatorSkinId;
  selectedImplant: ImplantId;
  selectedVisorTint: VisorTintId;
  activeEmote: EmoteId;
  onSelectOperator: (id: OperatorId) => void;
  onSelectSkin: (id: OperatorSkinId) => void;
  onSelectImplant: (id: ImplantId) => void;
  onSelectVisorTint: (id: VisorTintId) => void;
  onSelectEmote: (id: EmoteId) => void;
}

const ARCHETYPE_BADGE_COLORS: Record<OperatorId, string> = {
  kaelen: 'border-[#38bdf8]/60 text-[#7dd3fc] bg-[#0c2638]/75',
  drax: 'border-[#f97316]/60 text-[#fdba74] bg-[#36160a]/75',
  valkyra: 'border-[#f43f5e]/60 text-[#fda4af] bg-[#380e1b]/75',
  viktor: 'border-[#22d3ee]/60 text-[#67e8f9] bg-[#0a2b34]/75',
  aether: 'border-[#a855f7]/60 text-[#d8b4fe] bg-[#25113b]/75',
  nyx: 'border-[#10b981]/60 text-[#6ee7b7] bg-[#0a2e22]/75',
};

export function CharacterSelection({
  selectedOperator,
  selectedSkin,
  selectedImplant,
  selectedVisorTint,
  activeEmote,
  onSelectOperator,
  onSelectSkin,
  onSelectImplant,
  onSelectVisorTint,
  onSelectEmote,
}: CharacterSelectionProps) {
  const currentOp = OPERATOR_LIST.find((o) => o.id === selectedOperator) || OPERATOR_LIST[0];

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-3"
    >
      <div className="border-b border-white/15 pb-2.5">
        <div className="font-mono text-[10px] tracking-[0.24em] text-[#fde68a] uppercase">
          OPERATIVE VAULT · SCULPTED RIGS &amp; IMPLANTS
        </div>
        <h2 className="font-display text-3xl font-extrabold tracking-wider text-white uppercase">
          {currentOp.fullName}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase ${ARCHETYPE_BADGE_COLORS[currentOp.id]}`}
          >
            {currentOp.archetypeLabel}
          </span>
          <span className="font-mono text-[10px] text-slate-300/70 uppercase">
            {currentOp.callsign} · {currentOp.origin}
          </span>
        </div>
      </div>

      {/* 5 Unique Operative Roster */}
      <div className="grid grid-cols-1 gap-1.5">
        {OPERATOR_LIST.map((op) => {
          const active = op.id === selectedOperator;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => onSelectOperator(op.id)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-[#fde68a]/80 bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'border-white/12 bg-black/30 text-slate-200/80 hover:border-white/30 hover:bg-white/10 hover:text-white'
              }`}
            >
              <div>
                <div className="font-display text-lg font-bold tracking-wider uppercase leading-tight">
                  {op.firstName}
                </div>
                <div className="font-mono text-[10px] tracking-[0.1em] text-slate-300/65 uppercase">
                  {op.archetypeLabel}
                </div>
              </div>
              <div className="text-right">
                <div
                  className="font-mono text-[10px] font-semibold uppercase"
                  style={{ color: op.specialMove.colorHex }}
                >
                  {op.specialMove.name}
                </div>
                <div className="font-mono text-[9px] text-slate-300/50 uppercase">[Q] SPECIAL</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Signature Special Move & Stats Card */}
      <div className="rounded-xl border border-white/15 bg-black/35 p-3">
        <div className="flex items-center justify-between">
          <div
            className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] uppercase"
            style={{ color: currentOp.specialMove.colorHex }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>SPECIAL [Q]: {currentOp.specialMove.name}</span>
          </div>
          <span className="font-mono text-[10px] text-slate-300/60">{currentOp.specialMove.cooldown}s CD</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-200/80">{currentOp.specialMove.description}</p>

        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10px]">
          <div className="flex items-center justify-between text-slate-200/80">
            <span className="inline-flex items-center gap-1"><Shield className="h-3 w-3 text-[#f5b027]" /> ARMOR</span>
            <span className="font-bold text-white">{currentOp.stats.armor}</span>
          </div>
          <div className="flex items-center justify-between text-slate-200/80">
            <span className="inline-flex items-center gap-1"><Zap className="h-3 w-3 text-[#38bdf8]" /> MOBILITY</span>
            <span className="font-bold text-white">{currentOp.stats.mobility}</span>
          </div>
          <div className="flex items-center justify-between text-slate-200/80">
            <span className="inline-flex items-center gap-1"><Crosshair className="h-3 w-3 text-[#f43f5e]" /> PRECISION</span>
            <span className="font-bold text-white">{currentOp.stats.precision}</span>
          </div>
          <div className="flex items-center justify-between text-slate-200/80">
            <span className="inline-flex items-center gap-1"><Cpu className="h-3 w-3 text-[#a855f7]" /> TACTICS</span>
            <span className="font-bold text-white">{currentOp.stats.tactics}</span>
          </div>
        </div>
      </div>

      {/* Cybernetic Implants (Visibly Mounted on 3D Operative!) */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-cyan-200/80 uppercase">
          <Cpu className="h-3 w-3" />
          <span>CYBERNETIC IMPLANT</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {IMPLANT_LIST.map((imp) => {
            const active = imp.id === selectedImplant;
            return (
              <button
                key={imp.id}
                type="button"
                onClick={() => onSelectImplant(imp.id)}
                className={`rounded-xl border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-cyan-300/80 bg-cyan-400/18 text-white'
                    : 'border-white/12 bg-black/30 text-slate-200/75 hover:border-white/30'
                }`}
              >
                <div className="font-mono text-[10px] font-bold uppercase">{imp.name}</div>
                <div className="mt-0.5 text-[9px] text-cyan-200/80">{imp.bonusLabel}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tinted Ballistic Visor Selector */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] text-slate-200/70 uppercase">
          <Eye className="h-3 w-3" />
          <span>VISOR TINT</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {VISOR_TINT_LIST.map((vt) => {
            const active = vt.id === selectedVisorTint;
            return (
              <button
                key={vt.id}
                type="button"
                onClick={() => onSelectVisorTint(vt.id)}
                title={vt.name}
                className={`flex flex-col items-center gap-1 rounded-xl border px-1.5 py-1.5 font-mono text-[8px] uppercase transition ${
                  active
                    ? 'border-[#fde68a] bg-white/15 text-white'
                    : 'border-white/12 bg-black/30 text-slate-300/70 hover:border-white/30'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white/40"
                  style={{ backgroundColor: vt.tintHex }}
                />
                <span className="truncate w-full text-center">{vt.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Armor Kit Selector */}
      <div>
        <div className="mb-1.5 font-mono text-[10px] tracking-[0.2em] text-slate-200/65 uppercase">
          ARMOR FINISH
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {OPERATOR_SKIN_LIST.map((skin) => {
            const active = skin.id === selectedSkin;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => onSelectSkin(skin.id)}
                className={`rounded-xl border px-2 py-1.5 font-mono text-[10px] tracking-wider uppercase transition ${
                  active
                    ? 'border-[#fde68a]/80 bg-[#f5b027]/20 text-[#fef3c7]'
                    : 'border-white/12 bg-black/30 text-slate-200/75 hover:border-white/30'
                }`}
              >
                {skin.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Emote Preview */}
      <div>
        <div className="mb-1.5 font-mono text-[10px] tracking-[0.2em] text-slate-200/65 uppercase">
          LIVE EMOTE PREVIEW
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {EMOTE_LIST.map((em) => {
            const active = activeEmote === em.id;
            return (
              <button
                key={em.id}
                type="button"
                onClick={() => onSelectEmote(active ? 'none' : em.id)}
                className={`rounded-xl border px-2 py-1.5 font-mono text-[10px] uppercase transition ${
                  active
                    ? 'border-[#fde68a] bg-[#f5b027] text-[#090b0e] font-bold'
                    : 'border-white/12 bg-black/30 text-slate-200/75 hover:border-white/35'
                }`}
              >
                {em.name}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
