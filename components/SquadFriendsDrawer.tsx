'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  LogIn,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Search,
  Send,
  Swords,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameMode } from '@/lib/world/types';
import type { SquadVoiceSnapshot } from '@/lib/multiplayer/voiceChat';
import type { FriendRecord, FriendRequestRecord, SquadInviteRecord } from '@/lib/firebase/gameDataService';

export interface SquadFriendsDrawerProps {
  panelClassName: string;
  mode: GameMode;
  mpConnected: boolean;
  pingMs: number | null;
  mpError?: string | null;
  onClearMpError?: () => void;
  squadDrawerTab: 'room' | 'friends';
  onSquadDrawerTabChange: (tab: 'room' | 'friends') => void;
  pendingSocialCount: number;
  roomCode: string | null;
  roomMode: 'coop' | '1v1' | null;
  roomHostId?: string | null;
  localMpPlayerId?: string;
  localReady?: boolean;
  roomPlayers: Array<{ id: string; name: string; operatorId: string; ready?: boolean }>;
  isRoomHost: boolean;
  copiedCode: boolean;
  copiedInvite: boolean;
  whatsappHref: string;
  joinCodeInput: string;
  onJoinCodeInputChange: (val: string) => void;
  onCreateRoom: (mode: 'coop' | '1v1') => void;
  onJoinRoom: (code: string, mode: 'coop' | '1v1') => void;
  onLeaveRoom?: () => void;
  onToggleReady?: () => void;
  onStartRoomMatch?: () => void;
  onCopyRoomCode: () => void;
  onCopyInvite: () => void;
  voiceState: SquadVoiceSnapshot;
  onJoinVoice: () => void;
  onLeaveVoice: () => void;
  onToggleMicMute: () => void;
  onTogglePeerMute: (peerId: string) => void;
  signedInUser: { uid: string; email: string; displayName: string } | null;
  onSignInGoogle: () => void;
  friendSearchInput: string;
  onFriendSearchInputChange: (val: string) => void;
  onSearchFriends: (q: string) => void;
  socialNotice?: string | null;
  friendSearchResults: Array<{ uid: string; callsign: string; level: number; online: boolean; activeRoomCode: string }>;
  incomingSquadInvites: SquadInviteRecord[];
  incomingFriendRequests: FriendRequestRecord[];
  friends: FriendRecord[];
  onSendFriendRequest: (toUid: string, toCallsign: string) => void;
  onRespondFriendRequest: (req: FriendRequestRecord, accept: boolean) => void;
  onRemoveFriend: (friendshipId: string) => void;
  onInviteFriendToRoom: (friendUid: string) => void;
  onRespondSquadInvite: (invite: SquadInviteRecord, accept: boolean) => void;
  onClose: () => void;
}

export function SquadFriendsDrawer({
  panelClassName,
  mode,
  mpConnected,
  pingMs,
  mpError,
  onClearMpError,
  squadDrawerTab,
  onSquadDrawerTabChange,
  pendingSocialCount,
  roomCode,
  roomMode,
  roomHostId,
  localMpPlayerId,
  localReady,
  roomPlayers,
  isRoomHost,
  copiedCode,
  copiedInvite,
  whatsappHref,
  joinCodeInput,
  onJoinCodeInputChange,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onToggleReady,
  onStartRoomMatch,
  onCopyRoomCode,
  onCopyInvite,
  voiceState,
  onJoinVoice,
  onLeaveVoice,
  onToggleMicMute,
  onTogglePeerMute,
  signedInUser,
  onSignInGoogle,
  friendSearchInput,
  onFriendSearchInputChange,
  onSearchFriends,
  socialNotice,
  friendSearchResults,
  incomingSquadInvites,
  incomingFriendRequests,
  friends,
  onSendFriendRequest,
  onRespondFriendRequest,
  onRemoveFriend,
  onInviteFriendToRoom,
  onRespondSquadInvite,
  onClose,
}: SquadFriendsDrawerProps) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      data-testid="teammates-drawer"
      className={`${panelClassName} max-h-[76vh] w-[min(82vw,310px)] overflow-y-auto p-3.5 space-y-3`}
    >
      <div className="flex items-center justify-between border-b border-white/14 pb-2">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.16em] uppercase">
            <span className={`h-2 w-2 rounded-full ${mpConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span className={mpConnected ? 'text-emerald-300' : 'text-amber-300'}>
              {mpConnected ? `SQUAD READY${pingMs !== null ? ` · ${pingMs}ms` : ''}` : 'CONNECTING'}
            </span>
          </div>
          <h3 className="font-display text-xl font-extrabold tracking-wider text-white uppercase leading-tight">
            SQUAD &amp; FRIENDS
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close squad panel"
          className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/14 bg-black/45 p-1">
        <button
          type="button"
          data-testid="squad-tab-room"
          onClick={() => onSquadDrawerTabChange('room')}
          className={`rounded-md py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
            squadDrawerTab === 'room'
              ? 'bg-[#f5b027]/25 text-[#fef3c7] border border-[#fde68a]/60'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          ROOM
        </button>
        <button
          type="button"
          data-testid="squad-tab-friends"
          onClick={() => onSquadDrawerTabChange('friends')}
          className={`relative rounded-md py-1 font-mono text-[9px] font-bold uppercase cursor-pointer ${
            squadDrawerTab === 'friends'
              ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-300/60'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          FRIENDS ({friends.length})
          {pendingSocialCount > 0 && (
            <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[8px] font-black text-white">
              {pendingSocialCount}
            </span>
          )}
        </button>
      </div>

      {squadDrawerTab === 'room' ? (
        <div className="space-y-2.5">
          {mpError && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-400/50 bg-rose-950/60 px-2.5 py-1.5 font-mono text-[10px] text-rose-200">
              <span>{mpError}</span>
              {onClearMpError && (
                <button type="button" onClick={onClearMpError} className="text-rose-100 hover:text-white cursor-pointer">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="create-coop-room-btn"
              onClick={() => onCreateRoom('coop')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#fde68a]/70 bg-[#f5b027]/22 px-2.5 py-2 font-mono text-[10px] font-bold text-[#fef3c7] uppercase transition hover:bg-[#f5b027]/35 cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              CREATE CO-OP
            </button>
            <button
              type="button"
              data-testid="create-1v1-room-btn"
              onClick={() => onCreateRoom('1v1')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-300/65 bg-cyan-500/20 px-2.5 py-2 font-mono text-[10px] font-bold text-cyan-100 uppercase transition hover:bg-cyan-500/35 cursor-pointer"
            >
              <Swords className="h-3.5 w-3.5" />
              CREATE 1v1
            </button>
          </div>

          {roomCode && (
            <div
              data-testid="active-room-card"
              className="rounded-lg border border-[#fde68a]/50 bg-[#f5b027]/10 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[8px] tracking-[0.16em] text-[#fde68a] uppercase">
                    {roomMode === '1v1' ? '1v1 DUEL' : 'CO-OP SQUAD'} · {roomPlayers.length}/{roomMode === '1v1' ? 2 : 4}
                  </div>
                  <div
                    data-testid="active-room-code"
                    className="font-display text-2xl font-black tracking-[0.22em] text-white leading-none"
                  >
                    {roomCode}
                  </div>
                  {copiedCode && (
                    <div className="font-mono text-[8px] font-bold tracking-[0.12em] text-emerald-300 uppercase">
                      Code copied · share with squad
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onCopyRoomCode}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer transition ${
                      copiedCode
                        ? 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100'
                        : 'border-white/25 bg-black/45 text-white hover:border-[#fde68a]'
                    }`}
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'COPIED' : 'CODE'}
                  </button>
                  {onLeaveRoom && (
                    <button
                      type="button"
                      data-testid="leave-room-btn"
                      onClick={onLeaveRoom}
                      title="Leave Room"
                      className="rounded-md border border-rose-400/45 bg-rose-500/20 p-1.5 text-rose-100 hover:bg-rose-500/35 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {roomPlayers.length > 0 && (
                <div className="space-y-1 border-t border-white/10 pt-1.5">
                  {roomPlayers.map((pl) => {
                    const isSelf = pl.id === localMpPlayerId;
                    const isHost = pl.id === roomHostId;
                    const voicePeer = voiceState.peers.find((vp) => vp.peerId === pl.id);
                    const speaking = isSelf ? voiceState.localSpeaking : Boolean(voicePeer?.speaking);
                    const isReady = pl.ready || isHost;
                    return (
                      <div
                        key={pl.id}
                        className={`flex items-center justify-between rounded-md border px-2 py-1 font-mono text-[9px] uppercase transition ${
                          speaking
                            ? 'border-emerald-300/80 bg-emerald-500/18 text-emerald-50'
                            : 'border-white/12 bg-black/45 text-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              speaking
                                ? 'bg-emerald-300 shadow-[0_0_8px_#6ee7b7]'
                                : isReady
                                  ? 'bg-emerald-400'
                                  : 'bg-amber-400'
                            }`}
                          />
                          <span className="truncate font-bold">{pl.name}</span>
                          {isSelf && <span className="text-[8px] text-cyan-300">(YOU)</span>}
                          {isHost && <span className="text-[8px] text-[#fde68a]">(HOST)</span>}
                          {speaking && <span className="text-[7px] font-bold text-emerald-300">LIVE</span>}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {voicePeer && !isSelf && (
                            <button
                              type="button"
                              onClick={() => onTogglePeerMute(pl.id)}
                              title={voicePeer.mutedLocally ? 'Unmute Teammate' : 'Mute Teammate'}
                              className="rounded bg-white/10 p-0.5 text-slate-200 hover:bg-white/20 cursor-pointer"
                            >
                              {voicePeer.mutedLocally ? (
                                <VolumeX className="h-3 w-3 text-rose-300" />
                              ) : (
                                <Volume2 className="h-3 w-3 text-emerald-300" />
                              )}
                            </button>
                          )}
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[7px] font-bold tracking-wider ${
                              isReady
                                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                                : 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                            }`}
                          >
                            {isReady ? 'READY' : 'WAIT'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {onToggleReady && (
                  <button
                    type="button"
                    data-testid="room-ready-btn"
                    onClick={onToggleReady}
                    className={`rounded-md border py-1.5 font-mono text-[9px] font-bold uppercase cursor-pointer ${
                      localReady
                        ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                        : 'border-white/20 bg-black/45 text-slate-200 hover:border-[#fde68a]'
                    }`}
                  >
                    {localReady ? 'READY ✓' : 'SET READY'}
                  </button>
                )}
                {isRoomHost && onStartRoomMatch ? (
                  <button
                    type="button"
                    data-testid="room-start-match-btn"
                    onClick={onStartRoomMatch}
                    className="rounded-md border border-[#fde68a] bg-[#f5b027] py-1.5 font-mono text-[9px] font-black text-black uppercase hover:brightness-105 cursor-pointer"
                  >
                    START SQUAD
                  </button>
                ) : (
                  <div className="flex items-center justify-center rounded-md border border-white/12 bg-black/35 font-mono text-[8px] text-slate-300 uppercase">
                    HOST STARTS
                  </div>
                )}
              </div>

              <div
                data-testid="squad-voice-panel"
                className="rounded-md border border-cyan-300/35 bg-cyan-950/35 p-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold text-cyan-200 uppercase">
                    {voiceState.joined ? (
                      <Mic className={`h-3.5 w-3.5 ${voiceState.localSpeaking ? 'text-emerald-300' : 'text-cyan-300'}`} />
                    ) : (
                      <MicOff className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    VOICE {voiceState.joined ? `(${voiceState.peers.length + 1})` : 'OFF'}
                  </span>
                  <div className="flex items-center gap-1">
                    {voiceState.joined ? (
                      <>
                        <button
                          type="button"
                          data-testid="voice-mute-btn"
                          onClick={onToggleMicMute}
                          className={`rounded border px-2 py-0.5 font-mono text-[8px] font-bold uppercase cursor-pointer ${
                            voiceState.micMuted
                              ? 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                              : 'border-emerald-300/60 bg-emerald-500/20 text-emerald-100'
                          }`}
                        >
                          {voiceState.micMuted ? 'MUTED' : 'MIC ON'}
                        </button>
                        <button
                          type="button"
                          data-testid="voice-leave-btn"
                          onClick={onLeaveVoice}
                          className="rounded border border-rose-400/50 bg-rose-500/20 p-1 text-rose-100 hover:bg-rose-500/35 cursor-pointer"
                          title="Leave Voice Chat"
                        >
                          <PhoneOff className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid="voice-join-btn"
                        onClick={onJoinVoice}
                        className="inline-flex items-center gap-1 rounded border border-cyan-300/65 bg-cyan-500/25 px-2 py-0.5 font-mono text-[8px] font-bold text-cyan-100 uppercase hover:bg-cyan-500/40 cursor-pointer"
                      >
                        <PhoneCall className="h-3 w-3" />
                        JOIN
                      </button>
                    )}
                  </div>
                </div>
                {voiceState.error && <div className="font-mono text-[8px] text-rose-300">{voiceState.error}</div>}
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCodeInput.trim().length >= 3) {
                onJoinRoom(joinCodeInput.trim().toUpperCase(), mode === '1v1' ? '1v1' : 'coop');
              }
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              maxLength={6}
              value={joinCodeInput}
              onChange={(e) => onJoinCodeInputChange(e.target.value.toUpperCase())}
              placeholder="ENTER ROOM CODE"
              data-testid="join-room-code-input"
              className="flex-1 rounded-lg border border-white/18 bg-black/50 px-2.5 py-1.5 font-mono text-[10px] uppercase text-white placeholder:text-slate-400 focus:border-[#fde68a] focus:outline-none"
            />
            <button
              type="submit"
              data-testid="join-room-submit-btn"
              className="rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 font-mono text-[10px] font-bold text-white uppercase hover:bg-white/25 cursor-pointer"
            >
              JOIN
            </button>
          </form>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="whatsapp-share-btn"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300/75 bg-emerald-500/28 px-2.5 py-2 font-mono text-[9px] font-bold text-emerald-50 uppercase transition hover:bg-emerald-500/42"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WHATSAPP
            </a>
            <button
              type="button"
              onClick={onCopyInvite}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-black/45 px-2.5 py-2 font-mono text-[9px] font-bold text-slate-100 uppercase hover:border-[#fde68a]/60 cursor-pointer"
            >
              {copiedInvite ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedInvite ? 'COPIED' : 'COPY LINK'}
            </button>
          </div>
        </div>
      ) : (
        <div data-testid="friends-social-panel" className="space-y-2.5">
          {!signedInUser ? (
            <div className="rounded-lg border border-[#fde68a]/35 bg-[#f5b027]/10 p-3 text-center space-y-2">
              <p className="font-mono text-[10px] text-slate-200">
                Sign in with Google to add friends, see online status, and send instant squad invites.
              </p>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#fde68a]/70 bg-[#f5b027]/25 px-3 py-1.5 font-mono text-[10px] font-bold text-[#fef3c7] uppercase hover:bg-[#f5b027]/40 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                SIGN IN WITH GOOGLE
              </button>
            </div>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSearchFriends(friendSearchInput);
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={friendSearchInput}
                  onChange={(e) => onFriendSearchInputChange(e.target.value)}
                  placeholder="SEARCH CALLSIGN..."
                  data-testid="friend-search-input"
                  className="min-w-0 flex-1 rounded-lg border border-white/18 bg-black/45 px-2.5 py-1.5 font-mono text-[10px] text-white placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-cyan-300/50 bg-cyan-500/20 px-2.5 py-1.5 font-mono text-[9px] font-bold text-cyan-100 uppercase hover:bg-cyan-500/35 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>

              {socialNotice && (
                <div className="rounded-md border border-cyan-300/35 bg-cyan-500/15 px-2.5 py-1 font-mono text-[9px] text-cyan-100">
                  {socialNotice}
                </div>
              )}

              {friendSearchResults.length > 0 && (
                <div className="space-y-1 rounded-lg border border-white/12 bg-black/35 p-2">
                  <div className="font-mono text-[8px] text-cyan-200 uppercase">SEARCH RESULTS</div>
                  {friendSearchResults.map((u) => (
                    <div
                      key={u.uid}
                      className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1 font-mono text-[9px]"
                    >
                      <span className="truncate font-bold text-white uppercase">
                        {u.callsign} · LV.{u.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSendFriendRequest(u.uid, u.callsign)}
                        className="inline-flex items-center gap-1 rounded bg-emerald-500/25 px-2 py-0.5 text-[8px] font-bold text-emerald-100 uppercase hover:bg-emerald-500/40 cursor-pointer"
                      >
                        <UserPlus className="h-3 w-3" />
                        ADD
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {incomingSquadInvites.length > 0 && (
                <div className="space-y-1 rounded-lg border border-[#fde68a]/45 bg-[#f5b027]/12 p-2">
                  <div className="font-mono text-[8px] font-bold text-[#fde68a] uppercase">
                    SQUAD INVITES ({incomingSquadInvites.length})
                  </div>
                  {incomingSquadInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1.5 font-mono text-[9px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-white uppercase">{inv.fromCallsign}</div>
                        <div className="text-[8px] text-amber-200 uppercase">
                          ROOM {inv.roomCode} · {inv.mode}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => onRespondSquadInvite(inv, true)}
                          className="rounded bg-emerald-400 px-2 py-0.5 text-[8px] font-black text-black uppercase cursor-pointer"
                        >
                          JOIN
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondSquadInvite(inv, false)}
                          className="rounded bg-white/15 px-1.5 py-0.5 text-[8px] text-slate-200 uppercase cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {incomingFriendRequests.length > 0 && (
                <div className="space-y-1 rounded-lg border border-cyan-300/35 bg-cyan-500/10 p-2">
                  <div className="font-mono text-[8px] font-bold text-cyan-200 uppercase">
                    FRIEND REQUESTS ({incomingFriendRequests.length})
                  </div>
                  {incomingFriendRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 rounded bg-black/45 px-2 py-1 font-mono text-[9px]"
                    >
                      <span className="truncate font-bold text-white uppercase">{req.fromCallsign}</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => onRespondFriendRequest(req, true)}
                          className="rounded bg-emerald-400 px-2 py-0.5 text-[8px] font-black text-black uppercase cursor-pointer"
                        >
                          ACCEPT
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondFriendRequest(req, false)}
                          className="rounded bg-white/15 px-1.5 py-0.5 text-[8px] text-slate-200 uppercase cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1 rounded-lg border border-white/12 bg-black/32 p-2">
                <div className="font-mono text-[8px] text-slate-300 uppercase">
                  MY FRIENDS ({friends.length})
                </div>
                {friends.length === 0 ? (
                  <div className="font-mono text-[9px] text-slate-400">
                    No friends yet. Search a callsign above to squad up.
                  </div>
                ) : (
                  <div className="max-h-36 space-y-1 overflow-y-auto">
                    {friends.map((f) => (
                      <div
                        key={f.friendshipId}
                        className="flex items-center justify-between gap-1.5 rounded border border-white/10 bg-black/45 px-2 py-1.5 font-mono text-[9px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${f.online ? 'bg-emerald-400' : 'bg-slate-500'}`}
                          />
                          <div className="min-w-0">
                            <div className="truncate font-bold text-white uppercase">{f.friendCallsign}</div>
                            <div className="text-[7px] text-slate-400 uppercase">
                              {f.online ? (f.activeRoomCode ? `IN ROOM ${f.activeRoomCode}` : 'ONLINE') : 'OFFLINE'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInviteFriendToRoom(f.friendUid)}
                            className="inline-flex items-center gap-1 rounded bg-[#f5b027]/25 border border-[#fde68a]/50 px-1.5 py-0.5 text-[8px] font-bold text-[#fef3c7] uppercase hover:bg-[#f5b027]/40 cursor-pointer"
                          >
                            <Send className="h-2.5 w-2.5" />
                            INVITE
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFriend(f.friendshipId)}
                            title="Remove Friend"
                            className="rounded bg-white/10 p-0.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </motion.aside>
  );
}
