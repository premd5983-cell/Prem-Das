import {
  MapThemeId,
  OperatorId,
  OperatorSkinId,
  PlayerPhase,
  RemotePlayerRenderState,
  WeaponId,
} from '@/lib/world/types';

export interface PublicRoomSummary {
  code: string;
  mode: 'coop' | '1v1';
  region?: string;
  mapThemeId?: MapThemeId;
  players: number;
  maxPlayers: number;
}

export interface CombatHitPayload {
  attackerId: string;
  targetId: string;
  damage: number;
  headshot: boolean;
  remainingHp: number;
  killed: boolean;
  hitPos?: [number, number, number];
  scores: Array<{ id: string; name: string; kills: number; deaths: number }>;
}

export interface VoiceSignalPayload {
  type: 'voice:join' | 'voice:leave' | 'voice:mute' | 'voice:offer' | 'voice:answer' | 'voice:ice';
  fromId: string;
  targetId?: string;
  muted?: boolean;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export interface MultiplayerCallbacks {
  onStatusChange?: (status: 'disconnected' | 'connecting' | 'connected') => void;
  onPingUpdate?: (ms: number) => void;
  onRoomList?: (rooms: PublicRoomSummary[]) => void;
  onRoomJoined?: (payload: {
    code: string;
    mode: 'coop' | '1v1';
    region?: string;
    mapThemeId?: MapThemeId;
    hostId?: string;
    playerId: string;
    players: RemotePlayerRenderState[];
    sharedBotKills: number;
  }) => void;
  onRoomLeft?: (code: string) => void;
  onHostChanged?: (hostId: string) => void;
  onPlayerReadyChange?: (playerId: string, ready: boolean) => void;
  onRoomStart?: (payload: { hostId: string; mode: 'coop' | '1v1'; mapThemeId?: MapThemeId }) => void;
  onVoiceSignal?: (payload: VoiceSignalPayload) => void;
  onRoomError?: (message: string) => void;
  onRemotePlayersChange?: (players: RemotePlayerRenderState[]) => void;
  onRemoteFire?: (payload: {
    playerId: string;
    origin?: [number, number, number];
    target?: [number, number, number];
    weaponId?: WeaponId;
  }) => void;
  onBotKillShared?: (payload: { playerId: string; sharedBotKills: number; botId?: string }) => void;
  onCombatHit?: (payload: CombatHitPayload) => void;
  onPlayerRespawn?: (player: RemotePlayerRenderState) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks;
  private playerId: string;
  private remotePlayers = new Map<string, RemotePlayerRenderState>();
  private voiceListeners = new Set<(payload: VoiceSignalPayload) => void>();
  private lastSendMs = 0;
  private closedManually = false;
  private pendingMessages: string[] = [];
  private pingTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;

  public roomCode: string | null = null;
  public roomMode: 'coop' | '1v1' = 'coop';
  public hostId: string | null = null;
  public pingMs: number | null = null;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
    this.playerId = `op_${Math.random().toString(36).slice(2, 9)}`;
  }

  getLocalPlayerId(): string {
    return this.playerId;
  }

  addVoiceListener(fn: (payload: VoiceSignalPayload) => void): () => void {
    this.voiceListeners.add(fn);
    return () => {
      this.voiceListeners.delete(fn);
    };
  }

  connect(): void {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.closedManually = false;
    this.callbacks.onStatusChange?.('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/multiplayer`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.closedManually || this.ws !== ws) {
          ws.close();
          return;
        }
        this.reconnectAttempts = 0;
        this.callbacks.onStatusChange?.('connected');
        while (this.pendingMessages.length > 0) {
          const msg = this.pendingMessages.shift();
          if (msg) ws.send(msg);
        }
        this.requestRoomList();
        this.sendPing();
        if (this.pingTimer) window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(() => {
          if (typeof document === 'undefined' || !document.hidden) this.sendPing();
        }, 10000);
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        this.handleMessage(msg);
      };

      ws.onclose = () => {
        if (this.ws === ws) this.ws = null;
        if (this.pingTimer) {
          window.clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        this.callbacks.onStatusChange?.('disconnected');
        if (!this.closedManually && this.reconnectAttempts < 3) {
          const delay = Math.min(20000, 4000 * Math.pow(2, this.reconnectAttempts));
          this.reconnectAttempts += 1;
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            if (!this.closedManually && (typeof document === 'undefined' || !document.hidden)) {
              this.connect();
            }
          }, delay);
        }
      };

      ws.onerror = () => {
        // onclose handles status update and reconnect
      };
    } catch {
      this.callbacks.onStatusChange?.('disconnected');
    }
  }

  disconnect(): void {
    this.closedManually = true;
    this.roomCode = null;
    this.hostId = null;
    this.remotePlayers.clear();
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.CONNECTING) {
        // Defer close until handshake finishes to avoid premature-abort browser warnings
        ws.onopen = () => {
          try {
            ws.close();
          } catch {
            // ignore
          }
        };
      } else if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    }
    this.callbacks.onStatusChange?.('disconnected');
  }

  sendPing(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'ping', ts: performance.now() }));
  }

  private sendRaw(payload: Record<string, unknown>): void {
    const raw = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(raw);
    } else {
      if (this.pendingMessages.length >= 16) this.pendingMessages.shift();
      this.pendingMessages.push(raw);
      if (!this.ws) this.connect();
    }
  }

  requestRoomList(): void {
    this.sendRaw({ type: 'room:list' });
  }

  createRoom(params: {
    mode: 'coop' | '1v1';
    region?: string;
    mapThemeId?: MapThemeId;
    name: string;
    operatorId: OperatorId;
    skinId: OperatorSkinId;
    weaponId: WeaponId;
  }): void {
    this.sendRaw({
      type: 'room:create',
      playerId: this.playerId,
      ...params,
    });
  }

  joinRoom(params: {
    code: string;
    mode: 'coop' | '1v1';
    region?: string;
    mapThemeId?: MapThemeId;
    name: string;
    operatorId: OperatorId;
    skinId: OperatorSkinId;
    weaponId: WeaponId;
  }): void {
    this.sendRaw({
      type: 'room:join',
      playerId: this.playerId,
      ...params,
    });
  }

  leaveRoom(): void {
    const oldCode = this.roomCode;
    this.roomCode = null;
    this.hostId = null;
    this.remotePlayers.clear();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    this.emitRemotePlayers();
    if (oldCode) this.callbacks.onRoomLeft?.(oldCode);
  }

  setReady(ready: boolean): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'player:ready', ready }));
  }

  startRoomMatch(mapThemeId?: MapThemeId): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'room:start', mapThemeId }));
  }

  sendVoiceMessage(payload: Omit<VoiceSignalPayload, 'fromId'>): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  sendPlayerState(state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    phase: PlayerPhase;
    operatorId: OperatorId;
    skinId: OperatorSkinId;
    weaponId: WeaponId;
    isFiring: boolean;
    isReloading: boolean;
    inVehicle: boolean;
  }): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendMs < 65) return;
    this.lastSendMs = now;
    this.ws.send(JSON.stringify({ type: 'player:update', state }));
  }

  sendFire(origin: [number, number, number], target: [number, number, number], weaponId: WeaponId): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'combat:fire', origin, target, weaponId }));
  }

  sendBotKill(botId: string): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'combat:bot_kill', botId }));
  }

  sendPvpDamage(targetId: string, damage: number, headshot: boolean, hitPos: [number, number, number]): void {
    if (!this.roomCode || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'combat:damage', targetId, damage, headshot, hitPos }));
  }

  getRemotePlayers(): RemotePlayerRenderState[] {
    return Array.from(this.remotePlayers.values());
  }

  private emitRemotePlayers() {
    this.callbacks.onRemotePlayersChange?.(this.getRemotePlayers());
  }

  private handleMessage(msg: Record<string, unknown>) {
    const type = String(msg.type || '');

    if (type === 'pong') {
      const sentTs = Number(msg.ts);
      if (Number.isFinite(sentTs)) {
        const rtt = Math.max(1, Math.round(performance.now() - sentTs));
        this.pingMs = rtt;
        this.callbacks.onPingUpdate?.(rtt);
      }
      return;
    }

    if (type === 'room:list') {
      this.callbacks.onRoomList?.((msg.rooms as PublicRoomSummary[]) || []);
      return;
    }

    if (type === 'room:error') {
      this.callbacks.onRoomError?.(String(msg.message || 'Could not join room'));
      return;
    }

    if (type === 'room:left') {
      this.roomCode = null;
      this.hostId = null;
      this.remotePlayers.clear();
      this.emitRemotePlayers();
      this.callbacks.onRoomLeft?.(String(msg.code || ''));
      return;
    }

    if (type === 'room:host_changed') {
      const hostId = String(msg.hostId || '');
      this.hostId = hostId;
      this.callbacks.onHostChanged?.(hostId);
      return;
    }

    if (type === 'player:ready') {
      const pid = String(msg.playerId || '');
      const ready = Boolean(msg.ready);
      const target = this.remotePlayers.get(pid);
      if (target) {
        target.ready = ready;
        this.emitRemotePlayers();
      }
      this.callbacks.onPlayerReadyChange?.(pid, ready);
      return;
    }

    if (type === 'room:start') {
      this.callbacks.onRoomStart?.({
        hostId: String(msg.hostId || ''),
        mode: msg.mode === '1v1' ? '1v1' : 'coop',
        mapThemeId: msg.mapThemeId as MapThemeId | undefined,
      });
      return;
    }

    if (
      type === 'voice:join' ||
      type === 'voice:leave' ||
      type === 'voice:mute' ||
      type === 'voice:offer' ||
      type === 'voice:answer' ||
      type === 'voice:ice'
    ) {
      const payload = msg as unknown as VoiceSignalPayload;
      this.callbacks.onVoiceSignal?.(payload);
      for (const listener of this.voiceListeners) listener(payload);
      return;
    }

    if (type === 'room:joined') {
      const code = String(msg.code || '');
      const mode = msg.mode === '1v1' ? '1v1' : 'coop';
      const region = typeof msg.region === 'string' ? msg.region : 'asia-se';
      const mapThemeId = msg.mapThemeId as MapThemeId | undefined;
      const hostId = typeof msg.hostId === 'string' ? msg.hostId : undefined;
      const playerId = String(msg.playerId || this.playerId);
      const players = (msg.players as RemotePlayerRenderState[]) || [];
      this.roomCode = code;
      this.roomMode = mode;
      this.hostId = hostId || null;
      this.playerId = playerId;
      this.remotePlayers.clear();
      for (const p of players) {
        if (p.id !== this.playerId) {
          this.remotePlayers.set(p.id, p);
        }
      }
      this.callbacks.onRoomJoined?.({
        code,
        mode,
        region,
        mapThemeId,
        hostId,
        playerId,
        players,
        sharedBotKills: Number(msg.sharedBotKills || 0),
      });
      this.emitRemotePlayers();
      return;
    }

    if (type === 'player:joined') {
      const p = msg.player as RemotePlayerRenderState | undefined;
      if (p && p.id !== this.playerId) {
        this.remotePlayers.set(p.id, p);
        this.emitRemotePlayers();
      }
      return;
    }

    if (type === 'player:left') {
      const id = String(msg.playerId || '');
      if (this.remotePlayers.delete(id)) {
        this.emitRemotePlayers();
      }
      return;
    }

    if (type === 'player:state') {
      const p = msg.player as RemotePlayerRenderState | undefined;
      if (p && p.id !== this.playerId) {
        this.remotePlayers.set(p.id, p);
        this.emitRemotePlayers();
      }
      return;
    }

    if (type === 'combat:fire') {
      this.callbacks.onRemoteFire?.({
        playerId: String(msg.playerId || ''),
        origin: msg.origin as [number, number, number] | undefined,
        target: msg.target as [number, number, number] | undefined,
        weaponId: msg.weaponId as WeaponId | undefined,
      });
      return;
    }

    if (type === 'room:bot_kill') {
      this.callbacks.onBotKillShared?.({
        playerId: String(msg.playerId || ''),
        sharedBotKills: Number(msg.sharedBotKills || 0),
        botId: msg.botId ? String(msg.botId) : undefined,
      });
      return;
    }

    if (type === 'combat:hit') {
      const payload = msg as unknown as CombatHitPayload;
      const target = this.remotePlayers.get(payload.targetId);
      if (target) {
        target.hp = payload.remainingHp;
        this.emitRemotePlayers();
      }
      this.callbacks.onCombatHit?.(payload);
      return;
    }

    if (type === 'player:respawn') {
      const p = msg.player as RemotePlayerRenderState | undefined;
      if (p) {
        if (p.id !== this.playerId) {
          this.remotePlayers.set(p.id, p);
          this.emitRemotePlayers();
        }
        this.callbacks.onPlayerRespawn?.(p);
      }
    }
  }
}
