import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useWebSocket } from "../context/WebSocketContext.js";
import { apiRequest } from "../api.js";
import { FriendEntry, FriendRequest, BlockedEntry, User } from "../types.js";
import {
  UserPlus,
  UserCheck,
  UserX,
  Users,
  Search,
  Swords,
  MessageSquare,
  ShieldOff,
  Shield,
  Clock,
  Gamepad2,
  RefreshCw,
  CheckCircle,
  XCircle,
  SendHorizontal,
} from "lucide-react";

const AVATAR_PLACEHOLDER = (username: string) =>
  `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`;

type Tab = "friends" | "incoming" | "outgoing" | "blocked" | "search";

const StatusDot: React.FC<{ status: "online" | "offline"; size?: "sm" | "xs" }> = ({
  status,
  size = "sm",
}) => (
  <span
    className={`inline-block rounded-full ${size === "sm" ? "w-2 h-2" : "w-1.5 h-1.5"} ${
      status === "online" ? "bg-green-500 shadow-[0_0_5px_rgba(74,222,128,0.7)]" : "bg-slate-600"
    }`}
  />
);

export const Friends: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { onlineFriends } = useWebSocket();

  const [tab, setTab] = useState<Tab>("friends");
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [blocked, setBlocked] = useState<BlockedEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [friendsData, requestsData, blockedData] = await Promise.all([
        apiRequest("/social/friends"),
        apiRequest("/social/friends/requests"),
        apiRequest("/social/friends/blocked"),
      ]);
      setFriends(friendsData.friends || []);
      setIncoming(requestsData.incoming || []);
      setOutgoing(requestsData.outgoing || []);
      setBlocked(blockedData.blocked || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Real-time friend updates from WebSocket
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const data = event.detail;
      if (
        data.type === "friend_request_received" ||
        data.type === "friend_request_accepted" ||
        data.type === "friend_request_rejected"
      ) {
        fetchAll();
      }
    };
    window.addEventListener("ws:updates", handler as EventListener);
    return () => window.removeEventListener("ws:updates", handler as EventListener);
  }, [fetchAll]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const data = await apiRequest(`/chat/users?q=${encodeURIComponent(searchQuery)}`);
      const allFriendIds = new Set(friends.map((f) => f.friend.id));
      const outgoingIds = new Set(outgoing.map((r) => r.receiver.id));
      const blockedIds = new Set(blocked.map((b) => b.blocked.id));
      const results = (data.users || []).filter(
        (u: User) => u.id !== user?.id && !allFriendIds.has(u.id) && !blockedIds.has(u.id)
      );
      setSearchResults(results);
      setSentRequests(outgoingIds as Set<string>);
    } catch (e) {
      console.error(e);
    } finally {
      setSearching(false);
    }
  };

  const action = async (endpoint: string, method: string, id: string, body?: any, callback?: () => void) => {
    setActionLoading(id);
    try {
      await apiRequest(endpoint, { method, body });
      await fetchAll();
      callback?.();
    } catch (e: any) {
      alert(e?.message || "Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendRequest = async (targetId: string) => {
    await action("/social/friends/request", "POST", targetId, { recipientId: targetId }, () =>
      setSentRequests((prev) => new Set(prev).add(targetId))
    );
    // Optimistically update search UI
    setSentRequests((prev) => new Set(prev).add(targetId));
  };

  const handleAcceptRequest = (requestId: string) =>
    action(`/social/friends/request/${requestId}/accept`, "POST", requestId);

  const handleRejectRequest = (requestId: string) =>
    action(`/social/friends/request/${requestId}/reject`, "POST", requestId);

  const handleIgnoreRequest = (requestId: string) =>
    action(`/social/friends/request/${requestId}/ignore`, "POST", requestId);

  const handleCancelRequest = (requestId: string) =>
    action(`/social/friends/request/${requestId}/cancel`, "POST", requestId);

  const handleRemoveFriend = (friendId: string, friendshipId: string) =>
    action("/social/friends/remove", "POST", friendshipId, { friendId });

  const handleBlock = (targetId: string) =>
    action("/social/friends/block", "POST", targetId, { userId: targetId });

  const handleUnblock = (blockedId: string) =>
    action("/social/friends/unblock", "POST", blockedId, { userId: blockedId });


  const handleInviteToGame = async (friendId: string) => {
    const gameType = prompt("Enter game type: tictactoe or rps") as "tictactoe" | "rps";
    if (!gameType || !["tictactoe", "rps"].includes(gameType)) return;
    try {
      await apiRequest("/multiplayer/invite", { method: "POST", body: { recipientId: friendId, gameType } });
      alert("Challenge sent! 🎮");
      navigate("/multiplayer");
    } catch (e: any) {
      alert(e?.message || "Failed to send invitation");
    }
  };

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: "friends", label: "Friends", count: friends.length },
    { id: "incoming", label: "Incoming", count: incoming.length },
    { id: "outgoing", label: "Outgoing", count: outgoing.length },
    { id: "blocked", label: "Blocked", count: blocked.length },
    { id: "search", label: "Find Players" },
  ];

  const onlineFriendSet = new Set(Object.keys(onlineFriends));

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 bg-cyan-500/10 border border-cyan-500/25 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-cyan-400" />
            </div>
            <h1 className="font-display font-black text-2xl text-slate-100 glow-cyan">Friends</h1>
          </div>
          <p className="text-sm text-slate-400 ml-12">Manage your squad, send challenges, and grow your network.</p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:border-cyan-500/30 hover:bg-slate-700/50 text-slate-400 hover:text-cyan-400 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold font-mono uppercase transition ${
              tab === t.id
                ? "bg-cyan-500/10 border border-cyan-500/30 text-cyan-400"
                : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            {t.label}
            {t.count != null && t.count > 0 && (
              <span className="bg-cyan-950/60 text-cyan-400 border border-cyan-500/20 text-[10px] px-1.5 py-0.5 rounded-full">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ─────────────── FRIENDS LIST ─────────────── */}
      {tab === "friends" && (
        <div className="space-y-3">
          {loading && <p className="text-slate-500 text-sm text-center py-6">Loading friends...</p>}
          {!loading && friends.length === 0 && (
            <div className="text-center py-12 space-y-2">
              <UserPlus className="w-10 h-10 text-slate-700 mx-auto" />
              <p className="text-slate-500 text-sm">No friends yet. Head to "Find Players" to connect!</p>
            </div>
          )}
          {friends.map((fe) => {
            const f = fe.friend;
            const isOnline = onlineFriendSet.has(f.id) || f.status === "online";
            return (
              <div
                key={fe.friendshipId}
                className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition group"
              >
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <img
                      src={f.profilePicture || AVATAR_PLACEHOLDER(f.username)}
                      alt={f.username}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5">
                      <StatusDot status={isOnline ? "online" : "offline"} />
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-100">{f.fullName}</p>
                    <p className="text-xs text-slate-500 font-mono">@{f.username}</p>
                    {f.currentlyPlaying && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Gamepad2 className="w-3 h-3 text-brand-cyan" />
                        <span className="text-[10px] text-brand-cyan font-mono">Playing {f.currentlyPlaying}</span>
                      </div>
                    )}
                    {!f.currentlyPlaying && !isOnline && f.lastSeen && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-slate-600" />
                        <span className="text-[10px] text-slate-600 font-mono">
                          Last seen {new Date(f.lastSeen).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => navigate(`/chat?userId=${f.id}`)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                    title="Message"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleInviteToGame(f.id)}
                    className="p-2 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/50 border border-cyan-500/20 text-cyan-400 hover:text-cyan-300 transition"
                    title="Invite to Game"
                  >
                    <Swords className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleBlock(f.id)}
                    disabled={actionLoading === f.id}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-red-950/50 text-slate-500 hover:text-red-400 transition"
                    title="Block"
                  >
                    <Shield className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRemoveFriend(f.id, fe.friendshipId)}
                    disabled={actionLoading === fe.friendshipId}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-red-950/50 text-slate-500 hover:text-red-400 transition"
                    title="Remove Friend"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─────────────── INCOMING REQUESTS ─────────────── */}
      {tab === "incoming" && (
        <div className="space-y-3">
          {!loading && incoming.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No pending friend requests.</p>
          )}
          {incoming.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800"
            >
              <div className="flex items-center space-x-3">
                <img
                  src={req.sender.profilePicture || AVATAR_PLACEHOLDER(req.sender.username)}
                  alt={req.sender.username}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                />
                <div>
                  <p className="font-bold text-sm text-slate-100">{req.sender.fullName}</p>
                  <p className="text-xs text-slate-500 font-mono">@{req.sender.username}</p>
                  <p className="text-[10px] text-slate-600 font-mono mt-0.5">
                    Sent {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleAcceptRequest(req.id)}
                  disabled={actionLoading === req.id}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-900/40 hover:bg-green-800/40 border border-green-500/30 text-green-400 text-xs font-bold transition"
                >
                  <CheckCircle className="w-4 h-4" /> Accept
                </button>
                <button
                  onClick={() => handleIgnoreRequest(req.id)}
                  disabled={actionLoading === req.id}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 text-xs font-bold transition"
                >
                  Ignore
                </button>
                <button
                  onClick={() => handleRejectRequest(req.id)}
                  disabled={actionLoading === req.id}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/40 border border-red-500/30 text-red-400 text-xs font-bold transition"
                >
                  <XCircle className="w-4 h-4" /> Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─────────────── OUTGOING REQUESTS ─────────────── */}
      {tab === "outgoing" && (
        <div className="space-y-3">
          {!loading && outgoing.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No outgoing requests.</p>
          )}
          {outgoing.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800"
            >
              <div className="flex items-center space-x-3">
                <img
                  src={req.receiver.profilePicture || AVATAR_PLACEHOLDER(req.receiver.username)}
                  alt={req.receiver.username}
                  className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                />
                <div>
                  <p className="font-bold text-sm text-slate-100">{req.receiver.fullName}</p>
                  <p className="text-xs text-slate-500 font-mono">@{req.receiver.username}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3 text-slate-600" />
                    <p className="text-[10px] text-slate-500 font-mono">
                      Pending · {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleCancelRequest(req.id)}
                disabled={actionLoading === req.id}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-950/30 border border-slate-700 hover:border-red-500/20 text-slate-400 hover:text-red-400 text-xs font-bold transition"
              >
                <XCircle className="w-4 h-4" /> Cancel
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ─────────────── BLOCKED USERS ─────────────── */}
      {tab === "blocked" && (
        <div className="space-y-3">
          {!loading && blocked.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No blocked users.</p>
          )}
          {blocked.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800"
            >
              <div className="flex items-center space-x-3">
                <img
                  src={entry.blocked.profilePicture || AVATAR_PLACEHOLDER(entry.blocked.username)}
                  alt={entry.blocked.username}
                  className="w-11 h-11 rounded-xl grayscale object-cover border border-slate-700/50"
                />
                <div>
                  <p className="font-bold text-sm text-slate-400">{entry.blocked.fullName}</p>
                  <p className="text-xs text-slate-600 font-mono">@{entry.blocked.username}</p>
                </div>
              </div>
              <button
                onClick={() => handleUnblock(entry.blocked.id)}
                disabled={actionLoading === entry.blocked.id}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-cyan-950/40 border border-slate-700 hover:border-cyan-500/20 text-slate-400 hover:text-cyan-400 text-xs font-bold transition"
              >
                <ShieldOff className="w-4 h-4" /> Unblock
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ─────────────── FIND PLAYERS ─────────────── */}
      {tab === "search" && (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search by username or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-5 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl flex items-center gap-2 transition disabled:opacity-50"
            >
              <SendHorizontal className="w-4 h-4" />
              {searching ? "Searching..." : "Search"}
            </button>
          </form>

          <div className="space-y-3">
            {searchResults.length === 0 && !searching && searchQuery && (
              <p className="text-slate-500 text-sm text-center py-6">No players found matching "{searchQuery}".</p>
            )}
            {searchResults.map((u) => {
              const alreadySent = sentRequests.has(u.id);
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/70 border border-slate-800"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <img
                        src={u.profilePicture || AVATAR_PLACEHOLDER(u.username)}
                        alt={u.username}
                        className="w-11 h-11 rounded-xl object-cover border border-slate-700"
                      />
                      <span className="absolute -bottom-0.5 -right-0.5">
                        <StatusDot status={u.status} />
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm text-slate-100">{u.fullName}</p>
                      <p className="text-xs text-slate-500 font-mono">@{u.username}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-mono text-slate-500">🏆 {u.score} pts</span>
                        <span className="text-[10px] font-mono text-green-400">W:{u.wins}</span>
                        <span className="text-[10px] font-mono text-red-400">L:{u.losses}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {alreadySent ? (
                      <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-500 text-xs font-bold">
                        <UserCheck className="w-4 h-4" /> Sent
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSendRequest(u.id)}
                        disabled={actionLoading === u.id}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-900/40 hover:bg-cyan-800/40 border border-cyan-500/30 text-cyan-400 text-xs font-bold transition"
                      >
                        <UserPlus className="w-4 h-4" />
                        {actionLoading === u.id ? "Sending..." : "Add Friend"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
