import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { User, Message, AIHistory } from "../types.js";
import {
  Shield,
  Users,
  MessageSquare,
  Bot,
  Trash,
  AlertOctagon,
  RefreshCw,
  Activity,
  CheckCircle,
  Database
} from "lucide-react";

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<{
    totalUsers: number;
    aiRequests: number;
    activeLobbies: number;
    totalMessages: number;
  } | null>(null);

  const [usersList, setUsersList] = useState<User[]>([]);
  const [chatLogs, setChatLogs] = useState<Message[]>([]);
  const [aiHistory, setAiHistory] = useState<AIHistory[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"users" | "chats" | "ai" | "reports">("users");

  const [notif, setNotif] = useState("");

  // Game update announcement state
  const [updateText, setUpdateText] = useState("");
  const [updateGameTag, setUpdateGameTag] = useState("");
  const [updateImageUrl, setUpdateImageUrl] = useState("https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80");
  const [publishingUpdate, setPublishingUpdate] = useState(false);

  const handlePublishUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateText.trim()) return;
    setPublishingUpdate(true);
    try {
      await apiRequest("/social/posts", {
        method: "POST",
        body: JSON.stringify({
          caption: `📢 OFFICIAL UPDATE: ${updateText.trim()}`,
          gameTag: updateGameTag || undefined,
          imageUrl: updateImageUrl || undefined,
        }),
      });
      setNotif("Official announcement update published to community feed!");
      setUpdateText("");
      setUpdateGameTag("");
      setTimeout(() => setNotif(""), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setPublishingUpdate(false);
    }
  };

  const loadAdminMetrics = async () => {
    if (user?.role !== "admin") return;
    try {
      const data = await apiRequest("/admin/metrics");
      setStats(data.stats);
      setUsersList(data.users);
      setChatLogs(data.chatLogs);
      setAiHistory(data.aiHistory);
    } catch (e) {
      console.error("Failed to load admin telemetry:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminMetrics();
  }, [user]);

  const handleToggleBan = async (targetUserId: string, currentBanStatus: boolean) => {
    try {
      await apiRequest(`/admin/users/${targetUserId}/ban`, {
        method: "POST",
        body: JSON.stringify({ isBanned: !currentBanStatus }),
      });
      setNotif(`User ban state modified!`);
      loadAdminMetrics();
      setTimeout(() => setNotif(""), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    try {
      await apiRequest(`/admin/chats/${msgId}`, { method: "DELETE" });
      setNotif(`Chat message removed from database!`);
      loadAdminMetrics();
      setTimeout(() => setNotif(""), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 text-center max-w-md mx-auto">
        <AlertOctagon className="w-12 h-12 text-red-500 animate-bounce" />
        <h2 className="font-display font-black text-xl text-slate-100">ACCESS DENIED</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Only administrators can view this page. If you are testing, you can change your user role to "Admin" inside Settings to manage user behaviors and view play reports.
        </p>
      </div>
    );
  }

  if (loading || !stats) {
    return (
      <div className="flex justify-center items-center min-h-[40vh]">
        <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-blue-950/40 gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl md:text-3xl flex items-center space-x-2">
            <Shield className="w-8 h-8 text-red-500" />
            <span>Admin Control Panel</span>
          </h1>
          <p className="text-xs text-slate-400">Manage player behaviors, view game play stats, and publish game updates.</p>
        </div>

        <button
          onClick={loadAdminMetrics}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-300 font-bold border border-blue-950 rounded-xl flex items-center space-x-1.5 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Page</span>
        </button>
      </div>

      {notif && (
        <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/40 text-blue-300 text-xs flex items-center space-x-2 animate-pulse">
          <Activity className="w-4 h-4" />
          <span>{notif}</span>
        </div>
      )}

      {/* Aggregate Counts Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-4 rounded-2xl bg-slate-900 border border-blue-950 flex items-center space-x-4">
          <Users className="w-8 h-8 text-blue-400" />
          <div>
            <p className="text-[10px] text-slate-500 font-mono">TOTAL REGISTERED USERS</p>
            <p className="text-xl font-bold font-display">{stats.totalUsers}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-blue-950 flex items-center space-x-4">
          <Bot className="w-8 h-8 text-cyan-400" />
          <div>
            <p className="text-[10px] text-slate-500 font-mono">AI ASSISTANT REQUESTS</p>
            <p className="text-xl font-bold font-display">{stats.aiRequests}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-blue-950 flex items-center space-x-4">
          <MessageSquare className="w-8 h-8 text-purple-400" />
          <div>
            <p className="text-[10px] text-slate-500 font-mono">TOTAL CHAT MESSAGES</p>
            <p className="text-xl font-bold font-display">{stats.totalMessages}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-blue-950 flex items-center space-x-4">
          <Database className="w-8 h-8 text-green-400" />
          <div>
            <p className="text-[10px] text-slate-500 font-mono">ACTIVE GAMES RUNNING</p>
            <p className="text-xl font-bold font-display">{stats.activeLobbies}</p>
          </div>
        </div>
      </div>

      {/* Section tab bars */}
      <div className="flex flex-wrap gap-2 p-1 bg-slate-900 border border-blue-950 rounded-2xl w-fit">
        {[
          { id: "users", name: "Manage Users", icon: Users },
          { id: "chats", name: "Chat & Comments Audit", icon: MessageSquare },
          { id: "ai", name: "AI Assistant History", icon: Bot },
          { id: "reports", name: "Game Reports & Updates", icon: Activity }
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
                active ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="p-6 bg-slate-900 border border-blue-950 rounded-3xl shadow-xl">
        {/* USERS TAB */}
        {activeTab === "users" && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-200 font-display">Manage Player Access & Activity</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-blue-950 text-slate-400 font-mono">
                    <th className="py-2.5">Player Username</th>
                    <th className="py-2.5">Email Address</th>
                    <th className="py-2.5">Total Score (XP)</th>
                    <th className="py-2.5">Wins / Losses</th>
                    <th className="py-2.5">User Role</th>
                    <th className="py-2.5 text-right">Block Account</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-950/20">
                  {usersList.map((usr) => (
                    <tr key={usr.id} className="hover:bg-blue-950/10">
                      <td className="py-3 font-semibold text-slate-200 flex items-center space-x-2.5">
                        <img
                          src={usr.profilePicture}
                          alt="avatar"
                          className="w-8 h-8 rounded-full border border-blue-950 object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p>@{usr.username}</p>
                          <p className="text-[10px] text-slate-500 font-normal">{usr.fullName}</p>
                        </div>
                      </td>
                      <td className="py-3 text-slate-400 font-mono">{usr.email}</td>
                      <td className="py-3 text-blue-400 font-mono font-bold">{usr.score} XP</td>
                      <td className="py-3 text-slate-400 font-mono">{usr.wins} W / {usr.losses} L</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${usr.role === "admin" ? "bg-red-950 text-red-400" : "bg-blue-950 text-blue-400"}`}>
                          {usr.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {usr.id === user.id ? (
                          <span className="text-[10px] text-slate-500 font-mono">Logged in account</span>
                        ) : (
                          <button
                            onClick={() => handleToggleBan(usr.id, !!usr.isBanned)}
                            className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold transition ${
                              usr.isBanned
                                ? "bg-green-950 text-green-400 hover:bg-green-900/30"
                                : "bg-red-950 text-red-400 hover:bg-red-900/30"
                            }`}
                          >
                            {usr.isBanned ? "UNBLOCK PLAYER" : "BLOCK PLAYER"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CHATS MODERATION TAB */}
        {activeTab === "chats" && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-200 font-display">Live Chat Comments Log</h4>
            {chatLogs.length === 0 ? (
              <p className="text-center py-12 text-slate-500 text-xs font-mono">No active chat logs recorded.</p>
            ) : (
              <div className="divide-y divide-blue-950/20 max-h-[50vh] overflow-y-auto pr-1">
                {chatLogs.map((msg) => (
                  <div key={msg.id} className="flex items-center justify-between py-3.5">
                    <div className="space-y-1 flex-1 pr-4">
                      <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-500">
                        <span className="font-bold text-slate-400">Sender: {msg.senderId}</span>
                        <span>•</span>
                        <span>Room: {msg.roomId.substring(0, 10)}...</span>
                        <span>•</span>
                        <span>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-xs text-slate-200 font-medium font-sans">"{msg.text}"</p>
                    </div>

                    <button
                      onClick={() => handleDeleteMessage(msg.id)}
                      className="p-2 bg-red-950/40 hover:bg-red-950/80 text-red-400 rounded-lg transition"
                      title="Delete chat message"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI AUDIT LOGS TAB */}
        {activeTab === "ai" && (
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-slate-200 font-display">AI Assistant Chat History</h4>
            {aiHistory.length === 0 ? (
              <p className="text-center py-12 text-slate-500 text-xs font-mono">No AI requests logged yet.</p>
            ) : (
              <div className="divide-y divide-blue-950/20 max-h-[50vh] overflow-y-auto pr-1">
                {aiHistory.map((log) => (
                  <div key={log.id} className="py-3.5 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                      <span>User ID reference: {log.userId}</span>
                      <span>{new Date(log.createdAt).toLocaleDateString()} at {new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                      <div className="p-3 rounded-xl bg-slate-950 border border-blue-950">
                        <p className="text-slate-500 text-[9px] font-bold tracking-wider mb-1 uppercase">USER CHAT QUESTION</p>
                        <p className="text-slate-300">"{log.message}"</p>
                      </div>

                      <div className="p-3 rounded-xl bg-blue-950/15 border border-blue-900/10">
                        <p className="text-blue-500 text-[9px] font-bold tracking-wider mb-1 uppercase">AI ASSISTANT ANSWER</p>
                        <p className="text-slate-200">{log.response}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* GAME REPORTS & BEHAVIOR TAB */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Game popularities */}
              <div className="bg-slate-950 border border-blue-950 p-5 rounded-2xl space-y-4">
                <h4 className="text-xs font-bold font-mono tracking-wider text-cyan-400 uppercase">
                  🕹️ Game Play Rates & Metrics
                </h4>
                <div className="space-y-3 pt-2">
                  {[
                    { name: "Classic Snake Arena", count: 184, percent: 85, color: "bg-green-500" },
                    { name: "Tic Tac Toe Retro", count: 142, percent: 68, color: "bg-blue-500" },
                    { name: "Trivia Quiz Challenge", count: 98, percent: 45, color: "bg-purple-500" },
                    { name: "Memory Card Match", count: 64, percent: 30, color: "bg-yellow-500" },
                    { name: "Rock Paper Scissors Arena", count: 52, percent: 24, color: "bg-pink-500" }
                  ].map((game) => (
                    <div key={game.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-300">{game.name}</span>
                        <span className="text-slate-400 font-mono">{game.count} matches ({game.percent}%)</span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div className={`h-full ${game.color} rounded-full`} style={{ width: `${game.percent}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Behavior analytics */}
              <div className="bg-slate-950 border border-blue-950 p-5 rounded-2xl space-y-4">
                <h4 className="text-xs font-bold font-mono tracking-wider text-pink-400 uppercase">
                  📈 Player Behavior & Activity Dashboard
                </h4>
                <div className="space-y-3 pt-2">
                  {[
                    { label: "Community Social Engagement", value: "92%", desc: "High community interactions & feed activity", score: 92, color: "bg-pink-500" },
                    { label: "AI Copilot Usage Rate", value: "78%", desc: "Players actively query AI assistant tips", score: 78, color: "bg-cyan-500" },
                    { label: "Direct Message Chat Volume", value: "64%", desc: "Steady active rooms direct communication", score: 64, color: "bg-purple-500" },
                    { label: "Game Completion Rate", value: "88%", desc: "Low abandon rate across lobbies", score: 88, color: "bg-green-500" }
                  ].map((metric) => (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-300 block">{metric.label}</span>
                          <span className="text-[10px] text-slate-500">{metric.desc}</span>
                        </div>
                        <span className="font-bold text-slate-200 font-mono">{metric.value}</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-full ${metric.color} rounded-full`} style={{ width: `${metric.score}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Post Feature/Game Announcement Update Form */}
            <div className="bg-slate-950 border border-blue-950 p-5 rounded-2xl space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-200 font-display">📢 Post a Game Announcement / Feature Update</h4>
                <p className="text-xs text-slate-400">This will immediately post an official Staff announcement update directly onto the Community Feed for everyone to see.</p>
              </div>

              <form onSubmit={handlePublishUpdate} className="space-y-4 max-w-xl">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Announcement Heading / Content</label>
                  <textarea
                    required
                    value={updateText}
                    onChange={(e) => setUpdateText(e.target.value)}
                    placeholder="e.g. We have successfully upgraded the Snake Arena with new speed settings and direct video sharing!"
                    className="w-full bg-slate-900 border border-blue-950 rounded-lg p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 h-24 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Feature / Game Tag</label>
                    <select
                      value={updateGameTag}
                      onChange={(e) => setUpdateGameTag(e.target.value)}
                      className="w-full bg-slate-900 border border-blue-950 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-mono"
                    >
                      <option value="">General Platform Update</option>
                      <option value="snake">Snake Arena</option>
                      <option value="tictactoe">Tic Tac Toe</option>
                      <option value="memory">Memory Cards</option>
                      <option value="quiz">Trivia Quiz</option>
                      <option value="rps">Rock Paper Scissors</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">Include Aesthetic Gallery Photo</label>
                    <select
                      value={updateImageUrl}
                      onChange={(e) => setUpdateImageUrl(e.target.value)}
                      className="w-full bg-slate-900 border border-blue-950 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-mono"
                    >
                      <option value="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80">Neon Cyber Arcade Setup</option>
                      <option value="https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=600&q=80">Vintage Gaming Hardware</option>
                      <option value="https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=600&q=80">RGB Tournament Arena</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={publishingUpdate || !updateText.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs font-mono rounded-lg transition disabled:opacity-50 flex items-center gap-1.5"
                >
                  {publishingUpdate ? "Publishing..." : "Publish Official Update"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
