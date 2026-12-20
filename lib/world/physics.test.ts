import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorldSimState,
  findSafeVehicleExit,
  groundHeightAt,
  resolveCharacterSeparation,
  resolveCircleVsWorld,
  resolveThirdPersonCameraPos,
  stepWorldSimulation,
  triggerCharacterSpecial,
  walkableFloorHeightAt,
} from './physics';
import {
  createEmptyWorldInput,
  MAP_THEME_LIST,
  OPERATOR_LIST,
  PET_LIST,
  PETS,
  type WorldEvent,
} from './types';

test('all 6 unique operators and 5 map themes initialize cleanly', () => {
  assert.equal(OPERATOR_LIST.length, 6);
  assert.equal(MAP_THEME_LIST.length, 5);
  for (const op of OPERATOR_LIST) {
    assert.ok(op.specialMove.name.length > 0);
  }
  for (const map of MAP_THEME_LIST) {
    const sim = createWorldSimState({
      mode: 'solo',
      mapThemeId: map.id,
      operatorId: 'kaelen',
      operatorSkinId: 'night_ops',
      weaponId: 'm4a1',
      weaponSkinId: 'matte_carbon',
      vehicleId: 'raptor',
      vehicleSkinId: 'obsidian',
      skipPlaneDrop: true,
    });
    assert.ok(sim.rocks.length >= 20, `expected climbable rocks on ${map.id}`);
    assert.ok(sim.trees.length >= 60, `expected trees on ${map.id}`);
    assert.ok(sim.buildings.length === 6, `expected 6 enterable buildings on ${map.id}`);
  }
});

test('climbable rock blocks walking through from ground but allows standing on ledge and summit', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'jungle',
    operatorId: 'drax',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const rock = sim.rocks[0];
  assert.ok(rock.climbable);

  // Walking straight into rock center at ground level must collide and push out
  const blocked = resolveCircleVsWorld(
    rock.x,
    rock.z,
    rock.baseY,
    0.44,
    sim.obstacles,
    sim.doors,
    sim.trees,
    sim.rocks,
    sim.vehicles,
  );
  assert.equal(blocked.collided, true);

  // Standing on summit elevation allows full walking support on top of the rock
  const summitSupport = walkableFloorHeightAt(
    rock.x,
    rock.z,
    rock.baseY + rock.height,
    sim.buildings,
    sim.rocks,
  );
  assert.ok(summitSupport >= rock.baseY + rock.height - 0.05);
});

test('zero-clipping solid separation pushes overlapping player and bot apart', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'tokyo',
    operatorId: 'valkyra',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const bot = sim.bots[0];
  bot.x = sim.player.x + 0.1;
  bot.z = sim.player.z;
  bot.y = sim.player.y;

  resolveCharacterSeparation(sim);
  const dist = Math.hypot(sim.player.x - bot.x, sim.player.z - bot.z);
  assert.ok(dist > 0.75, `expected solid separation, got ${dist}`);
});

test('character special move fires shockwave, deals damage, and triggers cooldown', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'cyberpunk',
    operatorId: 'aether',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const bot = sim.bots[0];
  bot.x = sim.player.x + 4.0;
  bot.z = sim.player.z;
  bot.y = sim.player.y;
  const initialHp = bot.hp;

  const events: WorldEvent[] = [];
  const fired = triggerCharacterSpecial(sim, events);
  assert.equal(fired, true);
  assert.ok(sim.player.specialCooldown > 0);
  assert.ok(bot.hp < initialHp, 'expected special move to damage nearby enemy');
  assert.ok(events.some((e) => e.type === 'special_pulse'));
});

test('responsive shooting triggers blood impact and ragdoll kill physics', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'classic',
    operatorId: 'viktor',
    operatorSkinId: 'night_ops',
    weaponId: 'm24',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const bot = sim.bots[0];
  bot.x = sim.player.x;
  bot.z = sim.player.z - 12;
  bot.y = sim.player.y;
  bot.hp = 60;
  sim.player.yaw = 0;
  sim.player.pitch = 0;

  const input = createEmptyWorldInput();
  input.fireJustPressed = true;
  input.fireHeld = true;
  const { events } = stepWorldSimulation(sim, input, 0.016);

  assert.equal(bot.alive, false);
  assert.ok(events.some((e) => e.type === 'blood_impact'));
  assert.ok(Math.hypot(bot.ragdollVx, bot.ragdollVz) > 1.0);
});

test('tree trunks and parked vehicles block movement cleanly', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'indian',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const tree = sim.trees[0];
  const treeRes = resolveCircleVsWorld(
    tree.x,
    tree.z,
    0,
    0.44,
    sim.obstacles,
    sim.doors,
    sim.trees,
    sim.rocks,
    sim.vehicles,
  );
  assert.equal(treeRes.collided, true);

  const veh = sim.vehicles[0];
  const vehRes = resolveCircleVsWorld(
    veh.x,
    veh.z,
    veh.y,
    0.44,
    sim.obstacles,
    sim.doors,
    sim.trees,
    sim.rocks,
    sim.vehicles,
  );
  assert.equal(vehRes.collided, true);
});

test('cinematic vehicle entry opens car door then transitions smoothly to driving, and Phantom ZX-9 banks on turns', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'cyberpunk',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    implantId: 'subdermal_weave',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  // Subdermal titanium weave grants +35 max armor
  assert.equal(sim.player.maxArmor, 135);

  const car = sim.vehicles.find((v) => v.specId === 'raptor')!;
  sim.player.x = car.x - 2.2;
  sim.player.z = car.z;

  const enterInput = createEmptyWorldInput();
  enterInput.interact = true;
  stepWorldSimulation(sim, enterInput, 0.016);
  assert.equal(sim.player.vehicleEnterPhase, 'entering');

  // Mid-animation door should swing open
  for (let i = 0; i < 8; i++) {
    stepWorldSimulation(sim, createEmptyWorldInput(), 0.03);
  }
  assert.ok(car.doorOpenProgress > 0.4, `expected car door to swing open, got ${car.doorOpenProgress}`);

  // Finish entry animation -> phase becomes driving and door closes
  for (let i = 0; i < 16; i++) {
    stepWorldSimulation(sim, createEmptyWorldInput(), 0.03);
  }
  assert.equal(sim.player.phase, 'driving');
  assert.equal(sim.player.inVehicleId, car.id);
  assert.equal(car.doorOpenProgress, 0);

  // Test Phantom ZX-9 Superbike banking lean angle
  const bike = sim.vehicles.find((v) => v.specId === 'phantom_bike')!;
  assert.ok(bike, 'expected Phantom ZX-9 Superbike to spawn in open world');
  sim.player.inVehicleId = bike.id;
  const rideInput = createEmptyWorldInput();
  rideInput.forward = 1;
  rideInput.right = 1;
  for (let i = 0; i < 20; i++) {
    stepWorldSimulation(sim, rideInput, 0.03);
  }
  assert.ok(bike.speed > 10, `expected superbike to accelerate fast, got ${bike.speed}`);
  assert.ok(bike.roll < -0.15, `expected superbike to lean into right turn, got ${bike.roll}`);
});

test('continuous shooting damages vehicles and grows progressive bullet hole decals', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'classic',
    operatorId: 'valkyra',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const car = sim.vehicles[0];
  car.x = sim.player.x;
  car.z = sim.player.z - 8;
  car.y = sim.player.y;
  sim.player.yaw = 0;
  sim.player.pitch = -0.05;
  const initialHp = car.hp;

  const scales: number[] = [];
  for (let i = 0; i < 5; i++) {
    const inp = createEmptyWorldInput();
    inp.fireHeld = true;
    inp.fireJustPressed = true;
    const { events } = stepWorldSimulation(sim, inp, 0.02);
    for (const ev of events) {
      if (ev.type === 'bullet_hole' && ev.holeScale) scales.push(ev.holeScale);
    }
    // Step cooldown
    for (let s = 0; s < 6; s++) stepWorldSimulation(sim, createEmptyWorldInput(), 0.03);
  }

  assert.ok(car.hp < initialHp, 'expected vehicle HP to decrease when shot');
  assert.ok(car.bulletHitCount >= 2, 'expected vehicle bullet hit count to increment');
  assert.ok(scales.length >= 2 && scales[scales.length - 1] > scales[0], 'expected progressive bullet hole scale growth');
});

test('tactical grenade arc detonates with EMP stun and blast damage', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'cyberpunk',
    operatorId: 'viktor',
    operatorSkinId: 'night_ops',
    tacticalGear: { grenadeId: 'emp_pulse', visorTintId: 'ice_cyan', boosterId: 'combat_stim' },
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const bot = sim.bots[0];
  bot.x = sim.player.x;
  bot.z = sim.player.z - 9;
  bot.y = sim.player.y;
  sim.player.yaw = 0;
  sim.player.pitch = -0.15;
  const initialHp = bot.hp;

  const throwInp = createEmptyWorldInput();
  throwInp.throwGrenade = true;
  stepWorldSimulation(sim, throwInp, 0.02);
  assert.equal(sim.grenades.length, 1);
  assert.equal(sim.player.grenadeCount, 2);

  let exploded = false;
  for (let i = 0; i < 60; i++) {
    const { events } = stepWorldSimulation(sim, createEmptyWorldInput(), 0.03);
    if (events.some((e) => e.type === 'grenade_explode')) exploded = true;
  }
  assert.equal(exploded, true, 'expected EMP grenade to detonate after fuse');
  assert.ok(bot.hp < initialHp || !bot.alive, 'expected blast damage on nearby bot');
  assert.ok(bot.stunTimer > 0 || !bot.alive, 'expected EMP stun timer on surviving bot');
});

test('adrenaline booster heals/grants armor and melee strike deals close-range knockback damage', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'tokyo',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    tacticalGear: { grenadeId: 'frag_m67', visorTintId: 'amber_gold', boosterId: 'combat_stim' },
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  sim.player.hp = 50;
  const boostInp = createEmptyWorldInput();
  boostInp.useBooster = true;
  stepWorldSimulation(sim, boostInp, 0.02);
  assert.ok(sim.player.hp > 80, `expected Combat Stim to heal player, got ${sim.player.hp}`);
  assert.equal(sim.player.boosterCount, 2);

  const bot = sim.bots[0];
  bot.x = sim.player.x;
  bot.z = sim.player.z - 1.8;
  bot.y = sim.player.y;
  sim.player.yaw = 0;
  const hpBefore = bot.hp;
  const meleeInp = createEmptyWorldInput();
  meleeInp.melee = true;
  const { events } = stepWorldSimulation(sim, meleeInp, 0.02);
  assert.ok(events.some((e) => e.type === 'melee_swing'));
  assert.ok(bot.hp < hpBefore, 'expected melee strike to damage close enemy');
});

test('findSafeVehicleExit picks an obstacle-free side even when driver side is blocked', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'tokyo',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  const car = sim.vehicles[0];
  car.x = 12;
  car.z = 12;
  car.yaw = 0;
  // Block left side with a solid obstacle directly next to driver door
  sim.obstacles.push({
    id: 'test_driver_blocker',
    x: car.x - 2.75,
    z: car.z,
    halfW: 1.25,
    halfD: 3.0,
    height: 6,
    kind: 'wall',
  });

  const exit = findSafeVehicleExit(car, sim);
  assert.ok(Number.isFinite(exit.x) && Number.isFinite(exit.z));
  const check = resolveCircleVsWorld(
    exit.x,
    exit.z,
    car.y,
    0.44,
    sim.obstacles,
    sim.doors,
    sim.trees,
    sim.rocks,
    sim.vehicles,
    car.id,
  );
  assert.equal(check.collided, false, 'expected chosen vehicle exit spot to be collision-free');
});

test('vehicle braking activates brake-light state and player never falls beneath terrain floor', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'jungle',
    operatorId: 'drax',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  // Force player underground and verify hard anti-fall clamp restores surface height
  sim.player.y = -25;
  sim.player.vy = -10;
  stepWorldSimulation(sim, createEmptyWorldInput(), 0.03);
  const surface = groundHeightAt(sim.player.x, sim.player.z);
  assert.ok(sim.player.y >= surface - 0.05, `expected player y (${sim.player.y}) >= terrain (${surface})`);

  // Enter vehicle directly and accelerate then brake
  const car = sim.vehicles[0];
  sim.player.phase = 'driving';
  sim.player.inVehicleId = car.id;
  const accel = createEmptyWorldInput();
  accel.forward = 1;
  for (let i = 0; i < 12; i++) stepWorldSimulation(sim, accel, 0.03);
  const brake = createEmptyWorldInput();
  brake.handbrake = true;
  stepWorldSimulation(sim, brake, 0.03);
  assert.equal(car.braking, true, 'expected handbrake to set vehicle braking flag for tail-light glow');
  assert.ok(Number.isFinite(car.pitch), 'expected finite terrain slope pitch on vehicle');
});

test('loot crates pickup with [F], tactical ping placement, and shrinking safe zone work deterministically', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    botDifficulty: 'nightmare',
    botTeammateOperatorId: 'valkyra',
    mapThemeId: 'tokyo',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });

  // Verify allied bot teammate spawned
  const ally = sim.bots.find((b) => b.isAlly);
  assert.ok(ally, 'expected allied bot teammate when botTeammateOperatorId is provided');

  // Move player onto first loot crate and press pickup [F]
  const crate = sim.loot[0];
  sim.player.x = crate.x;
  sim.player.z = crate.z;
  sim.player.y = crate.y;
  const pickInp = createEmptyWorldInput();
  pickInp.pickup = true;
  pickInp.ping = true;
  const { events } = stepWorldSimulation(sim, pickInp, 0.03);
  assert.equal(crate.collected, true, 'expected loot crate to be collected');
  assert.ok(events.some((e) => e.type === 'loot_pickup'));
  assert.ok(sim.pings.length === 1, 'expected tactical ping to be placed');
  assert.ok(events.some((e) => e.type === 'ping_placed'));

  // Verify safe zone shrinks and applies damage when player is outside
  const rBefore = sim.safeZone.currentRadius;
  sim.player.x = sim.safeZone.centerX + rBefore + 25;
  sim.player.z = sim.safeZone.centerZ;
  const hpBefore = sim.player.hp;
  for (let i = 0; i < 40; i++) {
    stepWorldSimulation(sim, createEmptyWorldInput(), 0.05);
  }
  assert.ok(sim.safeZone.currentRadius < rBefore, 'expected safe zone radius to shrink');
  assert.ok(sim.player.hp < hpBefore, 'expected outside-safe-zone damage');
});

test('vehicle explosion triggers at 0 HP and steep roll triggers flip auto-recovery', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'cyberpunk',
    operatorId: 'drax',
    operatorSkinId: 'night_ops',
    weaponId: 'm24',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });

  // Test flip auto-recovery on car
  const car = sim.vehicles[0];
  sim.player.phase = 'driving';
  sim.player.inVehicleId = car.id;
  car.roll = 1.2;
  for (let i = 0; i < 25; i++) {
    stepWorldSimulation(sim, createEmptyWorldInput(), 0.04);
  }
  assert.ok(Math.abs(car.roll) < 0.2, `expected flip auto-recovery to level roll, got ${car.roll}`);

  // Exit car and shoot it to 0 HP to trigger explosion
  sim.player.phase = 'ground';
  sim.player.inVehicleId = null;
  car.hp = 10;
  car.x = sim.player.x;
  car.z = sim.player.z - 8;
  car.y = sim.player.y;
  sim.player.yaw = 0;
  sim.player.pitch = -0.04;
  const shootInp = createEmptyWorldInput();
  shootInp.fireHeld = true;
  shootInp.fireJustPressed = true;
  const { events } = stepWorldSimulation(sim, shootInp, 0.02);
  assert.equal(car.exploded, true, 'expected vehicle to explode at 0 HP');
  assert.ok(events.some((e) => e.type === 'vehicle_explode'));
  assert.ok(sim.player.shotsFired >= 1, 'expected shotsFired tracking');
});

test('curated 7 realistic companion pets catalog and mid-range precision ballistics', () => {
  const activePets = PET_LIST.filter((p) => p.id !== 'none');
  assert.equal(activePets.length, 7, 'expected exactly 7 curated realistic companion pets');
  assert.equal(activePets.filter((p) => p.category === 'animal').length, 4, 'expected 4 realistic animal pets');
  assert.equal(activePets.filter((p) => p.category === 'fantasy').length, 3, 'expected 3 fantasy companion pets');
  for (const id of ['dragon', 'lion', 'eagle', 'phoenix', 'snake', 'kappa', 'butterfly'] as const) {
    assert.ok(PETS[id], `expected pet ${id} in PETS catalog`);
  }

  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'tokyo',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });
  sim.obstacles = [];
  sim.player.x = 0;
  sim.player.z = 0;
  sim.player.y = groundHeightAt(0, 0);
  const bot = sim.bots[0];
  bot.alive = true;
  bot.hp = 500;
  bot.x = 0;
  bot.z = -26;
  bot.y = groundHeightAt(0, -26);
  sim.player.yaw = 0.04;
  sim.player.pitch = 0.0;

  for (let i = 0; i < 6; i++) {
    const inp = createEmptyWorldInput();
    inp.fireHeld = true;
    inp.fireJustPressed = true;
    inp.aimAssist = true;
    sim.player.fireCooldown = 0;
    stepWorldSimulation(sim, inp, 0.02);
  }
  assert.ok(sim.player.shotsFired >= 6, `expected 6 shots fired, got ${sim.player.shotsFired}`);
  assert.ok(
    sim.player.shotsHit >= 5,
    `expected at least 5/6 hits with crosshair-aligned precision ballistics, got ${sim.player.shotsHit}/${sim.player.shotsFired}`,
  );
});

test('repeatable multi-condition shooting accuracy benchmark across distances, angles, weapons, ADS/hip, and 30/60 FPS', () => {
  const scenarios: Array<{
    label: string;
    weaponId: 'm4a1' | 'mp5sd' | 'm24' | 'm870' | 'deagle';
    dist: number;
    angleRad: number;
    ads: boolean;
    dt: number;
    shots: number;
    minHitRatio: number;
  }> = [
    { label: 'M4A1 ADS 26m 60fps', weaponId: 'm4a1', dist: 26, angleRad: 0, ads: true, dt: 1 / 60, shots: 8, minHitRatio: 0.85 },
    { label: 'M4A1 ADS 45m oblique 30fps', weaponId: 'm4a1', dist: 45, angleRad: 0.62, ads: true, dt: 1 / 30, shots: 8, minHitRatio: 0.85 },
    { label: 'MP5SD Hip 12m 60fps', weaponId: 'mp5sd', dist: 12, angleRad: -0.45, ads: false, dt: 1 / 60, shots: 8, minHitRatio: 0.85 },
    { label: 'M24 Sniper ADS 45m 60fps', weaponId: 'm24', dist: 45, angleRad: 0.35, ads: true, dt: 1 / 60, shots: 5, minHitRatio: 1.0 },
    { label: 'M870 Shotgun Close 12m 30fps', weaponId: 'm870', dist: 12, angleRad: 0.2, ads: false, dt: 1 / 30, shots: 5, minHitRatio: 1.0 },
    { label: 'Deagle Semi-Auto ADS 26m 60fps', weaponId: 'deagle', dist: 26, angleRad: -0.25, ads: true, dt: 1 / 60, shots: 6, minHitRatio: 0.85 },
  ];

  for (const sc of scenarios) {
    const sim = createWorldSimState({
      mode: 'solo',
      mapThemeId: 'tokyo',
      operatorId: 'kaelen',
      operatorSkinId: 'night_ops',
      weaponId: sc.weaponId,
      weaponSkinId: 'matte_carbon',
      vehicleId: 'raptor',
      vehicleSkinId: 'obsidian',
      skipPlaneDrop: true,
    });
    sim.obstacles = [];
    sim.player.x = 0;
    sim.player.z = 0;
    sim.player.y = groundHeightAt(0, 0);
    sim.player.ads = sc.ads;

    const bot = sim.bots[0];
    bot.alive = true;
    bot.hp = 2000;
    bot.x = -Math.sin(sc.angleRad) * sc.dist;
    bot.z = -Math.cos(sc.angleRad) * sc.dist;
    bot.y = groundHeightAt(bot.x, bot.z);

    const eyeY = sim.player.y + 1.56;
    const chestDy = bot.y + 1.28 - eyeY;
    const exactPitch = Math.atan2(chestDy, sc.dist);

    for (let s = 0; s < sc.shots; s++) {
      // Re-center crosshair cleanly as a skilled player would between bursts
      sim.player.yaw = sc.angleRad;
      sim.player.pitch = exactPitch;
      sim.player.fireCooldown = 0;
      sim.player.ammoInMag = 20;
      bot.x = -Math.sin(sc.angleRad) * sc.dist;
      bot.z = -Math.cos(sc.angleRad) * sc.dist;
      bot.y = groundHeightAt(bot.x, bot.z);
      bot.alive = true;
      bot.hp = 2000;

      const inp = createEmptyWorldInput();
      inp.adsHeld = sc.ads;
      inp.fireHeld = true;
      inp.fireJustPressed = true;
      inp.aimAssist = false; // Test pure crosshair-to-bullet alignment without aim assist!
      stepWorldSimulation(sim, inp, sc.dt);
    }

    const ratio = sim.player.shotsHit / Math.max(1, sim.player.shotsFired);
    assert.ok(
      ratio >= sc.minHitRatio,
      `${sc.label}: expected accuracy >= ${Math.round(sc.minHitRatio * 100)}%, got ${sim.player.shotsHit}/${sim.player.shotsFired} (${Math.round(ratio * 100)}%)`,
    );
  }
});

test('central tactical overpass bridge ramps and deck are smoothly walkable without clipping or falling through', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'cyberpunk',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });

  // Start at base of west ramp and walk across the elevated steel deck to the east ramp
  const bridgeZ = -18.0;
  sim.player.x = -22.2;
  sim.player.z = bridgeZ;
  sim.player.y = groundHeightAt(sim.player.x, sim.player.z);
  sim.player.yaw = -Math.PI / 2; // Facing +X across bridge

  let peakY = sim.player.y;
  const walkInp = createEmptyWorldInput();
  walkInp.forward = 1;
  walkInp.sprint = true;
  for (let i = 0; i < 160; i++) {
    stepWorldSimulation(sim, walkInp, 0.03);
    peakY = Math.max(peakY, sim.player.y);
  }

  const baseGround = groundHeightAt(0, bridgeZ);
  assert.ok(
    peakY >= baseGround + 3.8,
    `expected player to ascend Central Tactical Overpass Bridge deck (>= ${baseGround + 3.8}), got peakY=${peakY}`,
  );
  assert.ok(
    sim.player.x > 10,
    `expected player to traverse across bridge span without blocking, ended at x=${sim.player.x}`,
  );
});

test('high-speed sharp cornering and handbrake trigger controlled car drift without flipping', () => {
  const sim = createWorldSimState({
    mode: 'solo',
    mapThemeId: 'tokyo',
    operatorId: 'kaelen',
    operatorSkinId: 'night_ops',
    weaponId: 'm4a1',
    weaponSkinId: 'matte_carbon',
    vehicleId: 'raptor',
    vehicleSkinId: 'obsidian',
    skipPlaneDrop: true,
  });

  const car = sim.vehicles.find((v) => v.specId === 'raptor');
  assert.ok(car, 'expected raptor vehicle in simulation');
  sim.player.phase = 'driving';
  sim.player.inVehicleId = car.id;
  car.x = 0;
  car.z = 26;
  car.y = groundHeightAt(car.x, car.z);
  car.yaw = 0;
  car.vx = 0;
  car.vz = -18;
  car.speed = 18;

  const driftInp = createEmptyWorldInput();
  driftInp.forward = 1;
  driftInp.right = 1;
  driftInp.handbrake = true;

  let sawDrift = false;
  let maxRoll = 0;
  let maxLat = 0;
  for (let i = 0; i < 40; i++) {
    stepWorldSimulation(sim, driftInp, 0.025);
    if (car.drifting) sawDrift = true;
    maxRoll = Math.max(maxRoll, Math.abs(car.roll));
    const rx = Math.cos(car.yaw);
    const rz = -Math.sin(car.yaw);
    maxLat = Math.max(maxLat, Math.abs(car.vx * rx + car.vz * rz));
  }

  assert.equal(sawDrift, true, 'expected car to enter controlled drift under handbrake turn');
  assert.ok(maxRoll < 0.25, `expected stable body roll during drift, got ${maxRoll}`);
  assert.ok(maxLat <= 16, `expected clamped lateral slide velocity, got ${maxLat}`);
});




