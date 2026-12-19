import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.join(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces default-deny catch-all and zero wildcard allow true', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
  assert.doesNotMatch(rulesText, /allow\s+read,\s*write:\s*if\s+true/);
  assert.doesNotMatch(rulesText, /allow\s+write:\s*if\s+true/);
});

test('firestore.rules secures players, playerPrivate, matches, friendRequests, friendships, and squadInvites', () => {
  for (const col of [
    'match /players/{uid}',
    'match /playerPrivate/{uid}',
    'match /matches/{matchId}',
    'match /friendRequests/{requestId}',
    'match /friendships/{friendshipId}',
    'match /squadInvites/{inviteId}',
  ]) {
    assert.ok(rulesText.includes(col), `Missing rule block: ${col}`);
  }
  assert.ok(rulesText.includes('isOwner(uid)'), 'Owner verification helper missing');
  assert.ok(rulesText.includes('request.auth.uid in resource.data.uids'), 'Friendship participant check missing');
});
