import React, { useState, useEffect } from "react";
import { apiRequest } from "../api.js";
import { User } from "../types.js";
import { Trophy, Medal, Search, RefreshCw, Star, Flame, Crown } from "lucide-react";

export const Leaderboard: React.FC = () => {
  const [leaders, setLeaders] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"global" | "weekly" | "monthly">("global");

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/games/leaderboard?timeframe=${filterType}`);
      setLeaders(data.leaderboard || []);
    } catch (e) {
      console.error("Failed to load leaders ranking:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, [filterType]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl md:text-3xl flex items-center space-x-2">
            <Trophy className="w-8 h-8 text-brand-cyan glow-cyan" />
            <span>Leaderboard Rankings</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono">Compare your score with players around the world</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
          {(["global", "weekly", "monthly"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterType(tab)}
              className={`px-4 py-1.5 rounded text-[10px] font-mono uppercase font-bold tracking-wider transition ${
                filterType === tab
                  ? "bg-brand-cyan text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top 3 Podium Cards */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
          {leaders.slice(0, 3).map((player, idx) => {
            const podiumStyles = [
              { border: "border-brand-cyan/40", bg: "bg-slate-900", color: "text-brand-cyan", label: "1st Place", icon: Crown },
              { border: "border-slate-500/40", bg: "bg-slate-900", color: "text-slate-400", label: "2nd Place", icon: Medal },
              { border: "border-slate-700/40", bg: "bg-slate-900", color: "text-slate-600", label: "3rd Place", icon: Medal },
            ];

            const style = podiumStyles[idx] || podiumStyles[2];
            const IconComponent = style.icon;

            return (
              <div
                key={player.id}
                className={`p-6 rounded-lg border ${style.border} ${style.bg} relative overflow-hidden flex flex-col items-center text-center space-y-3.5`}
              >
                {/* Ranking Emblem Badge */}
                <div className={`absolute top-4 right-4 p-1.5 rounded bg-slate-950 border ${style.border}`}>
                  <IconComponent className={`w-5 h-5 ${style.color}`} />
                </div>

                <img
                  src={player.profilePicture}
                  alt={player.username}
                  className={`w-16 h-16 rounded-lg border-2 ${style.border} p-1 object-cover`}
                  referrerPolicy="no-referrer"
                />

                <div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest font-bold ${style.color}`}>
                    {style.label}
                  </span>
                  <h4 className="font-mono font-bold text-base text-slate-100 mt-1">@{player.username}</h4>
                  <p className="text-xs text-slate-400 truncate max-w-xs">{player.fullName}</p>
                </div>

                <div className="px-4 py-1.5 bg-slate-950 rounded border border-slate-850 font-mono text-xs text-brand-cyan font-bold">
                  {player.score} XP
                </div>
              </div>
            );
          })}
        </div>

        {/* Remaining list leaderboard table */}
        <div className="lg:col-span-3 p-6 rounded-lg bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="font-mono font-bold text-slate-200 uppercase text-xs">All Players</h3>
            <span className="text-[10px] font-mono text-slate-500">SORTED BY HIGHEST XP</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="w-6 h-6 text-brand-cyan animate-spin" />
            </div>
          ) : leaders.length === 0 ? (
            <p className="text-center py-12 text-slate-600 text-xs font-mono">No player scores recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-800">
              {leaders.map((player, idx) => (
                <div key={player.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center space-x-4">
                    {/* Rank indices */}
                    <span className="w-6 font-mono text-xs font-bold text-slate-500 text-center">
                      #{idx + 1}
                    </span>
                    <img
                      src={player.profilePicture}
                      alt="avatar"
                      className="w-10 h-10 rounded-lg border border-slate-850 p-0.5 object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <p className="font-bold text-xs uppercase font-mono text-slate-200">
                        @{player.username}{" "}
                        {player.role === "admin" && (
                          <span className="px-1.5 py-0.5 rounded text-[8px] bg-red-950 text-red-400 font-bold border border-red-900/20 ml-1">
                            ADMIN
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400">{player.fullName}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-6">
                    <span className="hidden sm:inline-flex items-center space-x-1 text-xs font-mono text-slate-500">
                      <Flame className="w-3.5 h-3.5 text-brand-cyan" />
                      <span>{player.wins} Wins</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-brand-cyan bg-slate-950/80 px-3 py-1 rounded border border-slate-800">
                      {player.score} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
