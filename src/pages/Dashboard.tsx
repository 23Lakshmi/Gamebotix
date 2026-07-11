import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { MatchHistory, AIHistory } from "../types.js";
import {
  Gamepad2,
  Trophy,
  Activity,
  Bot,
  ArrowRight,
  TrendingUp,
  Award,
  CheckCircle,
  HelpCircle,
  Play
} from "lucide-react";

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    user: any;
    notifications: any[];
    recentMatches: MatchHistory[];
    aiLogs: AIHistory[];
    achievements: Array<{ title: string; description: string; createdAt: string }>;
  } | null>(null);

  const loadDashboardData = async () => {
    try {
      const summary = await apiRequest("/dashboard/summary");
      setData(summary);
    } catch (e) {
      console.error("Failed to load summary stats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Gamepad2 className="w-12 h-12 text-blue-500 animate-spin" />
        <p className="font-mono text-xs text-slate-400">CONNECTING...</p>
      </div>
    );
  }

  const profile = data.user || user;
  const totalGames = profile.wins + profile.losses;
  const winRate = totalGames > 0 ? Math.round((profile.wins / totalGames) * 100) : 0;

  // Static recommendations if no history exists
  const recommendedGames = [
    { name: "Snake Arena", path: "/games?play=snake", color: "from-green-500/20 to-emerald-500/10", border: "border-green-500/20", emoji: "🐍" },
    { name: "Tic Tac Toe (Multiplayer)", path: "/multiplayer", color: "from-blue-500/20 to-indigo-500/10", border: "border-blue-500/20", emoji: "❌⭕" },
    { name: "Gaming & Tech Trivia", path: "/games?play=quiz", color: "from-purple-500/20 to-fuchsia-500/10", border: "border-purple-500/20", emoji: "🧠" },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative p-6 md:p-8 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <Gamepad2 className="w-48 h-48 text-brand-cyan" />
        </div>
        <div className="max-w-2xl space-y-3 relative z-10">
          <span className="text-[10px] font-mono font-bold tracking-widest text-brand-cyan uppercase bg-brand-cyan/10 px-2 py-0.5 rounded border border-brand-cyan/20">Player Dashboard</span>
          <h1 className="font-display font-black text-2xl md:text-4xl text-slate-100">
            Welcome back, <span className="text-brand-cyan glow-cyan">@{profile.username}</span>
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed font-mono">
            Your profile is active. You can play multiplayer games, chat with other players, or talk to the AI gaming assistant.
          </p>
        </div>
      </div>

      {/* Core Counters Bento Grid - Dashed Industrial Spec */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="hardware-stat-box flex items-center justify-between group">
          <div className="space-y-1">
            <p className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Rating Score</p>
            <p className="text-2xl font-black font-mono text-brand-cyan glow-cyan">{profile.score} XP</p>
          </div>
          <Trophy className="w-7 h-7 text-brand-cyan/80 group-hover:scale-105 transition" />
        </div>

        <div className="hardware-stat-box flex items-center justify-between group">
          <div className="space-y-1">
            <p className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Matches Played</p>
            <p className="text-2xl font-black font-mono text-slate-100">{totalGames}</p>
          </div>
          <Activity className="w-7 h-7 text-brand-cyan/80 group-hover:scale-105 transition" />
        </div>

        <div className="hardware-stat-box flex items-center justify-between group">
          <div className="space-y-1">
            <p className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Total Victories</p>
            <p className="text-2xl font-black font-mono text-green-400">{profile.wins} W</p>
          </div>
          <CheckCircle className="w-7 h-7 text-green-500/80 group-hover:scale-105 transition" />
        </div>

        <div className="hardware-stat-box flex items-center justify-between group">
          <div className="space-y-1">
            <p className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Win Rate</p>
            <p className="text-2xl font-black font-mono text-purple-400">{winRate}%</p>
          </div>
          <TrendingUp className="w-7 h-7 text-purple-500/80 group-hover:scale-105 transition" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Matches Ledger */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-black text-sm uppercase tracking-wider text-slate-200">Recent Match History</h3>
            <Link to="/games" className="text-xs font-mono font-bold text-brand-cyan hover:underline flex items-center space-x-1 transition">
              <span>Browse Games</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-5 rounded-lg bg-slate-900 border border-slate-800 space-y-3">
            {data.recentMatches.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs font-mono">
                No matches played yet. Play a game to see your stats here!
              </div>
            ) : (
              <div className="divide-y divide-slate-800 space-y-3">
                {data.recentMatches.map((match) => {
                  const isWinner = match.winnerId === profile.id;
                  const isDraw = match.winnerId === "draw";
                  return (
                    <div key={match.id} className="flex items-center justify-between pt-3 first:pt-0">
                      <div className="flex items-center space-x-3">
                        <span className="text-lg">
                          {match.gameType === "snake" && "🐍"}
                          {match.gameType === "tictactoe" && "⭕"}
                          {match.gameType === "rps" && "✌️"}
                          {match.gameType === "memory" && "🃏"}
                          {match.gameType === "quiz" && "🧠"}
                          {match.gameType === "guess" && "🎯"}
                        </span>
                        <div>
                          <p className="font-bold text-xs uppercase text-slate-200 font-mono">
                            {match.gameType === "rps" ? "Rock Paper Scissors" : match.gameType}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {new Date(match.createdAt).toLocaleDateString()} AT{" "}
                            {new Date(match.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        {/* Status badge */}
                        <span
                          className={`px-2.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold ${
                            isWinner
                              ? "bg-green-950/40 text-green-400 border border-green-900/30"
                              : isDraw
                              ? "bg-yellow-950/40 text-yellow-400 border border-yellow-900/30"
                              : "bg-red-950/40 text-red-400 border border-red-900/30"
                          }`}
                        >
                          {isWinner ? "WIN" : isDraw ? "DRAW" : "LOSS"}
                        </span>
                        {/* Score display */}
                        <span className="text-xs font-bold text-brand-cyan font-mono">
                          +{match.scores[profile.username] || 0} XP
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Launch Recommendations */}
          <div className="space-y-3 pt-2">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Quick Game Launch</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {recommendedGames.map((game, idx) => (
                <button
                  key={idx}
                  onClick={() => navigate(game.path)}
                  className="p-4 rounded-lg border border-slate-800 bg-slate-900 hover:border-brand-cyan text-left transition flex flex-col justify-between h-28 group"
                >
                  <span className="text-xl">{game.emoji}</span>
                  <div className="flex justify-between items-center w-full">
                    <span className="font-mono font-bold text-xs text-slate-200 truncate pr-2 uppercase">{game.name.replace(" (Multiplayer)", "")}</span>
                    <Play className="w-3 h-3 text-brand-cyan shrink-0 fill-current group-hover:scale-125 transition" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Achievements and AI Companion panel */}
        <div className="space-y-6">
          {/* Achievements Cards */}
          <div className="space-y-4">
            <h3 className="font-display font-black text-sm uppercase tracking-wider text-slate-200">Achievements Unlocked</h3>
            <div className="p-5 rounded-lg bg-slate-900 border border-slate-800 space-y-4">
              {data.achievements.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center text-slate-500">
                  <Award className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-xs font-mono">No achievements unlocked yet</p>
                  <p className="text-[10px] text-slate-600 mt-1">Play games to unlock achievements!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.achievements.map((ach, idx) => (
                    <div key={idx} className="flex items-start space-x-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-850">
                      <Award className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-200 font-mono uppercase">{ach.title}</p>
                        <p className="text-[10px] text-slate-400 leading-relaxed">{ach.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* AI assistant activity log */}
          <div className="space-y-4">
            <h3 className="font-display font-black text-sm uppercase tracking-wider text-slate-200">AI Assistant History</h3>
            <div className="p-5 rounded-lg bg-slate-900 border border-slate-800 space-y-4">
              {data.aiLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center text-slate-500">
                  <Bot className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-xs font-mono">No AI chat history yet.</p>
                  <Link
                    to="/ai-assistant"
                    className="text-[10px] text-brand-cyan mt-1 font-bold hover:underline uppercase font-mono"
                  >
                    Chat with AI →
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.aiLogs.map((log) => (
                    <div key={log.id} className="p-3 rounded-lg bg-slate-950/60 border border-slate-850 space-y-1">
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                        <span>Message</span>
                        <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-300 font-mono truncate">"{log.message}"</p>
                      <div className="border-t border-slate-800/60 my-1.5 pt-1">
                        <p className="text-[10px] text-brand-cyan line-clamp-2 leading-relaxed font-mono">{log.response}</p>
                      </div>
                    </div>
                  ))}
                  <Link
                    to="/ai-assistant"
                    className="block text-center text-xs font-mono font-bold text-brand-cyan hover:underline pt-1 uppercase"
                  >
                    Go to AI Chat
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
