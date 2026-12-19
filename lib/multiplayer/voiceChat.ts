'use client';

import type { MultiplayerClient, VoiceSignalPayload } from './client';

export interface VoicePeerState {
  peerId: string;
  connected: boolean;
  mutedBySelf: boolean;
  mutedLocally: boolean;
  speaking: boolean;
}

export interface SquadVoiceSnapshot {
  joined: boolean;
  micMuted: boolean;
  localSpeaking: boolean;
  error: string | null;
  peers: VoicePeerState[];
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface PeerEntry {
  pc: RTCPeerConnection;
  audioEl: HTMLAudioElement;
  analyser: AnalyserNode | null;
  sourceNode: MediaStreamAudioSourceNode | null;
  mutedBySelf: boolean;
  mutedLocally: boolean;
  speaking: boolean;
  connected: boolean;
}

export class SquadVoiceChat {
  private mp: MultiplayerClient;
  private onState: (snapshot: SquadVoiceSnapshot) => void;
  private unsubSignal: (() => void) | null = null;
  private localStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private vadTimer: number | null = null;
  private peers = new Map<string, PeerEntry>();

  private joined = false;
  private micMuted = false;
  private localSpeaking = false;
  private outputVolume = 0.8;
  private error: string | null = null;

  constructor(mp: MultiplayerClient, onState: (snapshot: SquadVoiceSnapshot) => void) {
    this.mp = mp;
    this.onState = onState;
    this.unsubSignal = this.mp.addVoiceListener((payload) => {
      void this.handleSignal(payload);
    });
  }

  setOutputVolume(vol: number): void {
    this.outputVolume = Math.max(0, Math.min(1, vol));
    for (const entry of this.peers.values()) {
      entry.audioEl.volume = entry.mutedLocally ? 0 : this.outputVolume;
    }
  }

  async joinVoice(): Promise<void> {
    if (this.joined) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.error = 'Microphone API unavailable in this browser context.';
      this.emit();
      return;
    }
    this.error = null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.localStream = stream;
      this.joined = true;
      this.micMuted = false;
      this.setupLocalVad(stream);
      this.mp.sendVoiceMessage({ type: 'voice:join', muted: false });
      this.emit();
    } catch (err) {
      this.error = err instanceof Error ? err.message : 'Microphone permission denied.';
      this.emit();
    }
  }

  leaveVoice(): void {
    if (this.joined) {
      this.mp.sendVoiceMessage({ type: 'voice:leave' });
    }
    this.joined = false;
    this.localSpeaking = false;
    this.error = null;

    if (this.vadTimer !== null) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    for (const peerId of Array.from(this.peers.keys())) {
      this.removePeer(peerId);
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) track.stop();
      this.localStream = null;
    }
    this.localAnalyser = null;
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.emit();
  }

  toggleMicMute(): boolean {
    this.micMuted = !this.micMuted;
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !this.micMuted;
      }
    }
    if (this.micMuted) this.localSpeaking = false;
    if (this.joined) {
      this.mp.sendVoiceMessage({ type: 'voice:mute', muted: this.micMuted });
    }
    this.emit();
    return this.micMuted;
  }

  togglePeerLocalMute(peerId: string): void {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    entry.mutedLocally = !entry.mutedLocally;
    entry.audioEl.volume = entry.mutedLocally ? 0 : this.outputVolume;
    this.emit();
  }

  dispose(): void {
    this.leaveVoice();
    this.unsubSignal?.();
    this.unsubSignal = null;
  }

  private setupLocalVad(stream: MediaStream): void {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = new AudioCtx();
      const src = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      this.localAnalyser = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      this.vadTimer = window.setInterval(() => {
        let changed = false;
        if (this.localAnalyser && !this.micMuted) {
          this.localAnalyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          const speakingNow = avg > 14;
          if (speakingNow !== this.localSpeaking) {
            this.localSpeaking = speakingNow;
            changed = true;
          }
        } else if (this.localSpeaking) {
          this.localSpeaking = false;
          changed = true;
        }

        for (const entry of this.peers.values()) {
          if (entry.analyser && !entry.mutedBySelf && !entry.mutedLocally) {
            entry.analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / data.length;
            const peerSpeaking = avg > 12;
            if (peerSpeaking !== entry.speaking) {
              entry.speaking = peerSpeaking;
              changed = true;
            }
          } else if (entry.speaking) {
            entry.speaking = false;
            changed = true;
          }
        }

        if (changed) this.emit();
      }, 180);
    } catch {
      // VAD optional
    }
  }

  private getOrCreatePeer(peerId: string): PeerEntry {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.volume = this.outputVolume;

    const entry: PeerEntry = {
      pc,
      audioEl,
      analyser: null,
      sourceNode: null,
      mutedBySelf: false,
      mutedLocally: false,
      speaking: false,
      connected: false,
    };

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.mp.sendVoiceMessage({
          type: 'voice:ice',
          targetId: peerId,
          candidate: ev.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      entry.connected = pc.connectionState === 'connected';
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.removePeer(peerId);
      } else {
        this.emit();
      }
    };

    pc.ontrack = (ev) => {
      const [remoteStream] = ev.streams;
      if (!remoteStream) return;
      entry.audioEl.srcObject = remoteStream;
      void entry.audioEl.play().catch(() => {});
      if (this.audioCtx && !entry.analyser) {
        try {
          const src = this.audioCtx.createMediaStreamSource(remoteStream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          entry.sourceNode = src;
          entry.analyser = analyser;
        } catch {
          // ignore
        }
      }
      this.emit();
    };

    this.peers.set(peerId, entry);
    return entry;
  }

  private removePeer(peerId: string): void {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    try {
      entry.pc.close();
      entry.audioEl.srcObject = null;
      entry.sourceNode?.disconnect();
    } catch {
      // ignore
    }
    this.peers.delete(peerId);
    this.emit();
  }

  private async handleSignal(payload: VoiceSignalPayload): Promise<void> {
    if (!this.joined || !payload.fromId) return;
    const peerId = payload.fromId;

    if (payload.type === 'voice:leave') {
      this.removePeer(peerId);
      return;
    }

    if (payload.type === 'voice:mute') {
      const entry = this.peers.get(peerId);
      if (entry) {
        entry.mutedBySelf = Boolean(payload.muted);
        this.emit();
      }
      return;
    }

    if (payload.type === 'voice:join') {
      const entry = this.getOrCreatePeer(peerId);
      entry.mutedBySelf = Boolean(payload.muted);
      try {
        const offer = await entry.pc.createOffer();
        await entry.pc.setLocalDescription(offer);
        this.mp.sendVoiceMessage({
          type: 'voice:offer',
          targetId: peerId,
          sdp: offer,
        });
      } catch (err) {
        console.warn('Voice offer failed:', err);
      }
      this.emit();
      return;
    }

    if (payload.type === 'voice:offer' && payload.sdp) {
      const entry = this.getOrCreatePeer(peerId);
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        this.mp.sendVoiceMessage({
          type: 'voice:answer',
          targetId: peerId,
          sdp: answer,
        });
      } catch (err) {
        console.warn('Voice answer failed:', err);
      }
      return;
    }

    if (payload.type === 'voice:answer' && payload.sdp) {
      const entry = this.peers.get(peerId);
      if (!entry) return;
      try {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      } catch (err) {
        console.warn('Voice setRemoteDescription failed:', err);
      }
      return;
    }

    if (payload.type === 'voice:ice' && payload.candidate) {
      const entry = this.peers.get(peerId);
      if (!entry) return;
      try {
        await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
      } catch {
        // ignore transient ICE race
      }
    }
  }

  private emit(): void {
    const peers: VoicePeerState[] = Array.from(this.peers.entries()).map(([peerId, e]) => ({
      peerId,
      connected: e.connected,
      mutedBySelf: e.mutedBySelf,
      mutedLocally: e.mutedLocally,
      speaking: e.speaking,
    }));
    this.onState({
      joined: this.joined,
      micMuted: this.micMuted,
      localSpeaking: this.localSpeaking,
      error: this.error,
      peers,
    });
  }
}
