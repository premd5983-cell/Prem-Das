import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { triggerJumpFromPlane, switchPlayerWeapon, triggerPlayerEmote } from '@/lib/world/physics';
import { WEAPON_LIST, type AppFlowState, type GameSettings, type WorldSimState } from '@/lib/world/types';
import type { TacticalAudioEngine } from '@/lib/audio/tacticalAudio';

export interface ShellKeybindingDeps {
  flowRef: MutableRefObject<AppFlowState>;
  modalOpenRef: MutableRefObject<boolean>;
  simRef: MutableRefObject<WorldSimState | null>;
  audioRef: MutableRefObject<TacticalAudioEngine | null>;
  keysRef: MutableRefObject<Set<string>>;
  crouchToggleRef: MutableRefObject<boolean>;
  proneToggleRef: MutableRefObject<boolean>;
  sprintToggleRef: MutableRefObject<boolean>;
  pendingOnceRef: MutableRefObject<{
    jump: boolean;
    fireJustPressed: boolean;
    cycleZoom: boolean;
    reload: boolean;
    interact: boolean;
    pickup: boolean;
    ping: boolean;
    special: boolean;
    throwGrenade: boolean;
    useBooster: boolean;
    melee: boolean;
    horn: boolean;
    toggleLights: boolean;
  }>;
  setMuted: Dispatch<SetStateAction<boolean>>;
  setMapModalOpen: Dispatch<SetStateAction<boolean>>;
  setScoreboardOpen: Dispatch<SetStateAction<boolean>>;
  setBagModalOpen: Dispatch<SetStateAction<boolean>>;
  setEmoteWheelOpen: Dispatch<SetStateAction<boolean>>;
  setMobileSprinting: Dispatch<SetStateAction<boolean>>;
  setFlowState: Dispatch<SetStateAction<AppFlowState>>;
  setSettings: Dispatch<SetStateAction<GameSettings>>;
}

export function createShellKeyHandlers(deps: ShellKeybindingDeps) {
  const {
    flowRef,
    modalOpenRef,
    simRef,
    audioRef,
    keysRef,
    crouchToggleRef,
    proneToggleRef,
    sprintToggleRef,
    pendingOnceRef,
    setMuted,
    setMapModalOpen,
    setScoreboardOpen,
    setBagModalOpen,
    setEmoteWheelOpen,
    setMobileSprinting,
    setFlowState,
    setSettings,
  } = deps;

  const closeAllExcept = (
    target: 'map' | 'scoreboard' | 'bag' | 'emote',
    setter: Dispatch<SetStateAction<boolean>>,
  ) => {
    setter((prev) => {
      const next = !prev;
      if (next) {
        if (target !== 'map') setMapModalOpen(false);
        if (target !== 'scoreboard') setScoreboardOpen(false);
        if (target !== 'bag') setBagModalOpen(false);
        if (target !== 'emote') setEmoteWheelOpen(false);
        if (document.pointerLockElement) document.exitPointerLock();
      }
      return next;
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }

    if (e.code === 'KeyN') {
      setMuted((prev) => {
        const next = !prev;
        audioRef.current?.setMuted(next);
        return next;
      });
      return;
    }

    if (flowRef.current !== 'playing') return;

    if (e.code === 'KeyM') {
      e.preventDefault();
      closeAllExcept('map', setMapModalOpen);
      return;
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      closeAllExcept('scoreboard', setScoreboardOpen);
      return;
    }
    if (e.code === 'KeyB' || e.code === 'KeyI') {
      e.preventDefault();
      closeAllExcept('bag', setBagModalOpen);
      return;
    }
    if (e.code === 'KeyT') {
      e.preventDefault();
      closeAllExcept('emote', setEmoteWheelOpen);
      return;
    }
    if (e.code === 'Escape') {
      if (modalOpenRef.current) {
        setMapModalOpen(false);
        setBagModalOpen(false);
        setEmoteWheelOpen(false);
        setScoreboardOpen(false);
        return;
      }
      sprintToggleRef.current = false;
      setMobileSprinting(false);
      setFlowState('paused');
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }

    if (modalOpenRef.current) return;

    const wasShift = keysRef.current.has('ShiftLeft') || keysRef.current.has('ShiftRight');
    keysRef.current.add(e.code);
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !wasShift && !sprintToggleRef.current) {
      setMobileSprinting(true);
    }

    const sim = simRef.current;
    if (e.code === 'Space') {
      pendingOnceRef.current.jump = true;
      proneToggleRef.current = false;
    } else if (e.code === 'KeyR') {
      pendingOnceRef.current.reload = true;
    } else if (e.code === 'KeyE') {
      pendingOnceRef.current.interact = true;
    } else if (e.code === 'KeyF') {
      if (sim && sim.player.phase === 'plane') {
        triggerJumpFromPlane(sim);
      } else {
        pendingOnceRef.current.pickup = true;
      }
    } else if (e.code === 'KeyP') {
      pendingOnceRef.current.ping = true;
    } else if (e.code === 'KeyV') {
      setSettings((prev) => ({
        ...prev,
        cameraMode: prev.cameraMode === 'tpp' ? 'fpp' : 'tpp',
      }));
    } else if (e.code === 'KeyK') {
      pendingOnceRef.current.melee = true;
    } else if (e.code === 'KeyQ') {
      pendingOnceRef.current.special = true;
    } else if (e.code === 'KeyG') {
      pendingOnceRef.current.throwGrenade = true;
    } else if (e.code === 'KeyX') {
      pendingOnceRef.current.useBooster = true;
    } else if (e.code === 'KeyZ') {
      proneToggleRef.current = !proneToggleRef.current;
      if (proneToggleRef.current) crouchToggleRef.current = false;
    } else if (e.code === 'KeyH') {
      pendingOnceRef.current.horn = true;
    } else if (e.code === 'KeyL') {
      pendingOnceRef.current.toggleLights = true;
    } else if (e.code === 'Digit1' && sim) {
      switchPlayerWeapon(sim, WEAPON_LIST[0].id);
    } else if (e.code === 'Digit2' && sim) {
      switchPlayerWeapon(sim, WEAPON_LIST[1].id);
    } else if (e.code === 'Digit3' && sim) {
      switchPlayerWeapon(sim, WEAPON_LIST[2].id);
    } else if (e.code === 'Digit4' && sim) {
      switchPlayerWeapon(sim, WEAPON_LIST[3].id);
    } else if (e.code === 'Digit5' && sim) {
      switchPlayerWeapon(sim, WEAPON_LIST[4].id);
    } else if (e.code === 'Digit7' && sim) {
      triggerPlayerEmote(sim, 'victory');
    } else if (e.code === 'Digit8' && sim) {
      triggerPlayerEmote(sim, 'celebrate');
    } else if (e.code === 'Digit9' && sim) {
      triggerPlayerEmote(sim, 'dance');
    } else if (e.code === 'Digit0' && sim) {
      triggerPlayerEmote(sim, 'sigma');
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keysRef.current.delete(e.code);
    if (
      (e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
      !keysRef.current.has('ShiftLeft') &&
      !keysRef.current.has('ShiftRight') &&
      !sprintToggleRef.current
    ) {
      setMobileSprinting(false);
    }
  };

  return { onKeyDown, onKeyUp };
}
