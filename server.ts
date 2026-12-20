import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import next from 'next';
import { WebSocket, WebSocketServer } from 'ws';

const hasProdBuild = existsSync(join(process.cwd(), '.next', 'BUILD_ID'));
const dev =
  process.env.NODE_ENV === 'development' ||
  (!hasProdBuild && process.env.NODE_ENV !== 'production');
const port = parseInt(process.env.PORT || '3000', 10);
const hostname = '0.0.0.0';

interface PlayerNetState {
  id: string;
  name: string;
  operatorId: string;
  skinId: string;
  weaponId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  phase: 'plane' | 'skydive' | 'parachute' | 'ground' | 'driving';
  hp: number;
  kills: number;
  deaths: number;
  isFiring: boolean;
  isReloading: boolean;
  inVehicle: boolean;
  ready: boolean;
}

interface Room {
  code: string;
  mode: 'coop' | '1v1';
  region: string;
  mapThemeId: string;
  hostId: string;
  createdAt: number;
  lastActivityAt: number;
  players: Map<string, { ws: WebSocket; state: PlayerNetState }>;
  sharedBotKills: number;
}

const rooms = new Map<string, Room>();
const ROOM_TTL_MS = 60 * 60 * 1000; // 1 hour stale room cleanup

const ttlTimer = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.players.size === 0 || now - room.lastActivityAt > ROOM_TTL_MS) {
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000);
ttlTimer.unref();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function safeSend(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // ignore half-closed socket write errors
    }
  }
}

function broadcastRoom(room: Room, payload: unknown, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const [pid, member] of room.players) {
    if (pid === excludeId) continue;
    if (member.ws.readyState === WebSocket.OPEN) {
      try {
        member.ws.send(raw);
      } catch {
        // ignore half-closed socket write errors
      }
    }
  }
}

function getPublicRoomList() {
  const list: Array<{
    code: string;
    mode: 'coop' | '1v1';
    region: string;
    mapThemeId: string;
    players: number;
    maxPlayers: number;
  }> = [];
  for (const room of rooms.values()) {
    const maxPlayers = room.mode === '1v1' ? 2 : 4;
    if (room.players.size > 0 && room.players.size < maxPlayers) {
      list.push({
        code: room.code,
        mode: room.mode,
        region: room.region,
        mapThemeId: room.mapThemeId,
        players: room.players.size,
        maxPlayers,
      });
    }
  }
  return list;
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

let nextReady = false;
const readyPromise = app.prepare().then(() => {
  nextReady = true;
});
readyPromise.catch((err) => {
  console.error('Failed to prepare Next.js app:', err);
  process.exit(1);
});

const server = createServer((req, res) => {
  if (req.url === '/api/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify({ ok: true, ready: nextReady }));
    return;
  }
  if (!nextReady) {
    readyPromise
      .then(() => handle(req, res))
      .catch((err) => {
        console.error('Request error during Next.js startup:', err);
        if (!res.headersSent) {
          res.writeHead(500);
          res.end('Internal Server Error');
        }
      });
    return;
  }
  handle(req, res);
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

server.on('upgrade', (request, socket, head) => {
  const url = request.url || '';
  if (url.startsWith('/ws/multiplayer')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws) => {
  let joinedRoom: Room | null = null;
  let clientPlayerId: string | null = null;
  let lastPlayerUpdateMs = 0;

  const leaveCurrentRoom = (notifySelf = false) => {
    if (!joinedRoom || !clientPlayerId) return;
    const oldRoom = joinedRoom;
    const leavingId = clientPlayerId;
    oldRoom.players.delete(leavingId);
    oldRoom.lastActivityAt = Date.now();

    broadcastRoom(oldRoom, {
      type: 'player:left',
      playerId: leavingId,
    });
    broadcastRoom(oldRoom, {
      type: 'voice:leave',
      fromId: leavingId,
    });

    if (oldRoom.players.size === 0) {
      rooms.delete(oldRoom.code);
    } else if (oldRoom.hostId === leavingId) {
      const nextHostId = Array.from(oldRoom.players.keys())[0];
      if (nextHostId) {
        oldRoom.hostId = nextHostId;
        broadcastRoom(oldRoom, {
          type: 'room:host_changed',
          hostId: nextHostId,
        });
      }
    }

    joinedRoom = null;
    if (notifySelf) {
      safeSend(ws, { type: 'room:left', code: oldRoom.code });
    }
  };

  ws.on('message', (raw) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    const type = String(msg.type || '');

    if (type === 'ping') {
      safeSend(ws, { type: 'pong', ts: msg.ts });
      return;
    }

    if (type === 'room:list') {
      safeSend(ws, { type: 'room:list', rooms: getPublicRoomList() });
      return;
    }

    if (type === 'room:leave') {
      leaveCurrentRoom(true);
      return;
    }

    if (type === 'room:create' || type === 'room:join') {
      leaveCurrentRoom(false);
      const playerId = String(msg.playerId || `op_${Math.random().toString(36).slice(2, 8)}`);
      clientPlayerId = playerId;
      const requestedMode = msg.mode === '1v1' ? '1v1' : 'coop';
      const requestedRegion =
        typeof msg.region === 'string' && msg.region.trim() ? msg.region.trim().slice(0, 16) : 'asia-se';
      const requestedMap =
        typeof msg.mapThemeId === 'string' && msg.mapThemeId.trim() ? msg.mapThemeId.trim().slice(0, 20) : 'tokyo';

      let room: Room | undefined;
      if (type === 'room:create') {
        const code = makeRoomCode();
        room = {
          code,
          mode: requestedMode,
          region: requestedRegion,
          mapThemeId: requestedMap,
          hostId: playerId,
          createdAt: Date.now(),
          lastActivityAt: Date.now(),
          players: new Map(),
          sharedBotKills: 0,
        };
        rooms.set(code, room);
      } else {
        const code = String(msg.code || '').trim().toUpperCase();
        room = rooms.get(code);
        if (!room) {
          const fallbackCode = code.length >= 2 && code.length <= 8 ? code : makeRoomCode();
          room = {
            code: fallbackCode,
            mode: requestedMode,
            region: requestedRegion,
            mapThemeId: requestedMap,
            hostId: playerId,
            createdAt: Date.now(),
            lastActivityAt: Date.now(),
            players: new Map(),
            sharedBotKills: 0,
          };
          rooms.set(fallbackCode, room);
        }
        const maxPlayers = room.mode === '1v1' ? 2 : 4;
        if (room.players.size >= maxPlayers && !room.players.has(playerId)) {
          safeSend(ws, { type: 'room:error', message: `Room ${room.code} is full (${maxPlayers}/${maxPlayers}).` });
          return;
        }
      }

      const isSecond = room.players.size >= 1;
      const initialState: PlayerNetState = {
        id: playerId,
        name: String(msg.name || `Operator-${playerId.slice(-3).toUpperCase()}`).slice(0, 20),
        operatorId: String(msg.operatorId || 'kaelen'),
        skinId: String(msg.skinId || 'night_ops'),
        weaponId: String(msg.weaponId || 'm4a1'),
        x: room.mode === '1v1' ? (isSecond ? 18 : -18) : isSecond ? 4 : -4,
        y: 0,
        z: room.mode === '1v1' ? (isSecond ? 14 : -14) : 0,
        yaw: isSecond ? Math.PI : 0,
        pitch: 0,
        phase: 'ground',
        hp: 100,
        kills: 0,
        deaths: 0,
        isFiring: false,
        isReloading: false,
        inVehicle: false,
        ready: room.hostId === playerId,
      };

      room.players.set(playerId, { ws, state: initialState });
      room.lastActivityAt = Date.now();
      joinedRoom = room;

      const roster = Array.from(room.players.values()).map((m) => m.state);
      safeSend(ws, {
        type: 'room:joined',
        code: room.code,
        mode: room.mode,
        region: room.region,
        mapThemeId: room.mapThemeId,
        hostId: room.hostId,
        playerId,
        players: roster,
        sharedBotKills: room.sharedBotKills,
      });

      broadcastRoom(room, { type: 'player:joined', player: initialState }, playerId);
      return;
    }

    if (!joinedRoom || !clientPlayerId) return;
    joinedRoom.lastActivityAt = Date.now();

    if (type === 'player:ready') {
      const entry = joinedRoom.players.get(clientPlayerId);
      if (!entry) return;
      entry.state.ready = Boolean(msg.ready);
      broadcastRoom(joinedRoom, {
        type: 'player:ready',
        playerId: clientPlayerId,
        ready: entry.state.ready,
      });
      return;
    }

    if (type === 'room:start') {
      if (joinedRoom.hostId !== clientPlayerId) return;
      if (typeof msg.mapThemeId === 'string' && msg.mapThemeId.trim()) {
        joinedRoom.mapThemeId = msg.mapThemeId.trim().slice(0, 20);
      }
      broadcastRoom(joinedRoom, {
        type: 'room:start',
        hostId: joinedRoom.hostId,
        mode: joinedRoom.mode,
        mapThemeId: joinedRoom.mapThemeId,
      });
      return;
    }

    // Room-scoped WebRTC Voice Chat signaling
    if (type === 'voice:join' || type === 'voice:leave' || type === 'voice:mute') {
      broadcastRoom(
        joinedRoom,
        {
          type,
          fromId: clientPlayerId,
          muted: typeof msg.muted === 'boolean' ? msg.muted : undefined,
        },
        clientPlayerId,
      );
      return;
    }

    if (type === 'voice:offer' || type === 'voice:answer' || type === 'voice:ice') {
      const targetId = String(msg.targetId || '');
      const target = joinedRoom.players.get(targetId);
      if (target) {
        safeSend(target.ws, {
          type,
          fromId: clientPlayerId,
          targetId,
          sdp: msg.sdp,
          candidate: msg.candidate,
        });
      }
      return;
    }

    if (type === 'player:update') {
      const nowMs = Date.now();
      if (nowMs - lastPlayerUpdateMs < 45) return;
      lastPlayerUpdateMs = nowMs;
      const entry = joinedRoom.players.get(clientPlayerId);
      if (!entry) return;
      const patch = (msg.state || {}) as Partial<PlayerNetState>;
      const clampCoord = (v: number, min: number, max: number) =>
        Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0;
      const rawX = typeof patch.x === 'number' ? clampCoord(patch.x, -320, 320) : entry.state.x;
      const rawY = typeof patch.y === 'number' ? clampCoord(patch.y, -20, 180) : entry.state.y;
      const rawZ = typeof patch.z === 'number' ? clampCoord(patch.z, -320, 320) : entry.state.z;
      const phaseChanged = Boolean(patch.phase && patch.phase !== entry.state.phase);
      const stepDist = Math.hypot(rawX - entry.state.x, rawZ - entry.state.z);
      const allowMove = phaseChanged || entry.state.phase !== 'ground' || stepDist <= 42;
      entry.state = {
        ...entry.state,
        x: allowMove ? rawX : entry.state.x,
        y: rawY,
        z: allowMove ? rawZ : entry.state.z,
        yaw: typeof patch.yaw === 'number' && Number.isFinite(patch.yaw) ? patch.yaw : entry.state.yaw,
        pitch:
          typeof patch.pitch === 'number' && Number.isFinite(patch.pitch)
            ? Math.max(-1.45, Math.min(1.45, patch.pitch))
            : entry.state.pitch,
        phase: patch.phase || entry.state.phase,
        operatorId: patch.operatorId || entry.state.operatorId,
        skinId: patch.skinId || entry.state.skinId,
        weaponId: patch.weaponId || entry.state.weaponId,
        hp: Math.max(0, Math.min(150, entry.state.hp)),
        isFiring: Boolean(patch.isFiring),
        isReloading: Boolean(patch.isReloading),
        inVehicle: Boolean(patch.inVehicle),
      };
      broadcastRoom(joinedRoom, { type: 'player:state', player: entry.state }, clientPlayerId);
      return;
    }

    if (type === 'tactical:ping') {
      const px = typeof msg.x === 'number' && Number.isFinite(msg.x) ? Math.max(-320, Math.min(320, msg.x)) : 0;
      const py = typeof msg.y === 'number' && Number.isFinite(msg.y) ? Math.max(-20, Math.min(180, msg.y)) : 0;
      const pz = typeof msg.z === 'number' && Number.isFinite(msg.z) ? Math.max(-320, Math.min(320, msg.z)) : 0;
      broadcastRoom(
        joinedRoom,
        {
          type: 'tactical:ping',
          playerId: clientPlayerId,
          x: px,
          y: py,
          z: pz,
          kind: msg.kind === 'enemy' || msg.kind === 'loot' ? msg.kind : 'move',
        },
        clientPlayerId,
      );
      return;
    }

    if (type === 'player:emote') {
      broadcastRoom(
        joinedRoom,
        {
          type: 'player:emote',
          playerId: clientPlayerId,
          emote: String(msg.emote || 'salute').slice(0, 24),
        },
        clientPlayerId,
      );
      return;
    }

    if (type === 'combat:fire') {
      broadcastRoom(
        joinedRoom,
        {
          type: 'combat:fire',
          playerId: clientPlayerId,
          origin: msg.origin,
          target: msg.target,
          weaponId: msg.weaponId,
        },
        clientPlayerId,
      );
      return;
    }

    if (type === 'combat:bot_kill') {
      joinedRoom.sharedBotKills += 1;
      const entry = joinedRoom.players.get(clientPlayerId);
      if (entry) entry.state.kills += 1;
      broadcastRoom(joinedRoom, {
        type: 'room:bot_kill',
        playerId: clientPlayerId,
        sharedBotKills: joinedRoom.sharedBotKills,
        botId: msg.botId,
      });
      return;
    }

    if (type === 'combat:damage' && joinedRoom.mode === '1v1') {
      const targetId = String(msg.targetId || '');
      const dmg = Math.max(1, Math.min(180, Number(msg.damage || 0)));
      const headshot = Boolean(msg.headshot);
      const targetEntry = joinedRoom.players.get(targetId);
      const attackerEntry = joinedRoom.players.get(clientPlayerId);
      if (!targetEntry || !attackerEntry || targetEntry.state.hp <= 0) return;

      targetEntry.state.hp = Math.max(0, targetEntry.state.hp - dmg);
      const killed = targetEntry.state.hp <= 0;
      if (killed) {
        attackerEntry.state.kills += 1;
        targetEntry.state.deaths += 1;
      }

      broadcastRoom(joinedRoom, {
        type: 'combat:hit',
        attackerId: clientPlayerId,
        targetId,
        damage: dmg,
        headshot,
        remainingHp: targetEntry.state.hp,
        killed,
        hitPos: msg.hitPos,
        scores: Array.from(joinedRoom.players.values()).map((m) => ({
          id: m.state.id,
          name: m.state.name,
          kills: m.state.kills,
          deaths: m.state.deaths,
        })),
      });

      if (killed) {
        const roomRef = joinedRoom;
        setTimeout(() => {
          const m = roomRef.players.get(targetId);
          if (!m) return;
          m.state.hp = 100;
          m.state.x = (Math.random() > 0.5 ? 1 : -1) * (16 + Math.random() * 10);
          m.state.z = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 10);
          m.state.y = 0;
          broadcastRoom(roomRef, {
            type: 'player:respawn',
            player: m.state,
          });
        }, 3000);
      }
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom(false);
  });
});

server.listen(port, hostname, () => {
  console.log(`IRON REGIME server + WebSocket multiplayer ready on http://${hostname}:${port}`);
});

const shutdown = () => {
  wss.clients.forEach((client) => {
    try {
      client.terminate();
    } catch {
      // ignore
    }
  });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
