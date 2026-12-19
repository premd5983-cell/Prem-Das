import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatchState, stepCombat } from './engine';
import { computeAiInput, createAiMemory } from './ai';
import { createEmptyInput } from './types';

function advanceIntoFighting(state: ReturnType<typeof createMatchState>) {
  const empty = createEmptyInput();
  for (let i = 0; i < 40; i++) {
    stepCombat(state, empty, empty, 0.05);
  }
  assert.equal(state.phase, 'fighting');
}

test('match boots in intro and transitions cleanly to fighting', () => {
  const state = createMatchState('marcus', 'elena', 'helipad');
  assert.equal(state.phase, 'intro');
  assert.equal(state.roundNumber, 1);
  assert.equal(state.p1.hp, 100);
  assert.equal(state.p2.hp, 100);

  advanceIntoFighting(state);
  assert.equal(state.phase, 'fighting');
});

test('forward movement closes distance and respects pushbox separation', () => {
  const state = createMatchState('marcus', 'viktor', 'helipad');
  advanceIntoFighting(state);

  const initialX = state.p1.x;
  const moveRight = { ...createEmptyInput(), moveX: 1 as const };
  const idle = createEmptyInput();

  for (let i = 0; i < 45; i++) {
    stepCombat(state, moveRight, idle, 0.04);
  }

  assert.ok(state.p1.x > initialX + 1.5, 'P1 should advance rightward');
  assert.ok(Math.abs(state.p2.x - state.p1.x) >= 0.88, 'Fighters should not clip through each other');
});

test('jab strike deals damage, adds hitstop, and increments combo counter', () => {
  const state = createMatchState('marcus', 'elena', 'helipad');
  advanceIntoFighting(state);

  // Place within jab reach
  state.p1.x = -0.7;
  state.p2.x = 0.7;

  const jabInput = { ...createEmptyInput(), jab: true };
  const idle = createEmptyInput();

  stepCombat(state, jabInput, idle, 0.02);
  assert.equal(state.p1.action, 'attack');
  assert.equal(state.p1.moveId, 'jab1');

  let hitOccurred = false;
  for (let i = 0; i < 15; i++) {
    const events = stepCombat(state, idle, idle, 0.02);
    if (events.some((e) => e.type === 'hit_light')) hitOccurred = true;
  }

  assert.equal(hitOccurred, true, 'Jab should connect during active frames');
  assert.ok(state.p2.hp < 100, 'Opponent HP should decrease on clean jab');
  assert.equal(state.p1.currentCombo, 1);
});

test('perfect parry staggers attacker and avoids damage', () => {
  const state = createMatchState('marcus', 'viktor', 'dockyard');
  advanceIntoFighting(state);

  state.p1.x = -0.8;
  state.p2.x = 0.8;

  const idle = createEmptyInput();
  const blockInput = { ...createEmptyInput(), block: true };

  // P1 throws jab, P2 begins blocking just before impact (inside 0.18s parry window)
  stepCombat(state, { ...idle, jab: true }, idle, 0.02);
  stepCombat(state, idle, idle, 0.04);

  let parried = false;
  for (let i = 0; i < 10; i++) {
    const events = stepCombat(state, idle, blockInput, 0.02);
    if (events.some((e) => e.type === 'parry')) parried = true;
  }

  assert.equal(parried, true, 'Timed guard should trigger Perfect Parry');
  assert.equal(state.p2.hp, 100, 'Perfect Parry takes zero damage');
  assert.equal(state.p1.action, 'parried', 'Attacker should enter parried stagger state');
});

test('clinch grapple beats blocking opponent', () => {
  const state = createMatchState('viktor', 'marcus', 'foundry');
  advanceIntoFighting(state);

  state.p1.x = -0.6;
  state.p2.x = 0.6;

  const idle = createEmptyInput();
  const blockInput = { ...createEmptyInput(), block: true };

  // Hold block long enough to pass parry window
  for (let i = 0; i < 10; i++) {
    stepCombat(state, idle, blockInput, 0.03);
  }

  stepCombat(state, { ...idle, grapple: true }, blockInput, 0.02);
  let thrown = false;
  for (let i = 0; i < 16; i++) {
    const events = stepCombat(state, idle, blockInput, 0.02);
    if (events.some((e) => e.type === 'grapple')) thrown = true;
  }

  assert.equal(thrown, true, 'Grapple should break through standing guard');
  assert.ok(state.p2.hp <= 85, 'Grapple should deal full unblocked throw damage');
});

test('KO triggers slow-motion beat and best-of-3 match concludes cleanly', () => {
  const state = createMatchState('marcus', 'elena', 'helipad');
  advanceIntoFighting(state);

  state.p1.roundsWon = 1;
  state.p1.x = -0.7;
  state.p2.x = 0.7;
  state.p2.hp = 8;

  const idle = createEmptyInput();
  stepCombat(state, { ...idle, heavy: true }, idle, 0.02);

  let sawKo = false;
  for (let i = 0; i < 100; i++) {
    const events = stepCombat(state, idle, idle, 0.03);
    if (events.some((e) => e.type === 'ko')) sawKo = true;
    if (state.phase === 'match_over') break;
  }

  assert.equal(sawKo, true, 'Lethal strike should emit KO event');
  assert.equal(state.phase, 'match_over', 'Winning 2 rounds should end the match');
  assert.equal(state.winner, 'p1');
});

test('three AI archetypes exhibit distinct spacing and combat policies', () => {
  const idle = createEmptyInput();
  const simulateStyle = (fighterId: 'marcus' | 'elena' | 'viktor') => {
    const state = createMatchState('marcus', fighterId, 'helipad');
    advanceIntoFighting(state);
    state.p1.x = -0.75;
    state.p2.x = 0.75;
    const mem = createAiMemory(42);
    let retreatedSteps = 0;
    let grappleAttempts = 0;
    let kickAttempts = 0;
    for (let i = 0; i < 60; i++) {
      const p1In = i % 15 < 8 ? { ...idle, block: true } : idle;
      const aiIn = computeAiInput(state.p2, state.p1, 2, 12, 0.04, mem);
      if (aiIn.moveX === 1) retreatedSteps++;
      if (aiIn.grapple) grappleAttempts++;
      if (aiIn.kick) kickAttempts++;
      stepCombat(state, p1In, aiIn, 0.04);
    }
    return { retreatedSteps, grappleAttempts, kickAttempts };
  };

  const brawler = simulateStyle('marcus');
  const kickboxer = simulateStyle('elena');
  const grappler = simulateStyle('viktor');

  assert.ok(kickboxer.retreatedSteps > brawler.retreatedSteps, 'Kickboxer should create more spacing than Brawler');
  assert.ok(grappler.grappleAttempts >= 1, 'Grappler should attempt clinch throws against a blocking opponent');
});
