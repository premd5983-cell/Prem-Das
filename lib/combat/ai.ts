import {
  ARENA_HALF_WIDTH,
  FIGHTERS,
  FighterInput,
  FighterState,
  createEmptyInput,
} from './types';

export interface AiMemory {
  decisionTimer: number;
  guardHoldTimer: number;
  retreatTimer: number;
  preferredRange: number;
  aggression: number;
  seed: number;
  queuedFollowup: 'none' | 'jab' | 'kick' | 'heavy' | 'grapple';
  followupTimer: number;
}

export function createAiMemory(seed = 1337): AiMemory {
  return {
    decisionTimer: 0.35,
    guardHoldTimer: 0,
    retreatTimer: 0,
    preferredRange: 1.8,
    aggression: 0.55,
    seed,
    queuedFollowup: 'none',
    followupTimer: 0,
  };
}

function nextRand(memory: AiMemory): number {
  // Linear congruential generator for deterministic testable AI behavior
  memory.seed = (memory.seed * 1664525 + 1013904223) >>> 0;
  return memory.seed / 0xffffffff;
}

/**
 * Computes AI fighter input using three genuinely distinct martial-arts policies:
 * - 'brawler' (Marcus): forward pressure, multi-hit boxing combos, heavy guard-breakers
 * - 'kickboxer' (Elena): mid-range kick spacing, evasive back-slips, whiff punishes
 * - 'grappler' (Viktor): tight defensive guard, parry timing, close-range unblockable throws
 */
export function computeAiInput(
  ai: FighterState,
  opponent: FighterState,
  roundNumber: number,
  elapsedMatchTime: number,
  dt: number,
  memory: AiMemory,
): FighterInput {
  const input = createEmptyInput();
  const profile = FIGHTERS[ai.id];
  const dist = Math.abs(opponent.x - ai.x);
  const towardDir: -1 | 1 = opponent.x >= ai.x ? 1 : -1;
  const awayDir: -1 | 1 = towardDir === 1 ? -1 : 1;

  // Approachable opening 6s, then multi-knob ramp across rounds & elapsed time
  const roundBoost = Math.min(0.32, (roundNumber - 1) * 0.14);
  const timeBoost = elapsedMatchTime < 5 ? -0.18 : Math.min(0.18, (elapsedMatchTime - 5) * 0.008);
  const reactionFactor = Math.max(0.28, Math.min(0.92, 0.52 + roundBoost + timeBoost));

  memory.decisionTimer -= dt;
  memory.guardHoldTimer = Math.max(0, memory.guardHoldTimer - dt);
  memory.retreatTimer = Math.max(0, memory.retreatTimer - dt);

  // Execute queued combo follow-up if ready
  if (memory.queuedFollowup !== 'none') {
    memory.followupTimer -= dt;
    if (memory.followupTimer <= 0) {
      const nextMove = memory.queuedFollowup;
      memory.queuedFollowup = 'none';
      if (nextMove === 'jab') input.jab = true;
      else if (nextMove === 'kick') input.kick = true;
      else if (nextMove === 'heavy') input.heavy = true;
      else if (nextMove === 'grapple') input.grapple = true;
      return input;
    }
  }

  // Threat detection: opponent is attacking within danger zone
  const oppAttacking = opponent.action === 'attack' && dist < 2.65;
  if (oppAttacking && memory.guardHoldTimer <= 0 && memory.decisionTimer <= 0.14) {
    const roll = nextRand(memory);
    if (profile.aiStyle === 'kickboxer' && dist < 1.9 && ai.stamina > 28 && roll < reactionFactor * 0.55) {
      input.moveX = awayDir;
      input.dodge = true;
      memory.retreatTimer = 0.35;
      memory.decisionTimer = 0.28;
      return input;
    }
    const guardChance =
      profile.aiStyle === 'grappler'
        ? reactionFactor * 0.82
        : profile.aiStyle === 'brawler'
          ? reactionFactor * 0.45
          : reactionFactor * 0.55;
    if (roll < guardChance) {
      memory.guardHoldTimer = 0.32 + nextRand(memory) * 0.24;
    }
  }

  if (memory.guardHoldTimer > 0) {
    input.block = true;
    // Viktor counter-grapples right after blocking close strikes
    if (profile.aiStyle === 'grappler' && dist < 1.55 && opponent.action === 'attack' && opponent.actionTime > 0.24) {
      memory.guardHoldTimer = 0;
      input.block = false;
      input.grapple = true;
      memory.decisionTimer = 0.45;
    }
    return input;
  }

  // Finisher check when adrenaline is full and opponent is within lunge reach
  if (ai.adrenaline >= ai.maxAdrenaline && dist < 2.6 && memory.decisionTimer <= 0) {
    if (nextRand(memory) < 0.45 + roundBoost) {
      input.finisher = true;
      memory.decisionTimer = 0.7;
      return input;
    }
  }

  // Style-specific movement & attack decisions
  if (profile.aiStyle === 'brawler') {
    // MARCUS: Heavy forward pressure & boxing combo chains
    const idealDist = 1.65;
    if (dist > idealDist + 0.15) {
      input.moveX = towardDir;
    } else if (memory.retreatTimer > 0 && Math.abs(ai.x) < ARENA_HALF_WIDTH - 1.2) {
      input.moveX = awayDir;
    }

    if (memory.decisionTimer <= 0) {
      const r = nextRand(memory);
      if (dist <= 1.85) {
        if (opponent.action === 'block' && r < 0.45) {
          input.heavy = true;
          memory.decisionTimer = 0.52;
        } else if (r < 0.58) {
          input.jab = true;
          memory.queuedFollowup = r < 0.3 ? 'jab' : 'heavy';
          memory.followupTimer = 0.2;
          memory.decisionTimer = 0.48;
        } else if (r < 0.82) {
          input.heavy = true;
          memory.decisionTimer = 0.6;
        } else {
          input.grapple = dist < 1.48;
          if (!input.grapple) input.kick = true;
          memory.decisionTimer = 0.5;
        }
      } else if (dist <= 2.35 && r < 0.38) {
        input.kick = true;
        memory.decisionTimer = 0.48;
      } else {
        memory.decisionTimer = 0.24;
      }
    }
  } else if (profile.aiStyle === 'kickboxer') {
    // ELENA: Crisp mid-range kick spacing, fast pokes, evasive footwork
    const minZone = 1.75;
    const maxZone = 2.45;

    if (dist > maxZone) {
      input.moveX = towardDir;
    } else if (dist < minZone && Math.abs(ai.x) < ARENA_HALF_WIDTH - 1.4) {
      input.moveX = awayDir;
    } else if (memory.retreatTimer > 0) {
      input.moveX = awayDir;
    }

    if (memory.decisionTimer <= 0) {
      const r = nextRand(memory);
      if (dist >= 1.65 && dist <= 2.48 && r < 0.56) {
        input.kick = true;
        memory.decisionTimer = 0.44;
      } else if (dist < 1.85) {
        if (r < 0.48) {
          input.jab = true;
          memory.queuedFollowup = 'kick';
          memory.followupTimer = 0.19;
          memory.decisionTimer = 0.46;
        } else if (r < 0.78 && ai.stamina > 26) {
          input.moveX = awayDir;
          input.dodge = true;
          memory.decisionTimer = 0.36;
        } else {
          input.kick = true;
          memory.decisionTimer = 0.45;
        }
      } else {
        memory.decisionTimer = 0.22;
      }
    }
  } else {
    // VIKTOR: Methodical stalker, strong guard, punishing close-range clinches
    const idealDist = 1.45;
    if (dist > idealDist + 0.35) {
      input.moveX = towardDir;
    } else if (memory.retreatTimer > 0 && Math.abs(ai.x) < ARENA_HALF_WIDTH - 1.2) {
      input.moveX = awayDir;
    }

    if (memory.decisionTimer <= 0) {
      const r = nextRand(memory);
      if (dist <= 1.52 && (opponent.action === 'block' || r < 0.46)) {
        input.grapple = true;
        memory.decisionTimer = 0.56;
      } else if (dist <= 1.95) {
        if (r < 0.5) {
          input.jab = true;
          memory.queuedFollowup = 'jab';
          memory.followupTimer = 0.22;
          memory.decisionTimer = 0.48;
        } else if (r < 0.78) {
          input.heavy = true;
          memory.decisionTimer = 0.58;
        } else {
          memory.guardHoldTimer = 0.45;
          memory.decisionTimer = 0.42;
        }
      } else if (dist <= 2.3 && r < 0.34) {
        input.kick = true;
        memory.decisionTimer = 0.5;
      } else {
        memory.decisionTimer = 0.26;
      }
    }
  }

  return input;
}
