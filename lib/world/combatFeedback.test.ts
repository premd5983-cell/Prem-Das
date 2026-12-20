import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bearingDegToStereoPan,
  computeFootstepIntervalSec,
  computeRelativeBearingDeg,
  LOBBY_CAMERA_PRESETS,
  resolveKillStreakBanner,
} from './combatFeedback';

describe('combatFeedback helpers', () => {
  it('computes accurate relative bearing degrees from player yaw', () => {
    // Player facing -Z (yaw = 0)
    assert.ok(Math.abs(computeRelativeBearingDeg(0, 0, 0, 0, -10)) < 0.01);
    assert.ok(Math.abs(computeRelativeBearingDeg(0, 0, 0, 10, 0) - 90) < 0.01);
    assert.ok(Math.abs(computeRelativeBearingDeg(0, 0, 0, -10, 0) + 90) < 0.01);
    assert.ok(Math.abs(Math.abs(computeRelativeBearingDeg(0, 0, 0, 0, 10)) - 180) < 0.01);

    // Player rotated 90 deg left (facing -X, yaw = Math.PI / 2)
    assert.ok(Math.abs(computeRelativeBearingDeg(Math.PI / 2, 0, 0, -10, 0)) < 0.01);
    assert.ok(Math.abs(computeRelativeBearingDeg(Math.PI / 2, 0, 0, 0, -10) - 90) < 0.01);
  });

  it('converts relative bearing degrees into bounded stereo pan values', () => {
    assert.equal(bearingDegToStereoPan(0), 0);
    assert.ok(bearingDegToStereoPan(90) > 0.85 && bearingDegToStereoPan(90) <= 0.92);
    assert.ok(bearingDegToStereoPan(-90) < -0.85 && bearingDegToStereoPan(-90) >= -0.92);
    assert.ok(Math.abs(bearingDegToStereoPan(180)) < 0.01);
  });

  it('resolves escalating kill-streak banners cleanly', () => {
    assert.equal(resolveKillStreakBanner(0), null);
    assert.equal(resolveKillStreakBanner(1), null);
    assert.equal(resolveKillStreakBanner(2)?.label, 'DOUBLE KILL');
    assert.equal(resolveKillStreakBanner(3)?.label, 'TRIPLE KILL');
    assert.equal(resolveKillStreakBanner(4)?.label, 'QUAD KILL');
    assert.equal(resolveKillStreakBanner(5)?.label, 'RAMPAGE');
    assert.equal(resolveKillStreakBanner(7)?.label, 'UNSTOPPABLE');
  });

  it('scales footstep cadence cleanly across stance and speed', () => {
    assert.equal(computeFootstepIntervalSec(0.2, false, false), null);
    const prone = computeFootstepIntervalSec(2.0, false, true)!;
    const crouch = computeFootstepIntervalSec(3.0, true, false)!;
    const walk = computeFootstepIntervalSec(4.8, false, false)!;
    const sprint = computeFootstepIntervalSec(9.0, false, false)!;
    assert.ok(prone > crouch);
    assert.ok(crouch > walk);
    assert.ok(walk > sprint);
  });

  it('defines four valid lobby camera presets within safe zoom and pitch limits', () => {
    assert.deepEqual(
      LOBBY_CAMERA_PRESETS.map((p) => p.id),
      ['hero', 'closeup', 'low', 'back'],
    );
    for (const p of LOBBY_CAMERA_PRESETS) {
      assert.ok(p.zoom >= 0.55 && p.zoom <= 1.65);
      assert.ok(p.pitch >= -0.34 && p.pitch <= 0.62);
    }
  });
});
