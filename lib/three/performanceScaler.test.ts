import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AdaptiveFpsScaler,
  getBaselineQualityLevel,
  resolveQualityRenderProfile,
} from './performanceScaler.ts';

test('auto baseline prioritizes balanced mobile FPS and sharp desktop PC quality', () => {
  assert.equal(getBaselineQualityLevel('auto', true, false), 2);
  assert.equal(getBaselineQualityLevel('auto', false, false), 3);
  assert.equal(getBaselineQualityLevel('auto', false, true), 0);
  assert.equal(getBaselineQualityLevel('ultra', false, false), 4);
  assert.equal(getBaselineQualityLevel('low', true, false), 1);
});

test('mobile quality profiles disable heavy post-processing and use lighter ground shaders', () => {
  const mobileBalanced = resolveQualityRenderProfile(2, {
    deviceDpr: 3.0,
    isTouchPhone: true,
    isSoftwareGl: false,
  });
  assert.equal(mobileBalanced.postProcessingEnabled, false);
  assert.equal(mobileBalanced.usePhysicalGround, false);
  assert.equal(mobileBalanced.lightSkyShader, true);
  assert.equal(mobileBalanced.pixelRatio, 1.25);
  assert.equal(mobileBalanced.shadowMapRes, 512);

  const pcHigh = resolveQualityRenderProfile(3, {
    deviceDpr: 2.0,
    isTouchPhone: false,
    isSoftwareGl: false,
  });
  assert.equal(pcHigh.postProcessingEnabled, true);
  assert.equal(pcHigh.usePhysicalGround, true);
  assert.equal(pcHigh.lightSkyShader, false);
  assert.equal(pcHigh.pixelRatio, 1.75);
  assert.equal(pcHigh.shadowMapRes, 2048);
});

test('AdaptiveFpsScaler steps down quickly on sustained mobile frame drops', () => {
  const scaler = new AdaptiveFpsScaler({
    tier: 'auto',
    isTouchPhone: true,
    isSoftwareGl: false,
  });
  assert.equal(scaler.getLevel(), 2);

  // Feed 6 seconds of ~22 FPS (45ms frames) to pass initial cooldown + hysteresis
  let steppedDown = false;
  for (let i = 0; i < 140; i++) {
    const evt = scaler.sampleFrame(0.045);
    if (evt.changed && evt.direction === 'down') {
      steppedDown = true;
      break;
    }
  }
  assert.equal(steppedDown, true);
  assert.equal(scaler.getLevel(), 1);
});

test('AdaptiveFpsScaler recovers conservatively on sustained 60 FPS headroom and ignores spikes', () => {
  const scaler = new AdaptiveFpsScaler({
    tier: 'auto',
    isTouchPhone: true,
    isSoftwareGl: false,
  });
  // First step down to 1
  for (let i = 0; i < 140; i++) {
    scaler.sampleFrame(0.045);
    if (scaler.getLevel() === 1) break;
  }
  assert.equal(scaler.getLevel(), 1);

  // Huge tab-switch spike must be ignored
  const spikeEvt = scaler.sampleFrame(2.5);
  assert.equal(spikeEvt.changed, false);
  assert.equal(scaler.getLevel(), 1);

  // Feed sustained 60 FPS (16.6ms) to climb back to 2 after cooldown + sustain window
  let steppedUp = false;
  for (let i = 0; i < 700; i++) {
    const evt = scaler.sampleFrame(1 / 60);
    if (evt.changed && evt.direction === 'up') {
      steppedUp = true;
      break;
    }
  }
  assert.equal(steppedUp, true);
  assert.equal(scaler.getLevel(), 2);
});

test('fixed manual tiers do not auto-scale away from user selection', () => {
  const scaler = new AdaptiveFpsScaler({
    tier: 'high',
    isTouchPhone: false,
    isSoftwareGl: false,
  });
  assert.equal(scaler.getLevel(), 3);
  for (let i = 0; i < 300; i++) {
    const evt = scaler.sampleFrame(0.05);
    assert.equal(evt.changed, false);
  }
  assert.equal(scaler.getLevel(), 3);
});
