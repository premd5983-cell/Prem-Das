import test from 'node:test';
import assert from 'node:assert/strict';

function sanitizeCallsign(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'VANGUARD-01';
}

function sanitizeRoomCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
}

function makeFriendshipId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

function computeLevelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.min(50_000_000, xp)) : 0;
  return Math.max(1, Math.min(999, Math.floor(safeXp / 800) + 1));
}

test('sanitizeCallsign cleans unsafe characters and enforces length bounds', () => {
  assert.equal(sanitizeCallsign('  Ronin_01!!  '), 'Ronin_01');
  assert.equal(sanitizeCallsign('!'), 'VANGUARD-01');
  assert.equal(sanitizeCallsign('A'.repeat(40)).length, 20);
});

test('sanitizeRoomCode uppercases and strips symbols', () => {
  assert.equal(sanitizeRoomCode('ab-9x!'), 'AB9X');
  assert.equal(sanitizeRoomCode('1234567890'), '12345678');
});

test('makeFriendshipId produces deterministic sorted composite IDs', () => {
  assert.equal(makeFriendshipId('uid_z', 'uid_a'), 'uid_a__uid_z');
  assert.equal(makeFriendshipId('uid_a', 'uid_z'), 'uid_a__uid_z');
});

test('computeLevelFromXp scales monotonically and clamps bounds', () => {
  assert.equal(computeLevelFromXp(-100), 1);
  assert.equal(computeLevelFromXp(0), 1);
  assert.equal(computeLevelFromXp(800), 2);
  assert.equal(computeLevelFromXp(999_999_999), 999);
});
