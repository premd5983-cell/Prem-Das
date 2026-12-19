import { NextResponse } from 'next/server';
import { verifyBearerRequest } from '../../../src/lib/auth-server.ts';
import {
  getOrCreateProfile,
  getRecentMatchesForUid,
  updateProfileLoadout,
  type LoadoutPatch,
} from '../../../src/db/gameData.ts';

export async function GET(req: Request) {
  try {
    const decoded = await verifyBearerRequest(req);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const profile = await getOrCreateProfile(
      decoded.uid,
      decoded.email ?? `${decoded.uid}@ironreign.local`,
      typeof decoded.name === 'string' ? decoded.name : undefined,
    );
    const recentMatches = await getRecentMatchesForUid(decoded.uid, 8);
    return NextResponse.json({ profile, recentMatches });
  } catch (error) {
    console.error('GET /api/profile failed:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const decoded = await verifyBearerRequest(req);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await getOrCreateProfile(
      decoded.uid,
      decoded.email ?? `${decoded.uid}@ironreign.local`,
      typeof decoded.name === 'string' ? decoded.name : undefined,
    );
    const body = (await req.json()) as LoadoutPatch;
    const profile = await updateProfileLoadout(decoded.uid, body);
    return NextResponse.json({ profile });
  } catch (error) {
    console.error('PATCH /api/profile failed:', error);
    return NextResponse.json({ error: 'Failed to save loadout' }, { status: 500 });
  }
}
