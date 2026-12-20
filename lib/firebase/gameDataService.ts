'use client';

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import type {
  BackpackId,
  GameMode,
  ImplantId,
  MapThemeId,
  OperatorId,
  OperatorSkinId,
  PetId,
  VehicleId,
  VehicleSkinId,
  VisorTintId,
  WeaponId,
  WeaponSkinId,
} from '@/lib/world/types';
import { sanitizeLoadout } from '@/lib/world/deviceAndLoadout';

export interface FirestorePlayerProfile {
  uid: string;
  callsign: string;
  callsignLower: string;
  photoURL?: string;
  tagline: string;
  operatorId: OperatorId;
  operatorSkinId: OperatorSkinId;
  weaponId: WeaponId;
  weaponSkinId: WeaponSkinId;
  backpackId: BackpackId;
  petId: PetId;
  vehicleId: VehicleId;
  vehicleSkinId: VehicleSkinId;
  mapThemeId: MapThemeId;
  implantId: ImplantId;
  visorTintId: VisorTintId;
  level: number;
  xp: number;
  credits: number;
  wins: number;
  kills: number;
  headshots: number;
  matchesPlayed: number;
  online: boolean;
  activeRoomCode: string;
  lastActiveAt: string;
  updatedAt: string;
}

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  fromCallsign: string;
  toUid: string;
  toCallsign: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}

export interface FriendRecord {
  friendshipId: string;
  friendUid: string;
  friendCallsign: string;
  online: boolean;
  activeRoomCode: string;
  level: number;
}

export interface SquadInviteRecord {
  id: string;
  fromUid: string;
  fromCallsign: string;
  toUid: string;
  roomCode: string;
  mode: 'coop' | '1v1';
  mapThemeId: MapThemeId;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string;
}

export interface LeaderboardEntry {
  uid: string;
  callsign: string;
  level: number;
  kills: number;
  wins: number;
  matchesPlayed: number;
  operatorId: OperatorId;
}

export function sanitizeCallsign(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'VANGUARD-01';
}

export function sanitizeRoomCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
}

export function makeFriendshipId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export function computeLevelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.min(50_000_000, xp)) : 0;
  return Math.max(1, Math.min(999, Math.floor(safeXp / 800) + 1));
}

function clampNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizePublicProfile(
  uid: string,
  source: Partial<FirestorePlayerProfile>,
  fallbackCallsign: string,
  now: string,
): FirestorePlayerProfile {
  const callsign = sanitizeCallsign(typeof source.callsign === 'string' ? source.callsign : fallbackCallsign);
  const xp = clampNum(source.xp, 0, 50_000_000, 0);
  const level = clampNum(source.level ?? computeLevelFromXp(xp), 1, 999, 1);
  const cleanLoadout = sanitizeLoadout({
    operatorId: source.operatorId,
    operatorSkinId: source.operatorSkinId,
    weaponId: source.weaponId,
    weaponSkinId: source.weaponSkinId,
    backpackId: source.backpackId,
    petId: source.petId,
    vehicleId: source.vehicleId,
    vehicleSkinId: source.vehicleSkinId,
    mapThemeId: source.mapThemeId,
    implantId: source.implantId,
    visorTintId: source.visorTintId,
  });
  return {
    uid,
    callsign,
    callsignLower: callsign.toLowerCase(),
    photoURL: typeof source.photoURL === 'string' ? source.photoURL.slice(0, 512) : '',
    tagline: typeof source.tagline === 'string' ? source.tagline.slice(0, 120) : '',
    operatorId: cleanLoadout.operatorId,
    operatorSkinId: cleanLoadout.operatorSkinId,
    weaponId: cleanLoadout.weaponId,
    weaponSkinId: cleanLoadout.weaponSkinId,
    backpackId: cleanLoadout.backpackId,
    petId: cleanLoadout.petId,
    vehicleId: cleanLoadout.vehicleId,
    vehicleSkinId: cleanLoadout.vehicleSkinId,
    mapThemeId: cleanLoadout.mapThemeId,
    implantId: cleanLoadout.implantId,
    visorTintId: cleanLoadout.visorTintId,
    level,
    xp,
    credits: clampNum(source.credits, 0, 50_000_000, 2450),
    wins: clampNum(source.wins, 0, 500_000, 0),
    kills: clampNum(source.kills, 0, 5_000_000, 0),
    headshots: clampNum(source.headshots, 0, 5_000_000, 0),
    matchesPlayed: clampNum(source.matchesPlayed, 0, 5_000_000, 0),
    online: Boolean(source.online),
    activeRoomCode: sanitizeRoomCode(typeof source.activeRoomCode === 'string' ? source.activeRoomCode : ''),
    lastActiveAt: now,
    updatedAt: now,
  };
}

export async function loadOrBootstrapFirestoreAccount(params: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  defaults: {
    operatorId: OperatorId;
    operatorSkinId: OperatorSkinId;
    weaponId: WeaponId;
    weaponSkinId: WeaponSkinId;
    backpackId: BackpackId;
    petId: PetId;
    vehicleId: VehicleId;
    vehicleSkinId: VehicleSkinId;
    mapThemeId: MapThemeId;
    implantId: ImplantId;
    visorTintId: VisorTintId;
    tagline: string;
    credits: number;
    xp: number;
  };
}): Promise<FirestorePlayerProfile> {
  const path = `players/${params.uid}`;
  try {
    const ref = doc(db, 'players', params.uid);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();
    const fallbackCallsign = sanitizeCallsign(params.displayName || `OP-${params.uid.slice(0, 5).toUpperCase()}`);

    if (snap.exists()) {
      const data = snap.data() as Partial<FirestorePlayerProfile>;
      const validLoadout = sanitizeLoadout(data, params.defaults);
      const merged = normalizePublicProfile(
        params.uid,
        {
          ...params.defaults,
          ...data,
          ...validLoadout,
          photoURL: data.photoURL || params.photoURL || '',
          online: true,
        },
        fallbackCallsign,
        now,
      );
      await setDoc(ref, merged, { merge: true });
      return merged;
    }

    const profile = normalizePublicProfile(
      params.uid,
      {
        ...params.defaults,
        callsign: fallbackCallsign,
        photoURL: params.photoURL || '',
        level: computeLevelFromXp(params.defaults.xp),
        wins: 0,
        kills: 0,
        headshots: 0,
        matchesPlayed: 0,
        online: true,
        activeRoomCode: '',
      },
      fallbackCallsign,
      now,
    );

    await setDoc(ref, profile);
    await setDoc(
      doc(db, 'playerPrivate', params.uid),
      {
        uid: params.uid,
        email: (params.email || '').slice(0, 160),
        updatedAt: now,
      },
      { merge: true },
    );
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncLoadoutToFirestore(
  uid: string,
  base: FirestorePlayerProfile,
  patch: Partial<FirestorePlayerProfile>,
): Promise<void> {
  const path = `players/${uid}`;
  try {
    const xp = patch.xp ?? base.xp;
    const now = new Date().toISOString();
    const next = normalizePublicProfile(
      uid,
      {
        ...base,
        ...patch,
        level: computeLevelFromXp(xp),
      },
      base.callsign,
      now,
    );
    await setDoc(doc(db, 'players', uid), next, { merge: true });
  } catch (err) {
    console.warn(`Firestore loadout sync warning (${path}):`, err);
  }
}

export async function setPlayerPresence(
  uid: string,
  base: FirestorePlayerProfile,
  online: boolean,
  activeRoomCode = '',
): Promise<void> {
  const path = `players/${uid}`;
  try {
    const now = new Date().toISOString();
    const next = normalizePublicProfile(
      uid,
      {
        ...base,
        online,
        activeRoomCode,
      },
      base.callsign,
      now,
    );
    await setDoc(doc(db, 'players', uid), next, { merge: true });
  } catch (err) {
    console.warn(`Presence update skipped (${path}):`, err);
  }
}

export async function fetchFirestoreLeaderboard(maxRows = 12): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(collection(db, 'players'), orderBy('kills', 'desc'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as FirestorePlayerProfile;
      return {
        uid: data.uid || d.id,
        callsign: data.callsign || 'OPERATOR',
        level: Number(data.level || 1),
        kills: Number(data.kills || 0),
        wins: Number(data.wins || 0),
        matchesPlayed: Number(data.matchesPlayed || 0),
        operatorId: data.operatorId || 'kaelen',
      };
    });
  } catch (err) {
    console.warn('Firestore leaderboard fetch failed:', err);
    return [];
  }
}

export async function searchPlayersByCallsign(
  searchText: string,
  excludeUid: string,
): Promise<Array<{ uid: string; callsign: string; level: number; online: boolean; activeRoomCode: string }>> {
  const clean = searchText.trim().toLowerCase();
  if (!auth.currentUser || clean.length < 2) return [];
  try {
    const q = query(
      collection(db, 'players'),
      where('callsignLower', '>=', clean),
      where('callsignLower', '<=', `${clean}\uf8ff`),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as FirestorePlayerProfile)
      .filter((p) => p.uid !== excludeUid)
      .map((p) => ({
        uid: p.uid,
        callsign: p.callsign,
        level: Number(p.level || 1),
        online: Boolean(p.online),
        activeRoomCode: p.activeRoomCode || '',
      }));
  } catch (err) {
    console.warn('Player search error:', err);
    return [];
  }
}

export async function sendFriendRequest(params: {
  fromUid: string;
  fromCallsign: string;
  toUid: string;
  toCallsign: string;
}): Promise<void> {
  if (params.fromUid === params.toUid) return;
  const reqId = `${params.fromUid}__${params.toUid}`;
  try {
    await setDoc(doc(db, 'friendRequests', reqId), {
      fromUid: params.fromUid,
      fromCallsign: sanitizeCallsign(params.fromCallsign),
      toUid: params.toUid,
      toCallsign: sanitizeCallsign(params.toCallsign),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `friendRequests/${reqId}`);
  }
}

export async function respondToFriendRequest(
  req: FriendRequestRecord,
  accept: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'friendRequests', req.id), {
      status: accept ? 'accepted' : 'declined',
    });
    if (accept) {
      const friendshipId = makeFriendshipId(req.fromUid, req.toUid);
      await setDoc(doc(db, 'friendships', friendshipId), {
        uids: [req.fromUid, req.toUid].sort(),
        callsigns: {
          [req.fromUid]: req.fromCallsign,
          [req.toUid]: req.toCallsign,
        },
        createdAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${req.id}`);
  }
}

export async function removeFriendship(friendshipId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}

export async function sendSquadInvite(params: {
  fromUid: string;
  fromCallsign: string;
  toUid: string;
  roomCode: string;
  mode: 'coop' | '1v1';
  mapThemeId: MapThemeId;
}): Promise<void> {
  if (params.fromUid === params.toUid) return;
  const code = sanitizeRoomCode(params.roomCode);
  if (!code) return;
  try {
    await addDoc(collection(db, 'squadInvites'), {
      fromUid: params.fromUid,
      fromCallsign: sanitizeCallsign(params.fromCallsign),
      toUid: params.toUid,
      roomCode: code,
      mode: params.mode,
      mapThemeId: params.mapThemeId,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'squadInvites');
  }
}

export async function respondToSquadInvite(
  inviteId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'squadInvites', inviteId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `squadInvites/${inviteId}`);
  }
}

export async function recordFirestoreMatchResult(params: {
  profile: FirestorePlayerProfile;
  mode: GameMode;
  mapThemeId: MapThemeId;
  operatorId: OperatorId;
  weaponId: WeaponId;
  outcome: 'victory' | 'defeat';
  kills: number;
  headshots: number;
  damageDealt: number;
  durationSec: number;
  creditsEarned: number;
}): Promise<FirestorePlayerProfile> {
  const now = new Date().toISOString();
  const gainedXp = Math.max(80, params.kills * 75 + (params.outcome === 'victory' ? 350 : 120));
  const nextXp = params.profile.xp + gainedXp;
  const nextProfile: FirestorePlayerProfile = {
    ...params.profile,
    xp: nextXp,
    level: computeLevelFromXp(nextXp),
    credits: params.profile.credits + Math.max(0, Math.round(params.creditsEarned)),
    kills: params.profile.kills + Math.max(0, Math.round(params.kills)),
    headshots: params.profile.headshots + Math.max(0, Math.round(params.headshots)),
    wins: params.profile.wins + (params.outcome === 'victory' ? 1 : 0),
    matchesPlayed: params.profile.matchesPlayed + 1,
    lastActiveAt: now,
    updatedAt: now,
  };

  try {
    await addDoc(collection(db, 'matches'), {
      uid: params.profile.uid,
      callsign: params.profile.callsign,
      mode: params.mode,
      mapThemeId: params.mapThemeId,
      operatorId: params.operatorId,
      weaponId: params.weaponId,
      outcome: params.outcome,
      kills: Math.max(0, Math.min(500, Math.round(params.kills))),
      headshots: Math.max(0, Math.min(500, Math.round(params.headshots))),
      damageDealt: Math.max(0, Math.round(params.damageDealt)),
      durationSec: Math.max(0, Math.round(params.durationSec)),
      createdAt: now,
    });
    await setDoc(doc(db, 'players', params.profile.uid), nextProfile, { merge: true });
  } catch (err) {
    console.warn('Firestore match record sync failed:', err);
  }
  return nextProfile;
}

export function subscribeSocialRealtime(
  uid: string,
  callbacks: {
    onFriends: (friends: FriendRecord[]) => void;
    onIncomingRequests: (requests: FriendRequestRecord[]) => void;
    onIncomingInvites: (invites: SquadInviteRecord[]) => void;
  },
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];
  const friendProfileCache = new Map<
    string,
    { callsign: string; online: boolean; activeRoomCode: string; level: number; fetchedAt: number }
  >();
  const FRIEND_CACHE_TTL_MS = 60_000;

  const qFriends = query(
    collection(db, 'friendships'),
    where('uids', 'array-contains', uid),
    limit(25),
  );
  unsubs.push(
    onSnapshot(
      qFriends,
      async (snap) => {
        const now = Date.now();
        const rows = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data() as { uids?: string[]; callsigns?: Record<string, string> };
            const friendUid = (data.uids || []).find((id) => id !== uid) || '';
            let friendCallsign = data.callsigns?.[friendUid] || 'OPERATOR';
            let online = false;
            let activeRoomCode = '';
            let level = 1;
            if (friendUid) {
              const cached = friendProfileCache.get(friendUid);
              if (cached && now - cached.fetchedAt < FRIEND_CACHE_TTL_MS) {
                friendCallsign = cached.callsign;
                online = cached.online;
                activeRoomCode = cached.activeRoomCode;
                level = cached.level;
              } else {
                try {
                  const pSnap = await getDoc(doc(db, 'players', friendUid));
                  if (pSnap.exists()) {
                    const p = pSnap.data() as FirestorePlayerProfile;
                    friendCallsign = p.callsign || friendCallsign;
                    online = Boolean(p.online);
                    activeRoomCode = p.activeRoomCode || '';
                    level = Number(p.level || 1);
                    friendProfileCache.set(friendUid, {
                      callsign: friendCallsign,
                      online,
                      activeRoomCode,
                      level,
                      fetchedAt: now,
                    });
                  }
                } catch {
                  // fallback to cached friendship metadata
                }
              }
            }
            return {
              friendshipId: d.id,
              friendUid,
              friendCallsign,
              online,
              activeRoomCode,
              level,
            };
          }),
        );
        callbacks.onFriends(rows.filter((r) => Boolean(r.friendUid)));
      },
      (err) => console.warn('Friends listener error:', err),
    ),
  );

  const qRequests = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    where('status', '==', 'pending'),
    limit(20),
  );
  unsubs.push(
    onSnapshot(
      qRequests,
      (snap) => {
        const list: FriendRequestRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FriendRequestRecord, 'id'>),
        }));
        callbacks.onIncomingRequests(list);
      },
      (err) => console.warn('Friend requests listener error:', err),
    ),
  );

  const qInvites = query(
    collection(db, 'squadInvites'),
    where('toUid', '==', uid),
    where('status', '==', 'pending'),
    limit(20),
  );
  unsubs.push(
    onSnapshot(
      qInvites,
      (snap) => {
        const list: SquadInviteRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SquadInviteRecord, 'id'>),
        }));
        callbacks.onIncomingInvites(list);
      },
      (err) => console.warn('Squad invites listener error:', err),
    ),
  );

  return () => {
    for (const u of unsubs) u();
  };
}
