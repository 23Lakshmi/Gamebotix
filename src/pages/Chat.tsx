import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { ChatRoom, Message } from "../types.js";
import {
  MessageSquare,
  Search,
  Send,
  ArrowLeft,
  Plus,
  Users,
  CheckCheck,
} from "lucide-react";

const AVATAR_PLACEHOLDER = (seed: string) =>
  `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;

export const Chat: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const msgEndRef = useRef<HTMLDivElement | null>(null);

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchRooms = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest("/chat/rooms");
      setRooms(data.rooms || []);
    } catch (e) {}
  }, [user]);

  useEffect(() => {
    fetchRooms();
    const iv = setInterval(fetchRooms, 8000);
    return () => clearInterval(iv);
  }, [fetchRooms]);

  // If navigated with ?userId=, auto-open DM with that user
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const targetId = params.get("userId");
    if (targetId && user) {
      openOrCreateDM(targetId);
    }
  }, [location.search, user]);

  const openOrCreateDM = async (targetUserId: string) => {
    try {
      const data = await apiRequest("/chat/rooms", {
        method: "POST",
        body: { targetUserId },
      });
      setActiveRoom(data.room);
      loadMessages(data.room.id);
    } catch (e: any) {
      alert(e?.message || "Cannot open chat.");
    }
  };

  const loadMessages = useCallback(async (roomId: string) => {
    setLoading(true);
    try {
      const data = await apiRequest(`/chat/rooms/${roomId}/messages`);
      setMessages(data.messages || []);
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {}
    setLoading(false);
  }, []);

  // Poll messages while room is open
  useEffect(() => {
    if (!activeRoom) return;
    loadMessages(activeRoom.id);
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(() => loadMessages(activeRoom.id), 4000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [activeRoom?.id]);

  // Listen to WebSocket chat_message events
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const data = event.detail;
      if (data.type === "chat_message") {
        if (activeRoom && data.roomId === activeRoom.id) {
          setMessages((prev) => {
            const exists = prev.find((m) => m.id === data.message.id);
            if (exists) return prev;
            return [...prev, data.message];
          });
          setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
        }
        fetchRooms();
      }
    };
    window.addEventListener("ws:updates", handler as EventListener);
    return () => window.removeEventListener("ws:updates", handler as EventListener);
  }, [activeRoom?.id, fetchRooms]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !newMessage.trim() || sending) return;
    setSending(true);
    try {
      const data = await apiRequest(`/chat/rooms/${activeRoom.id}/messages`, {
        method: "POST",
        body: { text: newMessage.trim() },
      });
      setMessages((prev) => [...prev, data.message]);
      setNewMessage("");
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch (e) {}
    setSending(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const data = await apiRequest(`/chat/users?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(data.users || []);
    } catch (e) {}
  };

  const handleOpenDM = async (targetUser: any) => {
    setShowSearch(false);
    setSearchQuery("");
    setSearchResults([]);
    await openOrCreateDM(targetUser.id);
    await fetchRooms();
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex h-[calc(100vh-130px)] max-w-5xl mx-auto rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
      {/* ─── SIDEBAR ─────────────────────────────────────────────── */}
      <div className={`flex flex-col border-r border-slate-800 bg-slate-900/80 ${activeRoom ? "hidden md:flex md:w-72" : "w-full md:w-72"}`}>
        {/* Header */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-black text-base text-slate-100">Messages</h2>
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition"
              title="New Conversation"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* New DM search panel */}
          {showSearch && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search players..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50"
                />
                <button onClick={handleSearch} className="px-3 py-2 bg-cyan-600 rounded-xl text-white">
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>
              {searchResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1 border border-slate-800 rounded-xl bg-slate-950 p-1.5">
                  {searchResults.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => handleOpenDM(u)}
                      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-800 transition text-left"
                    >
                      <img
                        src={u.profilePicture || AVATAR_PLACEHOLDER(u.username)}
                        alt={u.username}
                        className="w-7 h-7 rounded-lg object-cover border border-slate-700"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-200">{u.fullName}</p>
                        <p className="text-[10px] text-slate-500 font-mono">@{u.username}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
          {rooms.length === 0 && (
            <div className="flex flex-col items-center justify-center p-8 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-700" />
              <p className="text-xs text-slate-500 text-center">No conversations yet. Click + to start chatting!</p>
            </div>
          )}
          {rooms.map((room) => {
            const isActive = activeRoom?.id === room.id;
            const recipient = room.recipient;
            const name = recipient?.fullName || room.type === "group" ? "Group" : "Unknown";
            return (
              <button
                key={room.id}
                onClick={() => { setActiveRoom(room); loadMessages(room.id); }}
                className={`w-full flex items-center gap-3 p-3.5 text-left hover:bg-slate-800/50 transition ${isActive ? "bg-slate-800/60" : ""}`}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={recipient?.profilePicture || AVATAR_PLACEHOLDER(name)}
                    alt={name}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                  />
                  {recipient?.status === "online" && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-slate-900" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xs text-slate-100 truncate">{recipient?.fullName || "Group"}</p>
                    <p className="text-[10px] text-slate-600 font-mono flex-shrink-0">
                      {room.updatedAt ? formatTime(room.updatedAt) : ""}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{room.lastMessage || "No messages yet"}</p>
                </div>
                {(room.unreadCount ?? 0) > 0 && (
                  <span className="w-5 h-5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black flex items-center justify-center flex-shrink-0">
                    {room.unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── MESSAGES PANE ─────────────────────────────────────── */}
      <div className={`flex-1 flex flex-col bg-slate-950 ${!activeRoom ? "hidden md:flex" : "flex"}`}>
        {!activeRoom ? (
          <div className="flex flex-col items-center justify-center flex-1 space-y-3">
            <MessageSquare className="w-12 h-12 text-slate-800" />
            <p className="text-slate-600 text-sm font-mono">Select a conversation or start a new one</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 p-4 border-b border-slate-800 bg-slate-900/60">
              <button
                onClick={() => setActiveRoom(null)}
                className="md:hidden p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="relative">
                <img
                  src={activeRoom.recipient?.profilePicture || AVATAR_PLACEHOLDER(activeRoom.recipient?.fullName || "group")}
                  alt="avatar"
                  className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                />
                {activeRoom.recipient?.status === "online" && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-slate-900" />
                )}
              </div>
              <div>
                <p className="font-bold text-sm text-slate-100">{activeRoom.recipient?.fullName || "Group Chat"}</p>
                <p className="text-[10px] font-mono text-slate-500">
                  {activeRoom.recipient?.status === "online" ? (
                    <span className="text-green-400">Online</span>
                  ) : (
                    "Offline"
                  )}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loading && <p className="text-center text-xs text-slate-600 font-mono py-4">Loading messages...</p>}
              {!loading && messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-800" />
                  <p className="text-xs text-slate-600 font-mono">No messages yet. Say hello! 👋</p>
                </div>
              )}
              {messages.map((msg) => {
                const isMine = msg.senderId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow ${
                        isMine
                          ? "bg-cyan-600 text-white rounded-br-sm"
                          : "bg-slate-800 text-slate-200 rounded-bl-sm border border-slate-700/50"
                      }`}
                    >
                      <p>{msg.text}</p>
                      <div className={`flex items-center gap-1 mt-1 ${isMine ? "justify-end" : "justify-start"}`}>
                        <p className={`text-[10px] font-mono ${isMine ? "text-cyan-200/70" : "text-slate-500"}`}>
                          {formatTime(msg.createdAt)}
                        </p>
                        {isMine && <CheckCheck className="w-3 h-3 text-cyan-200/70" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={msgEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-slate-800 bg-slate-900/60 flex gap-3">
              <input
                type="text"
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition"
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="px-4 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white rounded-xl flex items-center gap-2 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
