import {
  ARENA_HALF_WIDTH,
  ArenaId,
  CombatEvent,
  FIGHTERS,
  FighterId,
  FighterInput,
  FighterState,
  GRAVITY,
  JUMP_VELOCITY,
  MOVES,
  MatchState,
  MatchSummarySnapshot,
  MoveId,
} from './types';

const ROUND_DURATION = 99;
const PARRY_WINDOW = 0.18;
const DODGE_DURATION = 0.32;
const DODGE_INVULN = 0.2;
const DODGE_COST = 18;
const MIN_SEPARATION = 0.92;

export function createFighterState(
  id: FighterId,
  slot: 'p1' | 'p2',
  roundsWon = 0,
  damageDealt = 0,
  maxCombo = 0,
): FighterState {
  return {
    id,
    slot,
    x: slot === 'p1' ? -2.2 : 2.2,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    facing: slot === 'p1' ? 1 : -1,
    hp: 100,
    maxHp: 100,
    ghostHp: 100,
    stamina: 100,
    maxStamina: 100,
    adrenaline: 25,
    maxAdrenaline: 100,
    action: 'idle',
    actionTime: 0,
    moveId: null,
    moveHitApplied: false,
    comboChainStep: 0,
    comboBufferMove: null,
    blockTime: 0,
    parryFlashTimer: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    stunDuration: 0,
    distanceWalked: 0,
    footstepAccum: 0,
    telegraphActive: false,
    roundsWon,
    damageDealt,
    currentCombo: 0,
    maxCombo,
    comboDecayTimer: 0,
  };
}

export function createMatchState(
  p1Id: FighterId,
  p2Id: FighterId,
  arenaId: ArenaId,
): MatchState {
  return {
    p1: createFighterState(p1Id, 'p1'),
    p2: createFighterState(p2Id, 'p2'),
    arenaId,
    roundNumber: 1,
    roundsToWin: 2,
    roundTimer: ROUND_DURATION,
    phase: 'intro',
    phaseTimer: 1.05,
    hitstopTimer: 0,
    timeScale: 1,
    cameraTrauma: 0,
    cameraFocusMode: 'normal',
    winner: null,
    callout: {
      id: 1,
      text: 'ROUND 1',
      subtext: 'STAND READY',
      accent: 'steel',
      timer: 1.0,
    },
    calloutSeq: 1,
    events: [],
    elapsedMatchTime: 0,
  };
}

function setCallout(
  state: MatchState,
  text: string,
  subtext: string | undefined,
  accent: 'gold' | 'crimson' | 'steel',
  timer = 1.2,
) {
  state.calloutSeq += 1;
  state.callout = {
    id: state.calloutSeq,
    text,
    subtext,
    accent,
    timer,
  };
}

function emitEvent(
  state: MatchState,
  type: CombatEvent['type'],
  actor: 'p1' | 'p2',
  x: number,
  y: number,
  intensity = 1,
  damage?: number,
) {
  state.events.push({ type, actor, x, y, z: 0, intensity, damage });
}

function canAcceptAction(f: FighterState): boolean {
  return (
    f.action === 'idle' ||
    f.action === 'walk_fwd' ||
    f.action === 'walk_back' ||
    f.action === 'block'
  );
}

function startMove(state: MatchState, fighter: FighterState, moveId: MoveId): boolean {
  const spec = MOVES[moveId];
  if (moveId === 'finisher') {
    if (fighter.adrenaline < fighter.maxAdrenaline) return false;
    fighter.adrenaline = 0;
    state.cameraFocusMode = 'finisher';
    setCallout(state, 'IRON EXECUTION', FIGHTERS[fighter.id].fullName, 'gold', 0.95);
  } else if (fighter.stamina < spec.staminaCost * 0.65) {
    return false;
  } else {
    fighter.stamina = Math.max(0, fighter.stamina - spec.staminaCost);
  }

  fighter.action = 'attack';
  fighter.actionTime = 0;
  fighter.moveId = moveId;
  fighter.moveHitApplied = false;
  fighter.comboBufferMove = null;
  fighter.telegraphActive = spec.isHeavy;
  fighter.vx = fighter.facing * spec.lungeSpeed;

  if (moveId === 'jab1') fighter.comboChainStep = 1;
  else if (moveId === 'jab2') fighter.comboChainStep = 2;
  else if (moveId === 'hook') fighter.comboChainStep = 3;
  else fighter.comboChainStep = 0;

  if (spec.isHeavy) {
    emitEvent(state, 'telegraph', fighter.slot, fighter.x, fighter.y + 1.35, 0.9);
  } else {
    emitEvent(state, 'whoosh', fighter.slot, fighter.x, fighter.y + 1.35, 0.65);
  }
  return true;
}

function updateFighterPreHit(
  state: MatchState,
  fighter: FighterState,
  opponent: FighterState,
  input: FighterInput,
  simDt: number,
  canFight: boolean,
) {
  const profile = FIGHTERS[fighter.id];

  // Auto-face opponent when grounded and neutral
  if (
    fighter.y <= 0.01 &&
    (fighter.action === 'idle' ||
      fighter.action === 'walk_fwd' ||
      fighter.action === 'walk_back' ||
      fighter.action === 'block')
  ) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  // Timers
  fighter.invulnTimer = Math.max(0, fighter.invulnTimer - simDt);
  fighter.hitFlashTimer = Math.max(0, fighter.hitFlashTimer - simDt);
  fighter.parryFlashTimer = Math.max(0, fighter.parryFlashTimer - simDt);
  if (fighter.comboDecayTimer > 0) {
    fighter.comboDecayTimer = Math.max(0, fighter.comboDecayTimer - simDt);
    if (fighter.comboDecayTimer === 0) fighter.currentCombo = 0;
  }

  // Smooth ghost HP trail
  if (fighter.ghostHp > fighter.hp) {
    fighter.ghostHp = Math.max(fighter.hp, fighter.ghostHp - simDt * 24);
  } else {
    fighter.ghostHp = fighter.hp;
  }

  // Stamina regeneration when not attacking or dodging
  if (fighter.action !== 'attack' && fighter.action !== 'dodge') {
    const regenRate = fighter.action === 'block' ? 10 : 24;
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + regenRate * simDt);
  }

  fighter.actionTime += simDt;

  // Input buffering during active/recovery jab strings
  if (canFight && fighter.action === 'attack' && fighter.moveId) {
    const spec = MOVES[fighter.moveId];
    if (fighter.actionTime > spec.windup * 0.7) {
      if (input.jab) {
        if (fighter.moveId === 'jab1') fighter.comboBufferMove = 'jab2';
        else if (fighter.moveId === 'jab2') fighter.comboBufferMove = 'hook';
      } else if (input.kick && (fighter.moveId === 'jab1' || fighter.moveId === 'jab2')) {
        fighter.comboBufferMove = 'kick';
      }
    }
  }

  // State machine transitions
  if (fighter.action === 'ko' || fighter.action === 'victory') {
    fighter.vx *= Math.exp(-8 * simDt);
    fighter.telegraphActive = false;
  } else if (fighter.action === 'hitstun' || fighter.action === 'parried' || fighter.action === 'knockdown') {
    fighter.telegraphActive = false;
    fighter.vx *= Math.exp(-7 * simDt);
    if (fighter.actionTime >= fighter.stunDuration && fighter.y <= 0.01) {
      fighter.action = 'idle';
      fighter.actionTime = 0;
      fighter.stunDuration = 0;
    }
  } else if (fighter.action === 'dodge') {
    fighter.telegraphActive = false;
    fighter.vx *= Math.exp(-4.5 * simDt);
    if (fighter.actionTime >= DODGE_DURATION) {
      fighter.action = 'idle';
      fighter.actionTime = 0;
    }
  } else if (fighter.action === 'attack' && fighter.moveId) {
    const spec = MOVES[fighter.moveId];
    const totalDuration = spec.windup + spec.active + spec.recovery;
    fighter.vx *= Math.exp(-9 * simDt);

    // Emit whoosh at start of active window for heavy attacks
    if (spec.isHeavy && fighter.telegraphActive && fighter.actionTime >= spec.windup) {
      fighter.telegraphActive = false;
      emitEvent(state, 'whoosh', fighter.slot, fighter.x, fighter.y + 1.35, 1.0);
    }

    // Cancel into buffered combo string early in recovery
    if (
      fighter.comboBufferMove &&
      fighter.actionTime >= spec.windup + spec.active + spec.recovery * 0.25
    ) {
      const next = fighter.comboBufferMove;
      fighter.comboBufferMove = null;
      startMove(state, fighter, next);
    } else if (fighter.actionTime >= totalDuration) {
      if (fighter.moveId === 'finisher' && state.cameraFocusMode === 'finisher') {
        state.cameraFocusMode = 'normal';
      }
      fighter.action = 'idle';
      fighter.actionTime = 0;
      fighter.moveId = null;
      fighter.comboChainStep = 0;
      fighter.telegraphActive = false;
    }
  } else if (fighter.action === 'jump') {
    const airMoveSpeed = 3.2 * profile.modifiers.speedMult;
    if (canFight && input.moveX !== 0) {
      fighter.vx = input.moveX * airMoveSpeed;
    }
  } else if (canFight && canAcceptAction(fighter)) {
    // Handle one-shot combat triggers with priority
    if (input.finisher && fighter.adrenaline >= fighter.maxAdrenaline) {
      startMove(state, fighter, 'finisher');
    } else if (input.dodge && fighter.stamina >= DODGE_COST) {
      fighter.stamina -= DODGE_COST;
      fighter.action = 'dodge';
      fighter.actionTime = 0;
      fighter.invulnTimer = DODGE_INVULN;
      const dodgeDir = input.moveX !== 0 ? input.moveX : -fighter.facing;
      fighter.vx = dodgeDir * 8.6 * profile.modifiers.speedMult;
      emitEvent(state, 'dodge', fighter.slot, fighter.x, 0.2, 0.8);
    } else if (input.grapple) {
      startMove(state, fighter, 'grapple');
    } else if (input.heavy) {
      startMove(state, fighter, 'heavy');
    } else if (input.kick) {
      startMove(state, fighter, 'kick');
    } else if (input.jab) {
      startMove(state, fighter, 'jab1');
    } else if (input.jump && fighter.y <= 0.01) {
      fighter.action = 'jump';
      fighter.actionTime = 0;
      fighter.vy = JUMP_VELOCITY;
      fighter.vx = input.moveX * 3.8 * profile.modifiers.speedMult;
      emitEvent(state, 'jump', fighter.slot, fighter.x, 0.05, 0.6);
    } else if (input.block) {
      if (fighter.action !== 'block') {
        fighter.action = 'block';
        fighter.actionTime = 0;
        fighter.blockTime = 0;
      } else {
        fighter.blockTime += simDt;
      }
      fighter.vx *= Math.exp(-14 * simDt);
    } else if (input.moveX !== 0) {
      const movingForward = input.moveX === fighter.facing;
      const targetSpeed = (movingForward ? 4.35 : 3.45) * profile.modifiers.speedMult;
      const targetVx = input.moveX * targetSpeed;
      fighter.vx += (targetVx - fighter.vx) * (1 - Math.exp(-18 * simDt));
      fighter.action = movingForward ? 'walk_fwd' : 'walk_back';
    } else {
      fighter.vx *= Math.exp(-16 * simDt);
      if (fighter.action !== 'idle') {
        fighter.action = 'idle';
        fighter.actionTime = 0;
      }
    }
  } else {
    fighter.vx *= Math.exp(-14 * simDt);
    if (fighter.action !== 'idle' && fighter.y <= 0.01) {
      fighter.action = 'idle';
    }
  }

  // Integrate kinematics
  const prevX = fighter.x;
  fighter.x += fighter.vx * simDt;
  if (fighter.y > 0 || fighter.vy > 0) {
    fighter.vy += GRAVITY * simDt;
    fighter.y += fighter.vy * simDt;
    if (fighter.y <= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      if (fighter.action === 'jump') {
        fighter.action = 'idle';
        fighter.actionTime = 0;
        emitEvent(state, 'land', fighter.slot, fighter.x, 0, 0.7);
      }
    }
  }

  // Clamp inside arena perimeter
  fighter.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, fighter.x));

  // Gait-synced footstep tracking
  const dx = Math.abs(fighter.x - prevX);
  if (fighter.y <= 0.01 && dx > 0.001) {
    fighter.distanceWalked += dx;
    fighter.footstepAccum += dx;
    if (fighter.footstepAccum >= 0.85) {
      fighter.footstepAccum = 0;
      emitEvent(state, 'footstep', fighter.slot, fighter.x, 0, 0.5);
    }
  }
}

function resolveHitCheck(state: MatchState, attacker: FighterState, defender: FighterState) {
  if (attacker.action !== 'attack' || !attacker.moveId || attacker.moveHitApplied) return;
  const spec = MOVES[attacker.moveId];

  // Must be inside active frame window
  if (attacker.actionTime < spec.windup || attacker.actionTime > spec.windup + spec.active) {
    return;
  }

  // Invulnerable defender (e.g. dodge roll or already KO'd)
  if (defender.invulnTimer > 0 || defender.action === 'ko') return;

  const atkProfile = FIGHTERS[attacker.id];
  const defProfile = FIGHTERS[defender.id];

  // Must be facing defender and within strike reach
  const deltaX = defender.x - attacker.x;
  const inFront = deltaX * attacker.facing >= -0.35;
  const horizDist = Math.abs(deltaX);
  const vertDist = Math.abs(defender.y - attacker.y);
  const effectiveReach = spec.reach + atkProfile.modifiers.reachBonus;

  if (!inFront || horizDist > effectiveReach || vertDist > 1.35) return;

  attacker.moveHitApplied = true;
  const impactX = (attacker.x + defender.x) * 0.5;
  const impactY = Math.max(defender.y, attacker.y) + (attacker.moveId === 'kick' ? 1.25 : 1.42);

  // Check Block & Perfect Parry (unless attack is an unblockable grapple throw)
  if (!spec.unblockable && defender.action === 'block' && defender.facing !== attacker.facing) {
    if (defender.blockTime <= PARRY_WINDOW) {
      // PERFECT PARRY!
      defender.parryFlashTimer = 0.45;
      defender.adrenaline = Math.min(defender.maxAdrenaline, defender.adrenaline + 24);
      defender.stamina = Math.min(defender.maxStamina, defender.stamina + 20);
      attacker.action = 'parried';
      attacker.actionTime = 0;
      attacker.moveId = null;
      attacker.stunDuration = 0.58;
      attacker.vx = -attacker.facing * 4.5;
      attacker.telegraphActive = false;
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.068);
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.48);
      setCallout(state, 'PERFECT PARRY', FIGHTERS[defender.id].firstName.toUpperCase(), 'gold', 0.85);
      emitEvent(state, 'parry', defender.slot, impactX, impactY, 1.0);
      return;
    }

    // Standard Guard Block
    const chip = (spec.chipDamage * atkProfile.modifiers.damageMult) / defProfile.modifiers.guardMult;
    defender.hp = Math.max(1, defender.hp - chip); // Chip never KOs on regular block
    defender.stamina = Math.max(0, defender.stamina - spec.damage * 0.65);
    defender.vx = attacker.facing * spec.knockback * 0.48;
    defender.adrenaline = Math.min(defender.maxAdrenaline, defender.adrenaline + 6);
    attacker.adrenaline = Math.min(attacker.maxAdrenaline, attacker.adrenaline + spec.adrenalineGain * 0.45);
    state.hitstopTimer = Math.max(state.hitstopTimer, spec.hitstop * 0.6);
    state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.22);
    emitEvent(state, 'block', defender.slot, impactX, impactY, 0.8, chip);
    return;
  }

  // Clean Hit! Apply counter-hit bonus if defender was winding up an attack
  const isCounter = defender.action === 'attack' && defender.actionTime < 0.28;
  const counterMult = isCounter ? 1.2 : 1.0;
  const finalDamage = Math.round(spec.damage * atkProfile.modifiers.damageMult * counterMult);

  defender.hp = Math.max(0, defender.hp - finalDamage);
  defender.hitFlashTimer = spec.isHeavy ? 0.09 : 0.055;
  defender.vx = attacker.facing * spec.knockback;
  if (spec.lift > 0) {
    defender.vy = Math.max(defender.vy, spec.lift);
  }
  defender.telegraphActive = false;
  defender.moveId = null;

  attacker.damageDealt += finalDamage;
  attacker.currentCombo += 1;
  attacker.maxCombo = Math.max(attacker.maxCombo, attacker.currentCombo);
  attacker.comboDecayTimer = 2.1;
  attacker.adrenaline = Math.min(attacker.maxAdrenaline, attacker.adrenaline + spec.adrenalineGain);
  defender.adrenaline = Math.min(defender.maxAdrenaline, defender.adrenaline + Math.round(finalDamage * 0.55));

  if (isCounter) {
    setCallout(state, 'COUNTER', `${finalDamage} DMG`, 'gold', 0.7);
  } else if (attacker.moveId === 'grapple') {
    setCallout(state, 'CLINCH THROW', 'GUARD BROKEN', 'crimson', 0.85);
  }

  // Hitstop & camera trauma scaled to strike weight
  state.hitstopTimer = Math.max(state.hitstopTimer, spec.hitstop);
  state.cameraTrauma = Math.min(
    1,
    state.cameraTrauma + (attacker.moveId === 'finisher' ? 0.85 : spec.isHeavy ? 0.55 : 0.26),
  );

  // Check KO vs hitstun/knockdown
  if (defender.hp <= 0) {
    defender.action = 'ko';
    defender.actionTime = 0;
    defender.vx = attacker.facing * Math.max(6.2, spec.knockback * 1.1);
    defender.vy = Math.max(3.4, spec.lift);
    state.phase = 'round_ko';
    state.phaseTimer = 1.45;
    state.timeScale = 0.28;
    state.cameraFocusMode = 'ko';
    state.hitstopTimer = 0.11;
    state.cameraTrauma = 1.0;
    setCallout(state, 'KNOCKOUT', FIGHTERS[attacker.id].fullName.toUpperCase(), 'crimson', 1.4);
    emitEvent(state, 'ko', attacker.slot, impactX, impactY, 1.3, finalDamage);
  } else {
    defender.action = spec.lift >= 2.2 ? 'knockdown' : 'hitstun';
    defender.actionTime = 0;
    defender.stunDuration = spec.stun;
    const hitEventType: CombatEvent['type'] =
      attacker.moveId === 'finisher'
        ? 'hit_finisher'
        : attacker.moveId === 'grapple'
          ? 'grapple'
          : spec.isHeavy
            ? 'hit_heavy'
            : 'hit_light';
    emitEvent(state, hitEventType, attacker.slot, impactX, impactY, spec.isHeavy ? 1.1 : 0.7, finalDamage);
  }
}

function resolveBodyPushbox(p1: FighterState, p2: FighterState) {
  if (p1.action === 'ko' || p2.action === 'ko') return;
  const dy = Math.abs(p1.y - p2.y);
  if (dy > 1.2) return;
  const dx = p2.x - p1.x;
  const dist = Math.abs(dx);
  if (dist < MIN_SEPARATION) {
    const push = (MIN_SEPARATION - dist) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    p1.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, p1.x - dir * push));
    p2.x = Math.max(-ARENA_HALF_WIDTH, Math.min(ARENA_HALF_WIDTH, p2.x + dir * push));
  }
}

function concludeRound(state: MatchState) {
  let roundWinner: 'p1' | 'p2' | 'draw' = 'draw';
  if (state.p1.hp > state.p2.hp) roundWinner = 'p1';
  else if (state.p2.hp > state.p1.hp) roundWinner = 'p2';

  if (roundWinner === 'p1') {
    state.p1.roundsWon += 1;
    state.p1.action = 'victory';
    state.p1.actionTime = 0;
  } else if (roundWinner === 'p2') {
    state.p2.roundsWon += 1;
    state.p2.action = 'victory';
    state.p2.actionTime = 0;
  }

  state.timeScale = 1;
  state.cameraFocusMode = 'normal';

  if (state.p1.roundsWon >= state.roundsToWin || state.p2.roundsWon >= state.roundsToWin) {
    state.phase = 'match_over';
    state.winner = state.p1.roundsWon >= state.roundsToWin ? 'p1' : 'p2';
    const winnerProfile = FIGHTERS[state.winner === 'p1' ? state.p1.id : state.p2.id];
    setCallout(
      state,
      state.winner === 'p1' ? 'VICTORY' : 'DEFEAT',
      `${winnerProfile.fullName.toUpperCase()} WINS`,
      state.winner === 'p1' ? 'gold' : 'crimson',
      2.5,
    );
    emitEvent(state, 'match_end', state.winner, 0, 1.5, 1.2);
  } else {
    state.phase = 'round_end';
    state.phaseTimer = 1.6;
    const label =
      roundWinner === 'p1'
        ? `${FIGHTERS[state.p1.id].firstName.toUpperCase()} TAKES ROUND ${state.roundNumber}`
        : roundWinner === 'p2'
          ? `${FIGHTERS[state.p2.id].firstName.toUpperCase()} TAKES ROUND ${state.roundNumber}`
          : 'DOUBLE STANDOFF';
    setCallout(state, label, 'PREPARE FOR NEXT ROUND', 'steel', 1.5);
    emitEvent(state, 'round_end', roundWinner === 'p2' ? 'p2' : 'p1', 0, 1.5, 0.9);
  }
}

export function startNextRound(state: MatchState) {
  state.roundNumber += 1;
  const p1 = createFighterState(
    state.p1.id,
    'p1',
    state.p1.roundsWon,
    state.p1.damageDealt,
    state.p1.maxCombo,
  );
  const p2 = createFighterState(
    state.p2.id,
    'p2',
    state.p2.roundsWon,
    state.p2.damageDealt,
    state.p2.maxCombo,
  );
  // Carry over partial adrenaline between rounds for dramatic momentum
  p1.adrenaline = Math.min(60, Math.max(25, Math.round(state.p1.adrenaline * 0.5)));
  p2.adrenaline = Math.min(60, Math.max(25, Math.round(state.p2.adrenaline * 0.5)));

  state.p1 = p1;
  state.p2 = p2;
  state.roundTimer = ROUND_DURATION;
  state.phase = 'intro';
  state.phaseTimer = 1.45;
  state.timeScale = 1;
  state.cameraFocusMode = 'normal';
  setCallout(state, `ROUND ${state.roundNumber}`, 'STAND READY', 'steel', 1.35);
}

export function stepCombat(
  state: MatchState,
  p1Input: FighterInput,
  p2Input: FighterInput,
  rawDt: number,
): CombatEvent[] {
  const dt = Math.max(0, Math.min(rawDt, 0.05));
  state.events = [];

  // Decay camera trauma & callout timer in real dt
  state.cameraTrauma = Math.max(0, state.cameraTrauma - dt * 1.9);
  if (state.callout) {
    state.callout.timer -= dt;
    if (state.callout.timer <= 0) state.callout = null;
  }

  // Hitstop freezes physics while keeping hit flashes and rendering crisp
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return state.events;
  }

  const simDt = dt * state.timeScale;

  if (state.phase === 'intro') {
    state.phaseTimer -= dt;
    updateFighterPreHit(state, state.p1, state.p2, p1Input, simDt, false);
    updateFighterPreHit(state, state.p2, state.p1, p2Input, simDt, false);
    if (state.phaseTimer <= 0) {
      state.phase = 'fighting';
      setCallout(state, 'FIGHT', undefined, 'gold', 0.85);
      emitEvent(state, 'round_start', 'p1', 0, 1.5, 1);
    }
    return state.events;
  }

  if (state.phase === 'round_ko') {
    state.phaseTimer -= dt;
    updateFighterPreHit(state, state.p1, state.p2, p1Input, simDt, false);
    updateFighterPreHit(state, state.p2, state.p1, p2Input, simDt, false);
    if (state.phaseTimer <= 0) {
      concludeRound(state);
    }
    return state.events;
  }

  if (state.phase === 'round_end') {
    state.phaseTimer -= dt;
    updateFighterPreHit(state, state.p1, state.p2, p1Input, simDt, false);
    updateFighterPreHit(state, state.p2, state.p1, p2Input, simDt, false);
    if (state.phaseTimer <= 0) {
      startNextRound(state);
    }
    return state.events;
  }

  if (state.phase === 'match_over') {
    updateFighterPreHit(state, state.p1, state.p2, p1Input, simDt, false);
    updateFighterPreHit(state, state.p2, state.p1, p2Input, simDt, false);
    return state.events;
  }

  // Active Fighting Phase
  state.elapsedMatchTime += dt;
  state.roundTimer = Math.max(0, state.roundTimer - dt);

  updateFighterPreHit(state, state.p1, state.p2, p1Input, simDt, true);
  updateFighterPreHit(state, state.p2, state.p1, p2Input, simDt, true);
  resolveBodyPushbox(state.p1, state.p2);

  resolveHitCheck(state, state.p1, state.p2);
  if (state.phase === 'fighting') {
    resolveHitCheck(state, state.p2, state.p1);
  }

  if (state.phase === 'fighting' && state.roundTimer <= 0) {
    setCallout(state, 'TIME OVER', 'DECISION BY HEALTH', 'steel', 1.2);
    concludeRound(state);
  }

  return state.events;
}

export function buildMatchSummary(state: MatchState): MatchSummarySnapshot {
  return {
    winner: state.winner ?? (state.p1.hp >= state.p2.hp ? 'p1' : 'p2'),
    p1Name: FIGHTERS[state.p1.id].fullName,
    p2Name: FIGHTERS[state.p2.id].fullName,
    p1Rounds: state.p1.roundsWon,
    p2Rounds: state.p2.roundsWon,
    p1DamageDealt: Math.round(state.p1.damageDealt),
    p1MaxCombo: state.p1.maxCombo,
    p2HpRemaining: Math.round(state.p2.hp),
    elapsedSeconds: Math.round(state.elapsedMatchTime),
  };
}
