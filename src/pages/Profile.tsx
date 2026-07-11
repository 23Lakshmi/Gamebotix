import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { MatchHistory } from "../types.js";
import {
  User,
  Mail,
  Lock,
  Trophy,
  History,
  CheckCircle,
  AlertCircle,
  Camera,
  RefreshCw
} from "lucide-react";

export const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);

  const [profileStatus, setProfileStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const loadMatches = async () => {
    try {
      const data = await apiRequest("/games/history");
      setMatches(data.history || []);
    } catch (e) {
      console.error("Failed to load match history:", e);
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    setSubmittingProfile(true);
    try {
      await apiRequest("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ fullName, email, profilePicture }),
      });
      await refreshUser();
      setProfileStatus({ type: "success", text: "Profile details updated successfully!" });
    } catch (err: any) {
      setProfileStatus({ type: "error", text: err.message || "Failed to update profile." });
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (!oldPassword || !newPassword) {
      setPasswordStatus({ type: "error", text: "Both current and new passwords are required." });
      return;
    }
    setSubmittingPassword(true);
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      setOldPassword("");
      setNewPassword("");
      setPasswordStatus({ type: "success", text: "Security credentials updated successfully!" });
    } catch (err: any) {
      setPasswordStatus({ type: "error", text: err.message || "Incorrect current password." });
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleRandomizeAvatar = () => {
    const randomSeed = Math.floor(Math.random() * 100000);
    setProfilePicture(`https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}`);
  };

  if (!user) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-blue-950/40">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl md:text-3xl">Pilot Profile Controls</h1>
          <p className="text-xs text-slate-400">Modify credentials, adjust avatars, and inspect match histories</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Avatar generator + update profile details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl">
            <h3 className="font-display font-bold text-lg text-slate-200 mb-6 flex items-center space-x-2">
              <User className="w-5 h-5 text-blue-500" />
              <span>Personal Pilot Information</span>
            </h3>

            {profileStatus && (
              <div
                className={`mb-6 p-4 rounded-xl text-xs flex items-center space-x-2 border ${
                  profileStatus.type === "success"
                    ? "bg-blue-950/40 border-blue-800/40 text-blue-300"
                    : "bg-red-950/40 border-red-800/40 text-red-300"
                }`}
              >
                {profileStatus.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{profileStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-6">
              {/* Avatar management */}
              <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6 pb-6 border-b border-blue-950/40">
                <div className="relative">
                  <img
                    src={profilePicture}
                    alt="avatar"
                    className="w-24 h-24 rounded-full border-2 border-blue-500 p-1 bg-slate-950 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    onClick={handleRandomizeAvatar}
                    className="absolute bottom-0 right-0 p-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white transition shadow-md"
                    title="Randomize Avatar"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2 text-center sm:text-left flex-1">
                  <p className="text-sm font-semibold text-slate-200">Pilot Avatar Seed</p>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Generate an instant stylish vector character, or paste any custom PNG/JPEG absolute address link.
                  </p>
                  <input
                    type="text"
                    value={profilePicture}
                    onChange={(e) => setProfilePicture(e.target.value)}
                    className="w-full max-w-md px-3 py-1.5 bg-slate-950 text-xs border border-blue-950 rounded-lg text-slate-300 focus:outline-none"
                    placeholder="https://example.com/avatar.png"
                  />
                </div>
              </div>

              {/* Form entries */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="px-4 py-2.5 bg-slate-950 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 transition"
                  />
                </div>

                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Pilot Username</label>
                  <input
                    type="text"
                    value={user.username}
                    disabled
                    className="px-4 py-2.5 bg-slate-950 border border-blue-950/40 text-slate-500 rounded-xl text-sm cursor-not-allowed font-mono"
                  />
                </div>

                <div className="flex flex-col space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Email Coordinates</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-4 py-2.5 bg-slate-950 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 transition"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submittingProfile}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition flex items-center space-x-2 disabled:opacity-50"
                >
                  {submittingProfile ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Save Pilot Profile</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Match Ledger Records */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl">
            <h3 className="font-display font-bold text-lg text-slate-200 mb-6 flex items-center space-x-2">
              <History className="w-5 h-5 text-blue-500" />
              <span>Historical Match Ledgers</span>
            </h3>

            {loadingMatches ? (
              <div className="flex justify-center py-12">
                <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
              </div>
            ) : matches.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs font-mono">
                No matches registered on the platform databases yet. Launch games to sync!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-blue-950 text-slate-400 font-mono">
                      <th className="py-3 px-2">Game Type</th>
                      <th className="py-3 px-2">Winner</th>
                      <th className="py-3 px-2">Opponent(s)</th>
                      <th className="py-3 px-2">Score registered</th>
                      <th className="py-3 px-2 text-right">Date Finished</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-950/30">
                    {matches.map((m) => {
                      const isWinner = m.winnerId === user.id;
                      const isDraw = m.winnerId === "draw";
                      const opponent = m.playerNames.filter((p) => p !== user.username).join(", ") || "CPU Robot";

                      return (
                        <tr key={m.id} className="hover:bg-blue-950/10">
                          <td className="py-3.5 px-2 capitalize font-semibold text-slate-200">
                            {m.gameType === "rps" ? "Rock Paper Scissors" : m.gameType}
                          </td>
                          <td className="py-3.5 px-2 font-mono">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isWinner
                                  ? "bg-green-950/40 text-green-400 border border-green-900/30"
                                  : isDraw
                                  ? "bg-yellow-950/40 text-yellow-400 border border-yellow-900/30"
                                  : "bg-red-950/40 text-red-400 border border-red-900/30"
                              }`}
                            >
                              {isWinner ? "WIN" : isDraw ? "DRAW" : "LOSS"}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 text-slate-400 font-mono">
                            {opponent}
                          </td>
                          <td className="py-3.5 px-2 text-blue-400 font-mono font-bold">
                            +{m.scores[user.username] || 0} XP
                          </td>
                          <td className="py-3.5 px-2 text-slate-500 font-mono text-right">
                            {new Date(m.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Stat Cards + Change Password */}
        <div className="space-y-6">
          {/* XP Statistics */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-200 flex items-center space-x-2">
              <Trophy className="w-5 h-5 text-blue-500" />
              <span>XP Coordinates</span>
            </h3>

            <div className="space-y-3.5 pt-2 font-mono text-xs text-slate-400">
              <div className="flex justify-between items-center py-2 border-b border-blue-950/40">
                <span>Total XP points:</span>
                <span className="text-blue-400 font-bold">{user.score} XP</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-blue-950/40">
                <span>Wins:</span>
                <span className="text-green-400 font-bold">{user.wins} Games</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-blue-950/40">
                <span>Losses:</span>
                <span className="text-red-400 font-bold">{user.losses} Games</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-blue-950/40">
                <span>Combat Role:</span>
                <span className="text-purple-400 font-bold uppercase">{user.role}</span>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl">
            <h3 className="font-display font-bold text-lg text-slate-200 mb-6 flex items-center space-x-2">
              <Lock className="w-5 h-5 text-blue-500" />
              <span>Modify Access Keys</span>
            </h3>

            {passwordStatus && (
              <div
                className={`mb-4 p-4 rounded-xl text-xs flex items-center space-x-2 border ${
                  passwordStatus.type === "success"
                    ? "bg-blue-950/40 border-blue-800/40 text-blue-300"
                    : "bg-red-950/40 border-red-800/40 text-red-300"
                }`}
              >
                {passwordStatus.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passwordStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="flex flex-col space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Current Password</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="px-4 py-2 bg-slate-950 border border-blue-950 rounded-xl text-xs focus:outline-none focus:border-blue-500 text-slate-200 transition"
                  placeholder="••••••••"
                />
              </div>

              <div className="flex flex-col space-y-1.5">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">New Access Key</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="px-4 py-2 bg-slate-950 border border-blue-950 rounded-xl text-xs focus:outline-none focus:border-blue-500 text-slate-200 transition"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPassword}
                className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {submittingPassword ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>Update Credentials</span>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
