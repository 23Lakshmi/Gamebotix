import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { useWebSocket } from "../context/WebSocketContext.js";
import { apiRequest } from "../api.js";
import { Notification, GameRoom } from "../types.js";
import {
  Gamepad2,
  Users,
  MessageSquare,
  Trophy,
  Bot,
  User,
  Settings,
  Shield,
  LogOut,
  Bell,
  Menu,
  X,
  Share2,
  Clapperboard,
  UserPlus,
  Swords,
  CheckCircle,
  XCircle,
} from "lucide-react";

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeInvite, setActiveInvite } = useWebSocket();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [toast, setToast] = useState<{ title: string; content: string } | null>(null);
  const [prevUnreadCount, setPrevUnreadCount] = useState<number | null>(null);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);
  const [inviteLoading, setInviteLoading] = useState(false);

  const playNotificationSound = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      gain1.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.35);
      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime);
        gain2.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.45);
      }, 120);
    } catch (e) {}
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest("/dashboard/notifications");
      const list: Notification[] = data.notifications || [];
      setNotifications(list);

      const currentUnread = list.filter((n) => n.status === "unread");
      const currentUnreadCount = currentUnread.length;
      if (prevUnreadCount !== null && currentUnreadCount > prevUnreadCount) {
        const latest = currentUnread[0];
        if (latest) {
          playNotificationSound();
          setToast({
            title: latest.title,
            content: latest.content.includes("|")
              ? (latest.content.split("message:")[1] || latest.content.split("|")[2] || latest.content)
              : latest.content,
          });
          setTimeout(() => setToast(null), 4500);
        }
      }
      setPrevUnreadCount(currentUnreadCount);
    } catch (e) {}
  }, [user, prevUnreadCount, playNotificationSound]);

  const fetchPendingRequests = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest("/social/friends/requests");
      setPendingRequestCount((data.incoming || []).length);
    } catch (e) {}
  }, [user]);

  // Listen to WebSocket updates for real-time notifications
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const data = event.detail;
      if (data.type === "friend_request_received") {
        playNotificationSound();
        setToast({ title: data.notification?.title || "Friend Request", content: data.notification?.content || "" });
        setTimeout(() => setToast(null), 4500);
        fetchPendingRequests();
        fetchNotifications();
      } else if (data.type === "game_invite_received") {
        playNotificationSound();
        setToast({
          title: data.notification?.title || "Game Invitation!",
          content: data.notification?.content?.split("message:")[1] || "You have been invited to play!",
        });
        setTimeout(() => setToast(null), 4500);
        fetchNotifications();
      } else if (data.type === "chat_message") {
        fetchNotifications();
      } else if (data.type === "friend_request_accepted") {
        fetchPendingRequests();
        setToast({ title: "Friend Request Accepted!", content: `You are now friends with @${data.friend?.username}` });
        setTimeout(() => setToast(null), 3500);
      }
    };

    window.addEventListener("ws:updates", handler as EventListener);
    return () => window.removeEventListener("ws:updates", handler as EventListener);
  }, [fetchNotifications, fetchPendingRequests, playNotificationSound]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      fetchPendingRequests();
      const interval = setInterval(fetchNotifications, 10000); // reduce polling now WS is active
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleMarkAsRead = async () => {
    try {
      await apiRequest("/dashboard/notifications/read", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, status: "read" })));
      setPrevUnreadCount(0);
    } catch (e) {}
  };

  const handleAcceptInvite = async (room: GameRoom) => {
    setInviteLoading(true);
    try {
      await apiRequest(`/multiplayer/rooms/${room.id}/join`, { method: "POST" });
      setActiveInvite(null);
      navigate("/multiplayer");
    } catch (e: any) {
      alert(e?.message || "Could not join. Room may have expired.");
    } finally {
      setInviteLoading(false);
    }
  };

  const handleDeclineInvite = async (room: GameRoom) => {
    setInviteLoading(true);
    try {
      await apiRequest(`/multiplayer/rooms/${room.id}/decline`, { method: "POST" });
    } catch (e) {}
    setActiveInvite(null);
    setInviteLoading(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const unreadCount = notifications.filter((n) => n.status === "unread").length;

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: Gamepad2 },
    { name: "Games Library", path: "/games", icon: Gamepad2 },
    { name: "Multiplayer", path: "/multiplayer", icon: Users },
    { name: "Friends", path: "/friends", icon: UserPlus },
    { name: "Direct Chat", path: "/chat", icon: MessageSquare },
    { name: "Notifications", path: "/notifications", icon: Bell },
    { name: "Social Feed", path: "/feed", icon: Share2 },
    { name: "Game Reels", path: "/reels", icon: Clapperboard },
    { name: "Leaderboards", path: "/leaderboard", icon: Trophy },
    { name: "AI Assistant", path: "/ai-assistant", icon: Bot },
    { name: "My Profile", path: "/profile", icon: User },
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  if (user?.role === "admin") {
    navItems.push({ name: "Admin Panel", path: "/admin", icon: Shield });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans grid-bg">
      {/* Mobile Top Bar */}
      <header className="flex md:hidden items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 z-20 sticky top-0 w-full">
        <Link to="/dashboard" className="flex items-center space-x-2">
          <div className="w-7 h-7 bg-brand-cyan rounded flex items-center justify-center text-slate-950 font-black text-sm">G</div>
          <span className="font-display font-black text-base tracking-wider text-slate-100">GAMEBOTIX</span>
        </Link>
        <div className="flex items-center space-x-3">
          <Link
            to="/notifications"
            onClick={handleMarkAsRead}
            className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-brand-cyan text-slate-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 bottom-0 z-30 w-64 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between transition-transform duration-300 md:transform-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } ${mobileOpen ? "top-[53px]" : "top-0"}`}
      >
        <div className="flex flex-col space-y-6">
          {/* Logo */}
          <div className="hidden md:flex items-center space-x-3 py-4 border-b border-slate-800">
            <div className="w-9 h-9 bg-brand-cyan rounded flex items-center justify-center text-slate-950 font-black text-xl shadow-[0_0_12px_rgba(56,189,248,0.3)]">G</div>
            <div>
              <span className="font-display font-black text-lg tracking-tight text-slate-100 glow-cyan">GAMEBOTIX</span>
              <span className="text-[9px] text-brand-cyan font-mono block tracking-widest uppercase">Specialist Terminal</span>
            </div>
          </div>

          {/* User Widget */}
          {user && (
            <div className="flex items-center space-x-3 p-3 rounded-lg bg-slate-950/80 border border-slate-800">
              <img
                src={user.profilePicture}
                alt={user.username}
                className="w-10 h-10 rounded-lg border-2 border-brand-cyan/40 p-0.5 object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-xs truncate text-slate-100 font-sans">{user.fullName}</p>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-[10px] text-slate-400 truncate font-mono">@{user.username}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex flex-col space-y-1 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              const Icon = item.icon;
              const isFriendsWithBadge = item.path === "/friends" && pendingRequestCount > 0;
              const isNotifWithBadge = item.path === "/notifications" && unreadCount > 0;

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => {
                    setMobileOpen(false);
                    if (item.path === "/notifications") handleMarkAsRead();
                  }}
                  className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-xs font-bold font-mono transition uppercase ${
                    active
                      ? "bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20 glow-cyan"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${active ? "text-brand-cyan" : "text-slate-400"}`} />
                    <span>{item.name}</span>
                  </div>
                  {(isFriendsWithBadge || isNotifWithBadge) && (
                    <span className="bg-brand-cyan text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                      {isFriendsWithBadge ? pendingRequestCount : unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-800 flex flex-col space-y-2">
          {user && (
            <div className="hardware-stat-box space-y-1">
              <div className="text-[9px] font-mono uppercase text-slate-500 tracking-wider">System Status</div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                CONNECTED
              </div>
              <div className="text-[9px] font-mono uppercase text-slate-500 tracking-wider pt-2">System Latency</div>
              <div className="text-[11px] font-mono font-bold text-brand-cyan">24ms</div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-lg text-xs font-bold font-mono text-red-400 hover:text-red-100 hover:bg-red-950/20 transition duration-150 uppercase"
          >
            <LogOut className="w-4 h-4 text-red-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ═══ GLOBAL GAME INVITE POPUP ═══ */}
      {activeInvite && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl shadow-cyan-500/10 max-w-sm w-full p-6 space-y-5 animate-fade-in">
            {/* Header */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                <Swords className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="font-mono text-[10px] text-cyan-400 uppercase tracking-widest">Game Challenge</p>
                <h3 className="font-display font-black text-slate-100 text-base">You've been challenged!</h3>
              </div>
            </div>

            {/* Game details */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <p className="text-xs text-slate-300">
                <span className="font-bold text-cyan-300">@{activeInvite.room.hostName}</span> invited you to a match!
              </p>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded-full bg-cyan-950/50 border border-cyan-500/25 text-[10px] font-mono font-bold text-cyan-400 uppercase">
                  {activeInvite.room.gameType === "tictactoe" ? "Tic Tac Toe" : "Rock Paper Scissors"}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Room: {activeInvite.room.id.slice(-8)}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => handleAcceptInvite(activeInvite.room)}
                disabled={inviteLoading}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{inviteLoading ? "Joining..." : "Accept"}</span>
              </button>
              <button
                onClick={() => handleDeclineInvite(activeInvite.room)}
                disabled={inviteLoading}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-red-950/50 hover:border-red-500/30 disabled:opacity-60 text-slate-300 hover:text-red-300 font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition border border-slate-700"
              >
                <XCircle className="w-4 h-4" />
                <span>Decline</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] max-w-sm p-4 bg-slate-900 border border-brand-cyan/35 rounded-2xl shadow-2xl flex flex-col space-y-1 hover:border-brand-cyan transition duration-300">
          <div className="flex items-center space-x-2 text-brand-cyan">
            <Bell className="w-4 h-4 animate-pulse" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider">New Notification</span>
          </div>
          <p className="text-xs font-bold text-slate-100">{toast.title}</p>
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans line-clamp-2">{toast.content}</p>
        </div>
      )}

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-h-screen">
        <main className="flex-1 p-4 md:p-8 z-10 max-w-7xl mx-auto w-full">
          {children}
        </main>
        <footer className="border-t border-slate-800 bg-slate-950/60 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
          <div>© {new Date().getFullYear()} GameBotix. All rights reserved.</div>
          <div>Connecting players worldwide</div>
        </footer>
      </div>
    </div>
  );
};
