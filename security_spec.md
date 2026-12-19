# IRON REGIME — Firestore Security Specification

## Collections & Access Control

1. **`/players/{uid}`** (Public Operator Profiles & Leaderboard)
   - **Read**: Public (`allow read: if true`) so guest & authenticated players can browse the live leaderboard and search operators by callsign without exposing PII.
   - **Create / Update**: Authenticated owner only (`request.auth.uid == uid`), with strict field validation (`uid`, `callsign`, `callsignLower`, bounded numeric stats, string length limits).
   - **Delete**: Denied from client.

2. **`/playerPrivate/{uid}`** (Private Account Data & PII)
   - **Read / Create / Update**: Strictly owner-only (`request.auth.uid == uid`). Stores email, settings JSON, and custom HUD layout.
   - **Delete**: Denied from client.

3. **`/matches/{matchId}`** (Match Telemetry & History)
   - **Read**: Owner only (`request.auth.uid == resource.data.uid`).
   - **Create**: Authenticated owner only (`request.auth.uid == request.resource.data.uid`) with schema & bounds validation.
   - **Update / Delete**: Denied (immutable history).

4. **`/friendRequests/{requestId}`** (Directed Friend Requests)
   - **Read**: Sender or recipient only (`request.auth.uid == resource.data.fromUid || request.auth.uid == resource.data.toUid`).
   - **Create**: Authenticated sender only (`request.auth.uid == request.resource.data.fromUid && request.resource.data.toUid != request.auth.uid && request.resource.data.status == 'pending'`).
   - **Update**: Recipient can transition `pending -> accepted|declined`; sender can cancel `pending -> cancelled`. Core fields (`fromUid`, `toUid`) are immutable.
   - **Delete**: Sender or recipient only.

5. **`/friendships/{friendshipId}`** (Confirmed Mutual Friendships)
   - **Read**: Only users whose UID is in `resource.data.uids`.
   - **Create**: Authenticated user whose UID is in the 2-element `request.resource.data.uids` array.
   - **Update**: Denied.
   - **Delete**: Either participating friend.

6. **`/squadInvites/{inviteId}`** (Real-Time Squad Room Invitations)
   - **Read**: Sender or recipient only.
   - **Create**: Authenticated sender only (`fromUid == request.auth.uid`, valid roomCode & mode, status `'pending'`).
   - **Update**: Recipient can set `accepted` or `declined`; sender can set `cancelled`.
   - **Delete**: Sender or recipient only.

7. **Default Catch-All**
   - `match /{document=**} { allow read, write: if false; }`
