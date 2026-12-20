'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bike, Car, Coins, Crosshair, PawPrint, ShoppingCart, X } from 'lucide-react';
import {
  OPERATOR_SKIN_LIST,
  OperatorSkinId,
  PET_LIST,
  PetId,
  VEHICLE_LIST,
  VehicleId,
  WEAPON_SKIN_LIST,
  WeaponSkinId,
} from '@/lib/world/types';

export type StoreCategory = 'skins' | 'weapons' | 'pets' | 'vehicles';

interface StoreCartModalProps {
  open: boolean;
  panelClassName: string;
  credits: number;
  storeCategory: StoreCategory;
  storeNotice: string | null;
  operatorSkinId: OperatorSkinId;
  weaponSkinId: WeaponSkinId;
  petId: PetId;
  vehicleId: VehicleId;
  onClose: () => void;
  onCategoryChange: (cat: StoreCategory) => void;
  onPurchaseOrEquip: (label: string, cost: number, onEquip: () => void) => void;
  onOperatorSkinChange: (id: OperatorSkinId) => void;
  onWeaponSkinChange: (id: WeaponSkinId) => void;
  onPetChange: (id: PetId) => void;
  onVehicleChange: (id: VehicleId) => void;
}

export function StoreCartModal({
  open,
  panelClassName,
  credits,
  storeCategory,
  storeNotice,
  operatorSkinId,
  weaponSkinId,
  petId,
  vehicleId,
  onClose,
  onCategoryChange,
  onPurchaseOrEquip,
  onOperatorSkinChange,
  onWeaponSkinChange,
  onPetChange,
  onVehicleChange,
}: StoreCartModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Tactical Supply Store"
          data-testid="store-cart-modal"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className={`${panelClassName} max-h-[84vh] w-full max-w-xl flex flex-col overflow-hidden p-4 space-y-3`}
          >
            <div className="flex items-center justify-between border-b border-white/14 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#fde68a]/50 bg-[#f5b027]/18 text-[#fde68a]">
                  <ShoppingCart className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="font-mono text-[8px] tracking-[0.2em] text-[#fde68a] uppercase">
                    ARMORY SUPPLY
                  </div>
                  <h2 className="font-display text-2xl font-black tracking-wider text-white uppercase leading-none">
                    TACTICAL STORE
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-[#fde68a]/40 bg-black/45 px-2.5 py-1 font-mono text-[10px] font-bold text-[#fef3c7]">
                  <Coins className="h-3.5 w-3.5 text-[#fde68a]" />
                  <span>{credits.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  data-testid="close-cart-store-btn"
                  onClick={onClose}
                  aria-label="Close Store"
                  className="rounded-lg border border-white/18 bg-white/10 p-1.5 text-white hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-lg border border-white/12 bg-black/45 p-1">
              {(
                [
                  { id: 'skins', label: 'SKINS' },
                  { id: 'weapons', label: 'GUNS' },
                  { id: 'pets', label: 'PETS' },
                  { id: 'vehicles', label: 'RIDES' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  className={`rounded-md py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                    storeCategory === cat.id ? 'bg-[#f5b027] text-black' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {storeNotice && (
              <div className="rounded-lg border border-emerald-300/50 bg-emerald-500/18 px-3 py-1.5 font-mono text-[10px] font-bold text-emerald-100 uppercase">
                {storeNotice}
              </div>
            )}

            <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-2 pr-0.5">
              {storeCategory === 'skins' &&
                OPERATOR_SKIN_LIST.map((sk) => {
                  const equipped = sk.id === operatorSkinId;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => onPurchaseOrEquip(sk.name, 0, () => onOperatorSkinChange(sk.id))}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="h-3 w-3 rounded-full border border-white/40"
                          style={{ backgroundColor: sk.accentHex || '#f5b027' }}
                        />
                        <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                          {equipped ? 'EQUIPPED' : 'EQUIP'}
                        </span>
                      </div>
                      <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">
                        {sk.name}
                      </div>
                    </button>
                  );
                })}

              {storeCategory === 'weapons' &&
                WEAPON_SKIN_LIST.map((ws) => {
                  const equipped = ws.id === weaponSkinId;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => onPurchaseOrEquip(ws.name, 0, () => onWeaponSkinChange(ws.id))}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Crosshair className="h-3.5 w-3.5 text-cyan-300" />
                        <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                          {equipped ? 'EQUIPPED' : 'EQUIP'}
                        </span>
                      </div>
                      <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">
                        {ws.name}
                      </div>
                    </button>
                  );
                })}

              {storeCategory === 'pets' &&
                PET_LIST.filter((pt) => pt.id !== 'none').map((pt) => {
                  const equipped = pt.id === petId;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onPurchaseOrEquip(pt.name, 0, () => onPetChange(pt.id))}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <PawPrint className="h-3.5 w-3.5" style={{ color: pt.accentHex }} />
                        <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                          {equipped ? 'EQUIPPED' : 'EQUIP'}
                        </span>
                      </div>
                      <div>
                        <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">
                          {pt.name}
                        </div>
                        <div className="font-mono text-[7.5px] text-slate-300 uppercase">{pt.species}</div>
                      </div>
                    </button>
                  );
                })}

              {storeCategory === 'vehicles' &&
                VEHICLE_LIST.map((vh) => {
                  const equipped = vh.id === vehicleId;
                  return (
                    <button
                      key={vh.id}
                      type="button"
                      onClick={() => onPurchaseOrEquip(vh.name, 0, () => onVehicleChange(vh.id))}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        equipped ? 'border-[#fde68a] bg-[#f5b027]/16' : 'border-white/14 bg-black/45 hover:border-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        {vh.kind === 'bike' ? (
                          <Bike className="h-3.5 w-3.5 text-cyan-300" />
                        ) : (
                          <Car className="h-3.5 w-3.5 text-amber-300" />
                        )}
                        <span className="font-mono text-[8px] font-bold uppercase text-amber-200">
                          {equipped ? 'EQUIPPED' : 'EQUIP'}
                        </span>
                      </div>
                      <div>
                        <div className="font-display text-sm font-extrabold text-white uppercase leading-tight">
                          {vh.name}
                        </div>
                        <div className="font-mono text-[7.5px] text-slate-300 uppercase">
                          {Math.round(vh.maxSpeed * 3.6)} KM/H
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
