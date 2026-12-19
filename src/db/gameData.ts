import { desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { matchHistory, users } from './schema.ts';

export interface LoadoutPatch {
  callsign?: string;
  selectedOperator?: string;
  selectedSkin?: string;
  selectedWeapon?: string;
  selectedWeaponSkin?: string;
  selectedVehicle?: string;
  selectedVehicleSkin?: string;
  selectedMap?: string;
}

export interface MatchSubmission {
  mode: string;
  mapTheme: string;
  operatorId: string;
  weaponId: string;
  kills: number;
  headshots: number;
  damageDealt: number;
  durationSec: number;
  outcome: 'victory' | 'defeat';
}

export async function getOrCreateProfile(uid: string, email: string, fallbackName?: string) {
  try {
    const cleanCallsign =
      (fallbackName || email.split('@')[0] || 'OPERATOR')
        .replace(/[^a-zA-Z0-9 _-]/g, '')
        .trim()
        .slice(0, 18) || 'OPERATOR';

    const rows = await db
      .insert(users)
      .values({
        uid,
        email,
        callsign: cleanCallsign.toUpperCase(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    return rows[0];
  } catch (error) {
    console.error('Database profile upsert failed:', error);
    throw new Error('Failed to load player profile.', { cause: error });
  }
}

export async function updateProfileLoadout(uid: string, patch: LoadoutPatch) {
  try {
    const updateSet: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof patch.callsign === 'string' && patch.callsign.trim().length > 0) {
      updateSet.callsign = patch.callsign.trim().slice(0, 20);
    }
    if (typeof patch.selectedOperator === 'string') updateSet.selectedOperator = patch.selectedOperator.slice(0, 32);
    if (typeof patch.selectedSkin === 'string') updateSet.selectedSkin = patch.selectedSkin.slice(0, 32);
    if (typeof patch.selectedWeapon === 'string') updateSet.selectedWeapon = patch.selectedWeapon.slice(0, 32);
    if (typeof patch.selectedWeaponSkin === 'string') updateSet.selectedWeaponSkin = patch.selectedWeaponSkin.slice(0, 32);
    if (typeof patch.selectedVehicle === 'string') updateSet.selectedVehicle = patch.selectedVehicle.slice(0, 32);
    if (typeof patch.selectedVehicleSkin === 'string') updateSet.selectedVehicleSkin = patch.selectedVehicleSkin.slice(0, 32);
    if (typeof patch.selectedMap === 'string') updateSet.selectedMap = patch.selectedMap.slice(0, 32);

    const rows = await db.update(users).set(updateSet).where(eq(users.uid, uid)).returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database loadout update failed:', error);
    throw new Error('Failed to save loadout.', { cause: error });
  }
}

export async function recordMatchResult(uid: string, email: string, data: MatchSubmission) {
  try {
    const user = await getOrCreateProfile(uid, email);
    const kills = Math.max(0, Math.min(999, Math.round(data.kills)));
    const headshots = Math.max(0, Math.min(kills, Math.round(data.headshots)));
    const damageDealt = Math.max(0, Math.min(500000, Math.round(data.damageDealt)));
    const durationSec = Math.max(1, Math.min(7200, Math.round(data.durationSec)));

    const inserted = await db
      .insert(matchHistory)
      .values({
        userId: user.id,
        mode: data.mode.slice(0, 20),
        mapTheme: data.mapTheme.slice(0, 32),
        operatorId: data.operatorId.slice(0, 32),
        weaponId: data.weaponId.slice(0, 32),
        kills,
        headshots,
        damageDealt,
        durationSec,
        outcome: data.outcome,
      })
      .returning();

    const updatedUsers = await db
      .update(users)
      .set({
        totalKills: sql`${users.totalKills} + ${kills}`,
        totalHeadshots: sql`${users.totalHeadshots} + ${headshots}`,
        matchesPlayed: sql`${users.matchesPlayed} + 1`,
        totalWins: sql`${users.totalWins} + ${data.outcome === 'victory' ? 1 : 0}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    return { match: inserted[0], profile: updatedUsers[0] };
  } catch (error) {
    console.error('Database match insert failed:', error);
    throw new Error('Failed to record match result.', { cause: error });
  }
}

export async function getRecentMatchesForUid(uid: string, limit = 10) {
  try {
    return await db
      .select({
        id: matchHistory.id,
        mode: matchHistory.mode,
        mapTheme: matchHistory.mapTheme,
        operatorId: matchHistory.operatorId,
        weaponId: matchHistory.weaponId,
        kills: matchHistory.kills,
        headshots: matchHistory.headshots,
        damageDealt: matchHistory.damageDealt,
        durationSec: matchHistory.durationSec,
        outcome: matchHistory.outcome,
        createdAt: matchHistory.createdAt,
      })
      .from(matchHistory)
      .innerJoin(users, eq(matchHistory.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(matchHistory.createdAt))
      .limit(limit);
  } catch (error) {
    console.error('Database match query failed:', error);
    throw new Error('Failed to load match history.', { cause: error });
  }
}

export async function getGlobalLeaderboard(limit = 12) {
  try {
    return await db
      .select({
        callsign: users.callsign,
        selectedOperator: users.selectedOperator,
        totalKills: users.totalKills,
        totalHeadshots: users.totalHeadshots,
        totalWins: users.totalWins,
        matchesPlayed: users.matchesPlayed,
      })
      .from(users)
      .orderBy(desc(users.totalKills), desc(users.totalWins))
      .limit(limit);
  } catch (error) {
    console.error('Database leaderboard query failed:', error);
    throw new Error('Failed to load leaderboard.', { cause: error });
  }
}
