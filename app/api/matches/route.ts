import { NextResponse } from 'next/server';
import { verifyBearerRequest } from '../../../src/lib/auth-server.ts';
import {
  getGlobalLeaderboard,
  recordMatchResult,
  type MatchSubmission,
} from '../../../src/db/gameData.ts';

export async function GET() {
  try {
    const leaderboard = await getGlobalLeaderboard(12);
    return NextResponse.json({ leaderboard });
  } catch (error) {
    console.error('GET /api/matches leaderboard failed:', error);
    return NextResponse.json({ error: 'Failed to load leaderboard' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const decoded = await verifyBearerRequest(req);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await req.json()) as Partial<MatchSubmission>;
    if (!body.mode || !body.mapTheme || !body.operatorId || !body.weaponId) {
      return NextResponse.json({ error: 'Missing required match fields' }, { status: 400 });
    }
    const outcome = body.outcome === 'victory' ? 'victory' : 'defeat';
    const result = await recordMatchResult(
      decoded.uid,
      decoded.email ?? `${decoded.uid}@ironreign.local`,
      {
        mode: String(body.mode),
        mapTheme: String(body.mapTheme),
        operatorId: String(body.operatorId),
        weaponId: String(body.weaponId),
        kills: Number(body.kills || 0),
        headshots: Number(body.headshots || 0),
        damageDealt: Number(body.damageDealt || 0),
        durationSec: Number(body.durationSec || 1),
        outcome,
      },
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('POST /api/matches failed:', error);
    return NextResponse.json({ error: 'Failed to record match' }, { status: 500 });
  }
}
