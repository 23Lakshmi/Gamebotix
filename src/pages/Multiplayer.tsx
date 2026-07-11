import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useWebSocket } from "../context/WebSocketContext.js";
import { apiRequest } from "../api.js";
import { GameRoom } from "../types.js";
import {
  Gamepad2,
  Swords,
  Trophy,
  Plus,
  RefreshCw,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  LogOut,
  PlayCircle,
  AlertCircle,
  Crown,
  Shield,
} from "lucide-react";

type GameType = "tictactoe" | "rps";
type View = "lobby_list" | "lobby" | "game";

const GAME_META: Record<GameType, { name: string; icon: string; description: string; cover: string }> = {
  tictactoe: {
    name: "Tic Tac Toe",
    icon: "⊞",
    description: "Classic 3×3 grid strategy game. First to three in a row wins!",
    cover: "https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=300&h=160&fit=crop",
  },
  rps: {
    name: "Rock Paper Scissors",
    icon: "✊",
    description: "Best of one! Choose your weapon and outsmart your opponent.",
    cover: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=300&h=160&fit=crop",
  },
};

const RPS_OPTIONS = [
  { key: "rock", label: "Rock", emoji: "✊" },
  { key: "paper", label: "Paper", emoji: "✋" },
  { key: "scissors", label: "Scissors", emoji: "✌️" },
];

export const Multiplayer: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { setActiveInvite } = useWebSocket();

  const [view, setView] = useState<View>("lobby_list");
  const [rooms, setRooms] = useState<GameRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<GameRoom | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedMove, setSelectedMove] = useState<string | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isHost = activeRoom ? activeRoom.hostId === user?.id : false;
  const isGuest = activeRoom ? activeRoom.guestId === user?.id : false;
  const isMyTurn =
    activeRoom?.status === "playing" &&
    (activeRoom.gameType === "rps"
      ? (isHost ? !activeRoom.state?.hostChoice : !activeRoom.state?.guestChoice)
      : activeRoom.turn === user?.id);

  const fetchRooms = useCallback(async () => {
    try {
      const data = await apiRequest("/multiplayer/rooms");
      setRooms(data.rooms || []);
    } catch (e) {}
  }, []);

  const fetchRoom = useCallback(async (roomId: string) => {
    try {
      const data = await apiRequest(`/multiplayer/rooms/${roomId}`);
      setActiveRoom(data.room);
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (view === "lobby_list") {
      fetchRooms();
    }
  }, [view, fetchRooms]);

  // Poll active room when in lobby/game
  useEffect(() => {
    if (activeRoom && (view === "lobby" || view === "game")) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      pollingRef.current = setInterval(() => fetchRoom(activeRoom.id), 3000);
      return () => {
        if (pollingRef.current) clearInterval(pollingRef.current);
      };
    }
  }, [activeRoom?.id, view]);

  // Transition from lobby -> game when status changes to "playing"
  useEffect(() => {
    if (activeRoom?.status === "playing" && view === "lobby") {
      setView("game");
    }
    if (activeRoom?.status === "finished" && view === "game") {
      if (pollingRef.current) clearInterval(pollingRef.current);
    }
  }, [activeRoom?.status]);

  // Listen to WebSocket game_lobby_update
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const data = event.detail;
      if (data.type === "game_lobby_update" && data.room) {
        const updated: GameRoom = data.room;
        setActiveRoom((prev) => {
          if (!prev || prev.id !== updated.id) return prev;
          return updated;
        });
        if (updated.status === "playing" && view === "lobby") {
          setView("game");
        }
      } else if (data.type === "game_invite_received") {
        setActiveInvite({ room: data.room, notification: data.notification });
      } else if (data.type === "game_invite_declined") {
        alert(`${data.message}`);
      }
    };
    window.addEventListener("ws:updates", handler as EventListener);
    return () => window.removeEventListener("ws:updates", handler as EventListener);
  }, [view, setActiveInvite]);

  // ── ACTIONS ──
  const handleCreateRoom = async (gameType: GameType) => {
    setActionLoading(true);
    try {
      const data = await apiRequest("/multiplayer/rooms", { method: "POST", body: { gameType } });
      setActiveRoom(data.room);
      setView("lobby");
    } catch (e: any) {
      alert(e?.message || "Failed to create room.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    setActionLoading(true);
    try {
      const data = await apiRequest(`/multiplayer/rooms/${roomId}/join`, { method: "POST" });
      setActiveRoom(data.room);
      setView("lobby");
    } catch (e: any) {
      alert(e?.message || "Failed to join room.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleReady = async () => {
    if (!activeRoom) return;
    setActionLoading(true);
    try {
      const data = await apiRequest(`/multiplayer/rooms/${activeRoom.id}/ready`, { method: "POST" });
      setActiveRoom(data.room);
    } catch (e: any) {
      alert(e?.message || "Failed to toggle ready.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (!activeRoom) return;
    setActionLoading(true);
    try {
      const data = await apiRequest(`/multiplayer/rooms/${activeRoom.id}/start`, { method: "POST" });
      setActiveRoom(data.room);
      if (data.room.status === "playing") setView("game");
    } catch (e: any) {
      alert(e?.message || e?.detail || "Cannot start: " + JSON.stringify(e));
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!activeRoom) return;
    setActionLoading(true);
    try {
      await apiRequest(`/multiplayer/rooms/${activeRoom.id}/leave`, { method: "POST" });
    } catch (e) {}
    if (pollingRef.current) clearInterval(pollingRef.current);
    setActiveRoom(null);
    setView("lobby_list");
    setActionLoading(false);
    fetchRooms();
  };

  const handleMove = async (move: string) => {
    if (!activeRoom || !isMyTurn || actionLoading) return;
    setSelectedMove(move);
    setActionLoading(true);
    try {
      const data = await apiRequest(`/multiplayer/rooms/${activeRoom.id}/move`, { method: "POST", body: { move } });
      setActiveRoom(data.room);
    } catch (e: any) {
      alert(e?.message || "Move failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const getWinnerMessage = () => {
    if (!activeRoom || activeRoom.status !== "finished") return null;
    if (activeRoom.winnerId === "draw") return "It's a Draw! 🤝";
    if (activeRoom.winnerId === user?.id) return "🎉 You Won!";
    return "😔 You Lost. Better luck next time!";
  };

  // ─── LOBBY LIST ───────────────────────────────────────────────────────────
  if (view === "lobby_list") {
    return (
      <div className="space-y-8 max-w-4xl mx-auto pb-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 bg-cyan-500/10 border border-cyan-500/25 rounded-xl flex items-center justify-center">
                <Swords className="w-5 h-5 text-cyan-400" />
              </div>
              <h1 className="font-display font-black text-2xl text-slate-100 glow-cyan">Multiplayer Arena</h1>
            </div>
            <p className="text-sm text-slate-400 ml-12">Challenge friends or join open matches to compete!</p>
          </div>
          <button onClick={fetchRooms} className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-cyan-400 transition">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Game Mode Cards */}
        <div>
          <h2 className="font-bold text-xs font-mono uppercase text-slate-500 tracking-widest mb-3">Create a New Match</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.keys(GAME_META) as GameType[]).map((gt) => {
              const meta = GAME_META[gt];
              return (
                <div key={gt} className="rounded-2xl overflow-hidden border border-slate-800 hover:border-cyan-500/30 bg-slate-900 transition group">
                  <div className="relative h-32 overflow-hidden">
                    <img src={meta.cover} alt={meta.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition duration-500 scale-105 group-hover:scale-100" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 text-4xl">{meta.icon}</div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-100">{meta.name}</h3>
                      <p className="text-xs text-slate-400 mt-1">{meta.description}</p>
                    </div>
                    <button
                      onClick={() => handleCreateRoom(gt)}
                      disabled={actionLoading}
                      className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      {actionLoading ? "Creating..." : "Host Match"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Open Rooms */}
        <div>
          <h2 className="font-bold text-xs font-mono uppercase text-slate-500 tracking-widest mb-3">Open Rooms</h2>
          {rooms.length === 0 ? (
            <div className="text-center py-10 bg-slate-900/50 rounded-2xl border border-slate-800">
              <Users className="w-8 h-8 text-slate-700 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No open rooms. Create one above to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rooms.map((room) => {
                const meta = GAME_META[room.gameType];
                const isMine = room.hostId === user?.id || room.guestId === user?.id;
                return (
                  <div
                    key={room.id}
                    className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center space-x-4">
                      <span className="text-3xl">{meta.icon}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-slate-100">{meta.name}</p>
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                            room.status === "waiting"
                              ? "bg-green-950/50 text-green-400 border border-green-500/20"
                              : "bg-yellow-950/50 text-yellow-400 border border-yellow-500/20"
                          }`}>
                            {room.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          Host: <span className="text-slate-300">{room.hostName}</span>
                          {room.guestName ? ` · vs ${room.guestName}` : " · Waiting for challenger"}
                        </p>
                        <p className="text-[10px] text-slate-600 font-mono">Room #{room.id.slice(-6)}</p>
                      </div>
                    </div>
                    {isMine ? (
                      <button
                        onClick={() => { setActiveRoom(room); setView(room.status === "playing" ? "game" : "lobby"); }}
                        className="px-4 py-2 bg-cyan-950/50 hover:bg-cyan-900/50 border border-cyan-500/30 text-cyan-400 font-bold text-xs rounded-xl transition"
                      >
                        Re-join
                      </button>
                    ) : room.status === "waiting" && !room.guestId ? (
                      <button
                        onClick={() => handleJoinRoom(room.id)}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition disabled:opacity-50"
                      >
                        <Swords className="w-4 h-4" /> Join
                      </button>
                    ) : (
                      <span className="text-xs text-slate-600 font-mono">Full</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── LOBBY PHASE ─────────────────────────────────────────────────────────
  if (view === "lobby" && activeRoom) {
    const meta = GAME_META[activeRoom.gameType];
    const guestReady = activeRoom.state?.guest_ready ?? false;

    return (
      <div className="max-w-lg mx-auto pb-8">
        <div className="rounded-3xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl shadow-cyan-500/5">
          {/* Game Cover */}
          <div className="relative h-44 overflow-hidden">
            <img src={meta.cover} alt={meta.name} className="w-full h-full object-cover opacity-50" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-2 py-1 bg-slate-950/80 border border-slate-700 rounded-lg text-[10px] font-mono text-slate-400 uppercase">
                {activeRoom.gameType}
              </span>
              <span className="px-2 py-1 bg-cyan-950/80 border border-cyan-500/30 rounded-lg text-[10px] font-mono text-cyan-400 uppercase font-bold">
                LOBBY
              </span>
            </div>
            <div className="absolute bottom-4 left-4">
              <p className="font-display font-black text-2xl text-white">{meta.name}</p>
              <p className="text-xs text-slate-400">{meta.description}</p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Room Info */}
            <div className="flex items-center justify-between text-xs font-mono bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="text-slate-500">Room Code</span>
              <span className="text-slate-200 font-bold tracking-widest">{activeRoom.id.slice(-8).toUpperCase()}</span>
            </div>

            {/* Players */}
            <div className="space-y-3">
              <h3 className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Players</h3>
              {/* Host */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700">
                <div className="flex items-center gap-3">
                  <Crown className="w-4 h-4 text-yellow-400" />
                  <div>
                    <p className="text-sm font-bold text-slate-100">{activeRoom.hostName}</p>
                    <p className="text-[10px] font-mono text-slate-500">HOST · MARK: X</p>
                  </div>
                </div>
                <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
              </div>
              {/* Guest */}
              <div className={`flex items-center justify-between p-3 rounded-xl ${activeRoom.guestId ? "bg-slate-800/60 border border-slate-700" : "bg-slate-900/60 border border-dashed border-slate-700"}`}>
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <div>
                    {activeRoom.guestId ? (
                      <>
                        <p className="text-sm font-bold text-slate-100">{activeRoom.guestName}</p>
                        <p className="text-[10px] font-mono text-slate-500">CHALLENGER · MARK: O</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-slate-500 italic">Waiting for challenger...</p>
                        <p className="text-[10px] font-mono text-slate-600">Share room code to invite</p>
                      </>
                    )}
                  </div>
                </div>
                {activeRoom.guestId && (
                  <div className={`flex items-center gap-1.5 text-[10px] font-mono ${guestReady ? "text-green-400" : "text-yellow-400"}`}>
                    {guestReady ? (
                      <><CheckCircle className="w-3.5 h-3.5" /> READY</>
                    ) : (
                      <><Clock className="w-3.5 h-3.5" /> NOT READY</>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Waiting Animation (no guest yet) */}
            {!activeRoom.guestId && isHost && (
              <div className="flex flex-col items-center py-4 space-y-3">
                <div className="flex gap-2">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
                <p className="text-xs text-slate-500 font-mono">Waiting for a challenger to join...</p>
              </div>
            )}

            {/* Guest Ready Toggle */}
            {isGuest && activeRoom.status === "waiting" && (
              <button
                onClick={handleToggleReady}
                disabled={actionLoading}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                  guestReady
                    ? "bg-green-900/40 border border-green-500/30 text-green-400 hover:bg-green-900/60"
                    : "bg-cyan-600 hover:bg-cyan-500 text-white"
                }`}
              >
                {guestReady ? (
                  <><CheckCircle className="w-4 h-4" /> Ready! (Click to Unready)</>
                ) : (
                  <><PlayCircle className="w-4 h-4" /> Click to Mark as Ready</>
                )}
              </button>
            )}

            {/* Host Start Match Button */}
            {isHost && activeRoom.guestId && activeRoom.status === "waiting" && (
              <button
                onClick={handleStartGame}
                disabled={actionLoading || !guestReady}
                className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-cyan-500/10"
              >
                <Swords className="w-5 h-5" />
                {!guestReady ? "Waiting for challenger to get ready..." : actionLoading ? "Starting..." : "Start Match!"}
              </button>
            )}

            {/* Leave */}
            <button
              onClick={handleLeave}
              disabled={actionLoading}
              className="w-full py-2.5 bg-slate-800 hover:bg-red-950/30 border border-slate-700 hover:border-red-500/20 text-slate-400 hover:text-red-400 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" /> Leave Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── GAME VIEW ───────────────────────────────────────────────────────────
  if (view === "game" && activeRoom) {
    const meta = GAME_META[activeRoom.gameType];
    const board = activeRoom.state?.board || Array(9).fill("");
    const isFinished = activeRoom.status === "finished";
    const winnerMsg = getWinnerMessage();

    return (
      <div className="max-w-lg mx-auto pb-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">Live Match</p>
            <h2 className="font-display font-black text-xl text-slate-100">{meta.name}</h2>
          </div>
          <button
            onClick={handleLeave}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:border-red-500/20 hover:bg-red-950/20 text-slate-400 hover:text-red-400 text-xs font-bold transition"
          >
            <LogOut className="w-4 h-4" /> Leave
          </button>
        </div>

        {/* Players Status Bar */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: activeRoom.hostId, name: activeRoom.hostName, mark: "X", isHost: true },
            { id: activeRoom.guestId, name: activeRoom.guestName, mark: "O", isHost: false },
          ].map((p) => (
            <div key={p.id} className={`p-3 rounded-xl border text-center transition ${activeRoom.turn === p.id && !isFinished ? "border-cyan-500/50 bg-cyan-500/5 shadow shadow-cyan-500/10" : "border-slate-800 bg-slate-900/50"}`}>
              <p className="font-bold text-sm text-slate-100 truncate">{p.name}</p>
              <div className="flex items-center justify-center gap-1.5 mt-1">
                <span className="font-mono text-xs text-slate-400">{p.mark}</span>
                {activeRoom.turn === p.id && !isFinished && (
                  <span className="text-[10px] font-mono text-cyan-400 animate-pulse">← Your Turn</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Result Banner */}
        {isFinished && winnerMsg && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-900/30 to-blue-900/30 border border-cyan-500/30 text-center">
            <p className="font-display font-black text-xl text-white">{winnerMsg}</p>
            <div className="flex justify-center gap-3 mt-3">
              <button
                onClick={handleLeave}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs rounded-xl transition"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        )}

        {/* Tic Tac Toe Board */}
        {activeRoom.gameType === "tictactoe" && (
          <div className="grid grid-cols-3 gap-3">
            {board.map((cell: string, i: number) => (
              <button
                key={i}
                onClick={() => !cell && !isFinished && isMyTurn && handleMove(String(i))}
                disabled={!!cell || isFinished || !isMyTurn || actionLoading}
                className={`aspect-square rounded-2xl text-4xl font-black flex items-center justify-center transition border-2 ${
                  cell === "X"
                    ? "bg-cyan-950/50 border-cyan-500/40 text-cyan-400"
                    : cell === "O"
                    ? "bg-purple-950/50 border-purple-500/40 text-purple-400"
                    : isMyTurn && !isFinished
                    ? "bg-slate-900 border-slate-700 hover:border-cyan-500/50 hover:bg-cyan-950/20 cursor-pointer"
                    : "bg-slate-900/50 border-slate-800 cursor-not-allowed"
                }`}
              >
                {cell || ""}
              </button>
            ))}
          </div>
        )}

        {/* Rock Paper Scissors */}
        {activeRoom.gameType === "rps" && (
          <div className="space-y-4">
            {!isFinished && (
              <div>
                <p className="text-xs font-mono text-slate-400 text-center mb-3">
                  {isMyTurn || (!activeRoom.state?.hostChoice && isHost) || (!activeRoom.state?.guestChoice && isGuest)
                    ? "Your turn! Pick your weapon:"
                    : "Waiting for opponent..."}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {RPS_OPTIONS.map((opt) => {
                    const myChoice = isHost ? activeRoom.state?.hostChoice : activeRoom.state?.guestChoice;
                    const isChosen = myChoice === opt.key;
                    const hasChosen = !!myChoice;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => !hasChosen && handleMove(opt.key)}
                        disabled={hasChosen || isFinished || actionLoading}
                        className={`py-6 rounded-2xl text-4xl flex flex-col items-center gap-2 transition border-2 ${
                          isChosen
                            ? "bg-cyan-950/50 border-cyan-500/40"
                            : hasChosen
                            ? "bg-slate-900/50 border-slate-800 opacity-40"
                            : "bg-slate-900 border-slate-700 hover:border-cyan-500/50 hover:bg-cyan-950/20 cursor-pointer"
                        }`}
                      >
                        <span>{opt.emoji}</span>
                        <span className="text-xs font-mono text-slate-400">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Show both choices when finished */}
            {isFinished && (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { name: activeRoom.hostName, choice: activeRoom.state?.hostChoice, label: "Host" },
                  { name: activeRoom.guestName, choice: activeRoom.state?.guestChoice, label: "Challenger" },
                ].map((p) => (
                  <div key={p.label} className="p-4 rounded-2xl bg-slate-900 border border-slate-700 text-center">
                    <p className="text-xs text-slate-500 font-mono">{p.label}</p>
                    <p className="font-bold text-sm text-slate-200">{p.name}</p>
                    <p className="text-4xl mt-2">
                      {RPS_OPTIONS.find((r) => r.key === p.choice)?.emoji || "?"}
                    </p>
                    <p className="text-xs font-mono text-slate-400 mt-1">{p.choice || "—"}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return null;
};
