import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";
import { Notification } from "../types.js";
import { Bell, CheckCircle, RefreshCw, Gamepad2, Swords, Trophy, MessageSquare, Shield, UserPlus } from "lucide-react";

export const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await apiRequest("/dashboard/notifications");
      setNotifications(data.notifications || []);
    } catch (e) {
      console.error("Failed to load notifications:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    // Reduced polling — WS handles real-time events
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // WebSocket listener for real-time notification updates
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const data = event.detail;
      if (
        data.type === "friend_request_received" ||
        data.type === "game_invite_received" ||
        data.type === "chat_message" ||
        data.type === "friend_request_accepted"
      ) {
        fetchNotifications();
      }
    };
    window.addEventListener("ws:updates", handler as EventListener);
    return () => window.removeEventListener("ws:updates", handler as EventListener);
  }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/dashboard/notifications/read", { method: "POST" });
      setNotifications(prev => prev.map(n => ({ ...n, status: "read" })));
    } catch (e) {
      console.error(e);
    }
  };

  const parseGameInviteContent = (content: string) => {
    const parts = content.split("|");
    const result: { roomId?: string; gameType?: string; message?: string } = {};
    parts.forEach(part => {
      if (part.startsWith("room_id:")) {
        result.roomId = part.replace("room_id:", "").trim();
      } else if (part.startsWith("game_type:")) {
        result.gameType = part.replace("game_type:", "").trim();
      } else if (part.startsWith("message:")) {
        result.message = part.replace("message:", "").trim();
      }
    });
    return result;
  };

  const handleAcceptInvite = async (roomId: string, notificationId: string) => {
    setActionLoading(notificationId);
    try {
      const data = await apiRequest(`/multiplayer/rooms/${roomId}/join`, {
        method: "POST",
      });
      // Mark notification as read in DB
      await apiRequest(`/dashboard/notifications/${notificationId}/read`, { method: "POST" });
      // Update local state immediately
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, status: "read" } : n));
      // Navigate to multiplayer and pass the joined room as state so it auto-opens
      navigate("/multiplayer", { state: { activeRoom: data.room } });
    } catch (e: any) {
      console.error("Failed to accept invitation:", e);
      const msg = e?.message || "Could not join game room. It may have expired or already started.";
      alert(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeclineInvite = async (notificationId: string) => {
    setActionLoading(notificationId);
    try {
      // Persist decline to DB - mark notification as read
      await apiRequest(`/dashboard/notifications/${notificationId}/read`, { method: "POST" });
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, status: "read" } : n));
    } catch (e) {
      console.error("Failed to dismiss notification:", e);
      // Still update local state even if API fails
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, status: "read" } : n));
    } finally {
      setActionLoading(null);
    }
  };

  const getNotifIcon = (type: string) => {
    switch (type) {
      case "game_invite": return <Gamepad2 className="w-4 h-4 text-cyan-400" />;
      case "achievement": return <Trophy className="w-4 h-4 text-yellow-400" />;
      case "message": return <MessageSquare className="w-4 h-4 text-blue-400" />;
      case "friend_request": return <UserPlus className="w-4 h-4 text-green-400" />;
      default: return <Shield className="w-4 h-4 text-slate-400" />;
    }
  };

  const getNotifLabel = (type: string) => {
    switch (type) {
      case "game_invite": return "GAME INVITE";
      case "achievement": return "ACHIEVEMENT";
      case "message": return "MESSAGE";
      case "comment_like": return "REACTION";
      case "friend_request": return "FRIEND REQUEST";
      default: return type.toUpperCase();
    }
  };

  const unreadAlerts = notifications.filter(n => n.status === "unread");
  const readAlerts = notifications.filter(n => n.status === "read");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-blue-950/40 gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl md:text-3xl flex items-center space-x-3">
            <Bell className="w-6 h-6 text-cyan-400" />
            <span>Notification Hub</span>
            {unreadAlerts.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-xs font-black">
                {unreadAlerts.length}
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Incoming pings, game challenges, system logs — all in one place.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchNotifications}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-blue-950/30 text-slate-400 hover:text-white transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {unreadAlerts.length > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 rounded-lg flex items-center space-x-1.5 transition border border-blue-950/30 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5 text-green-400" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main notifications list */}
        <div className="lg:col-span-2 space-y-6">
          {loading && notifications.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-2xl bg-slate-900/40 border border-blue-950/30">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-mono mt-3">LOADING TRANSMISSIONS...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-20 p-8 rounded-2xl bg-slate-900/40 border border-blue-950/30">
              <Bell className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-xs text-slate-500 font-mono">All channels quiet. No notifications logged.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* UNREAD */}
              {unreadAlerts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[10px] font-mono font-black text-cyan-400 tracking-widest uppercase px-1">
                    NEW TRANSMISSIONS ({unreadAlerts.length})
                  </h3>
                  <div className="space-y-3">
                    {unreadAlerts.map(n => {
                      const isInvite = n.type === "game_invite";
                      const inviteDetails = isInvite ? parseGameInviteContent(n.content) : null;
                      const displayContent = inviteDetails?.message || n.content;
                      const isActing = actionLoading === n.id;
                      const hasRoom = isInvite && inviteDetails?.roomId;

                      return (
                        <div
                          key={n.id}
                          className="p-4 rounded-xl bg-slate-900 border border-cyan-500/25 shadow-[0_0_18px_rgba(6,182,212,0.06)] space-y-3 transition"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              {getNotifIcon(n.type)}
                              <span className="font-mono text-[9px] font-bold text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/20">
                                {getNotifLabel(n.type)}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {new Date(n.createdAt).toLocaleString()}
                            </span>
                          </div>

                          <div>
                            <p className="font-bold text-sm text-slate-100">{n.title}</p>
                            <p className="text-slate-400 text-xs mt-1 leading-relaxed">{displayContent}</p>
                          </div>

                          {hasRoom && (
                            <div className="flex items-center space-x-3 pt-3 border-t border-slate-800/60">
                              <button
                                onClick={() => handleAcceptInvite(inviteDetails!.roomId!, n.id)}
                                disabled={isActing}
                                className="px-5 py-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-xs font-bold text-white rounded-lg transition cursor-pointer flex items-center space-x-1.5"
                              >
                                <Swords className="w-3.5 h-3.5" />
                                <span>{isActing ? "Joining..." : "Accept Challenge"}</span>
                              </button>
                              <button
                                onClick={() => handleDeclineInvite(n.id)}
                                disabled={isActing}
                                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-xs font-bold text-slate-400 rounded-lg transition cursor-pointer"
                              >
                                Decline
                              </button>
                              <span className="text-[9px] font-mono text-slate-600 ml-auto">
                                Room: {inviteDetails!.roomId!.slice(-8)}
                              </span>
                            </div>
                          )}

                          {isInvite && !hasRoom && (
                            <div className="pt-2 border-t border-slate-800/40">
                              <button
                                onClick={() => handleDeclineInvite(n.id)}
                                disabled={isActing}
                                className="px-4 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg transition cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* READ / ARCHIVED */}
              {readAlerts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[10px] font-mono font-black text-slate-500 tracking-widest uppercase px-1">
                    ARCHIVED ({readAlerts.length})
                  </h3>
                  <div className="space-y-2">
                    {readAlerts.map(n => {
                      const isInvite = n.type === "game_invite";
                      const inviteDetails = isInvite ? parseGameInviteContent(n.content) : null;
                      const displayContent = inviteDetails?.message || n.content;

                      return (
                        <div
                          key={n.id}
                          className="p-4 rounded-xl bg-slate-900/50 border border-blue-950/15 space-y-1.5 opacity-60 hover:opacity-100 transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[9px] font-bold text-slate-500">
                              {getNotifLabel(n.type)}
                            </span>
                            <span className="text-[10px] text-slate-600 font-mono">
                              {new Date(n.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="font-semibold text-xs text-slate-400">{n.title}</p>
                          <p className="text-slate-500 text-xs leading-relaxed">{displayContent}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info sidebar */}
        <div className="p-6 rounded-2xl bg-slate-900/50 border border-blue-950/40 space-y-5 h-fit">
          <h4 className="font-display font-bold text-slate-200 flex items-center space-x-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span>Notification Guide</span>
          </h4>
          <ul className="space-y-4 text-xs text-slate-400 font-mono leading-relaxed">
            <li className="flex items-start space-x-2">
              <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>Game invites appear here. Hit Accept to jump directly into the match lobby.</span>
            </li>
            <li className="flex items-start space-x-2">
              <Trophy className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
              <span>Achievements show on your profile card and award rating XP.</span>
            </li>
            <li className="flex items-start space-x-2">
              <Bell className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>New alerts trigger a real-time chime and toast popup on any page.</span>
            </li>
          </ul>

          {unreadAlerts.length > 0 && (
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20">
              <p className="text-xs font-bold text-cyan-400 font-mono">
                {unreadAlerts.length} unread notification{unreadAlerts.length !== 1 ? "s" : ""}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Auto-refreshing every 2 seconds.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
