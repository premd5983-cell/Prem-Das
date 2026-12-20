import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VALID_LOADOUT,
  computeHealthBarState,
  detectTouchDevice,
  mergeLoadoutSources,
  sanitizeLoadout,
  stepPivotRotation,
} from './deviceAndLoadout';

test('sanitizeLoadout replaces invalid legacy IDs with valid catalog IDs', () => {
  const cleaned = sanitizeLoadout({
    operatorId: 'kaelen',
    operatorSkinId: 'default',
    weaponId: 'ar',
    weaponSkinId: 'matte_black',
    vehicleId: 'gwagon',
    implantId: 'neural_optics',
    visorTintId: 'amber',
    petId: 'eagle',
    backpackId: 'carbon_wing',
    mapThemeId: 'cyberpunk',
  });

  assert.equal(cleaned.operatorId, 'kaelen');
  assert.equal(cleaned.operatorSkinId, DEFAULT_VALID_LOADOUT.operatorSkinId);
  assert.equal(cleaned.weaponId, DEFAULT_VALID_LOADOUT.weaponId);
  assert.equal(cleaned.weaponSkinId, DEFAULT_VALID_LOADOUT.weaponSkinId);
  assert.equal(cleaned.vehicleId, DEFAULT_VALID_LOADOUT.vehicleId);
  assert.equal(cleaned.implantId, DEFAULT_VALID_LOADOUT.implantId);
  assert.equal(cleaned.visorTintId, DEFAULT_VALID_LOADOUT.visorTintId);
  assert.equal(cleaned.petId, 'eagle');
  assert.equal(cleaned.backpackId, 'carbon_wing');
  assert.equal(cleaned.mapThemeId, 'cyberpunk');

  // Removed legacy pets safely migrate back to default dragon
  const migrated = sanitizeLoadout({ petId: 'rabbit' });
  assert.equal(migrated.petId, 'dragon');
});

test('mergeLoadoutSources preserves newer local selection over stale remote snapshot', () => {
  const local = {
    operatorId: 'valkyra',
    petId: 'phoenix',
    weaponId: 'm24',
    updatedAt: '2026-12-19T12:00:00.000Z',
  };
  const remote = {
    operatorId: 'kaelen',
    petId: 'dragon',
    weaponId: 'm4a1',
    vehicleId: 'phantom_bike',
    updatedAt: '2026-12-19T11:00:00.000Z',
  };

  const merged = mergeLoadoutSources(local, remote);
  assert.equal(merged.operatorId, 'valkyra');
  assert.equal(merged.petId, 'phoenix');
  assert.equal(merged.weaponId, 'm24');
  assert.equal(merged.vehicleId, 'phantom_bike');
});

test('mergeLoadoutSources adopts newer valid remote selection while guarding invalid IDs', () => {
  const local = {
    operatorId: 'kaelen',
    petId: 'kappa',
    updatedAt: '2026-12-19T10:00:00.000Z',
  };
  const remote = {
    operatorId: 'drax',
    petId: 'snake',
    weaponId: 'invalid_gun',
    updatedAt: '2026-12-19T13:00:00.000Z',
  };

  const merged = mergeLoadoutSources(local, remote);
  assert.equal(merged.operatorId, 'drax');
  assert.equal(merged.petId, 'snake');
  assert.equal(merged.weaponId, DEFAULT_VALID_LOADOUT.weaponId);
});

test('detectTouchDevice accurately separates Android phones from Windows PCs', () => {
  const android = detectTouchDevice({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
    hasCoarsePointer: true,
    hasOntouchstart: true,
    width: 915,
    height: 412,
  });
  assert.equal(android.isAndroid, true);
  assert.equal(android.isTouchMobile, true);
  assert.equal(android.isPortraitPhone, false);

  const windows = detectTouchDevice({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
    maxTouchPoints: 0,
    hasCoarsePointer: false,
    hasOntouchstart: false,
    width: 1440,
    height: 900,
  });
  assert.equal(windows.isAndroid, false);
  assert.equal(windows.isTouchMobile, false);
  assert.equal(windows.isPortraitPhone, false);
});

test('stepPivotRotation applies damped inertia and continuous auto-spin', () => {
  const spinning = stepPivotRotation(0, 4, 0.05, false, false);
  assert.ok(spinning.yaw > 0.19);
  assert.ok(spinning.vel < 4 && spinning.vel > 0);

  const auto = stepPivotRotation(1.0, 0, 0.1, false, true);
  assert.ok(auto.yaw > 1.04);
  assert.equal(auto.vel, 0);

  const held = stepPivotRotation(1.2, 3, 0.1, true, true);
  assert.equal(held.yaw, 1.2);
});

test('computeHealthBarState scales 200 HP cleanly with semantic tones', () => {
  const full = computeHealthBarState(200, 200);
  assert.equal(full.current, 200);
  assert.equal(full.max, 200);
  assert.equal(full.pct, 100);
  assert.equal(full.tone, 'healthy');

  const mid = computeHealthBarState(90, 200);
  assert.equal(mid.pct, 45);
  assert.equal(mid.tone, 'warning');

  const low = computeHealthBarState(30, 200);
  assert.equal(low.pct, 15);
  assert.equal(low.tone, 'critical');
});

test('stepIndependentYaws rotates only the targeted object while keeping others stationary', async () => {
  const mod = await import('./deviceAndLoadout');
  const yaws = { ...mod.DEFAULT_INDEPENDENT_YAWS };
  const vels = { operator: 4.0, pet: 0, vehicle: 0, weapon: 0, backpack: 0, implant: 0 };

  const res = mod.stepIndependentYaws(yaws, vels, 0.1, null, null);
  assert.ok(res.yaws.operator > yaws.operator + 0.2);
  assert.equal(res.yaws.pet, yaws.pet);
  assert.equal(res.yaws.vehicle, yaws.vehicle);
  assert.equal(res.yaws.weapon, yaws.weapon);
  assert.equal(res.yaws.backpack, yaws.backpack);

  const petSpin = mod.stepIndependentYaws(yaws, { ...vels, operator: 0 }, 0.2, null, 'pet');
  assert.ok(petSpin.yaws.pet > yaws.pet + 0.04);
  assert.equal(petSpin.yaws.operator, yaws.operator);
  assert.equal(petSpin.yaws.vehicle, yaws.vehicle);
});

test('computeSwapPopScale pops smoothly from 0.72 with gentle overshoot to 1.0', async () => {
  const mod = await import('./deviceAndLoadout');
  assert.equal(mod.computeSwapPopScale(0), 0.72);
  assert.ok(mod.computeSwapPopScale(0.75) > 1.0);
  assert.equal(mod.computeSwapPopScale(1), 1);
});

