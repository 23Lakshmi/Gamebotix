import React, { useState } from "react";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import {
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Bell,
  Shield,
  Palette,
  CheckCircle,
  HelpCircle
} from "lucide-react";

export const Settings: React.FC = () => {
  const { user } = useAuth();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [themeColor, setThemeColor] = useState("cosmic-indigo");

  const [successMsg, setSuccessMsg] = useState("");

  const handleSaveSettings = () => {
    // Simulated settings local save
    localStorage.setItem("sound_enabled", String(soundEnabled));
    localStorage.setItem("music_enabled", String(musicEnabled));
    localStorage.setItem("notifications_enabled", String(notificationsEnabled));
    localStorage.setItem("theme_color", themeColor);

    setSuccessMsg("System configuration updated successfully!");
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1 pb-4 border-b border-blue-950/40">
        <h1 className="font-display font-black text-2xl md:text-3xl">System Configurations</h1>
        <p className="text-xs text-slate-400">Manage audio mixers, visual profiles, and combat privileges</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {successMsg && (
          <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/40 text-blue-300 text-xs flex items-center space-x-2 animate-pulse">
            <CheckCircle className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Audio mixer card */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl space-y-4">
          <h3 className="font-display font-bold text-lg text-slate-200 flex items-center space-x-2">
            <Volume2 className="w-5 h-5 text-blue-400" />
            <span>Audio & Sound Mixer</span>
          </h3>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-200">Arcade Sound Effects</p>
                <p className="text-[11px] text-slate-500 font-mono">Toggles clicks, matches and countdown chimes</p>
              </div>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition uppercase ${
                  soundEnabled
                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                    : "bg-slate-950 text-slate-500 border border-blue-950"
                }`}
              >
                {soundEnabled ? "Enabled" : "Muted"}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-200">Ambient Background loops</p>
                <p className="text-[11px] text-slate-500 font-mono">Simulates nostalgic synthesizers loop tracks</p>
              </div>
              <button
                onClick={() => setMusicEnabled(!musicEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition uppercase ${
                  musicEnabled
                    ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                    : "bg-slate-950 text-slate-500 border border-blue-950"
                }`}
              >
                {musicEnabled ? "Enabled" : "Muted"}
              </button>
            </div>
          </div>
        </div>

        {/* System Alert Preferences */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl space-y-4">
          <h3 className="font-display font-bold text-lg text-slate-200 flex items-center space-x-2">
            <Bell className="w-5 h-5 text-blue-400" />
            <span>Notification Coordinates</span>
          </h3>

          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="text-xs font-semibold text-slate-200">Interactive Game invites</p>
              <p className="text-[11px] text-slate-500 font-mono">Receive matches alerts from players online</p>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition uppercase ${
                notificationsEnabled
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                  : "bg-slate-950 text-slate-500 border border-blue-950"
              }`}
            >
              {notificationsEnabled ? "On" : "Off"}
            </button>
          </div>
        </div>

        {/* Secure Admin Gate card */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-blue-900/20 shadow-xl space-y-4">
          <h3 className="font-display font-bold text-lg text-slate-200 flex items-center space-x-2">
            <Shield className="w-5 h-5 text-red-500" />
            <span>Secure Admin Portal Gate</span>
          </h3>

          <div className="space-y-3 pt-2">
            <p className="text-xs text-slate-400 leading-relaxed">
              Administration access is strictly restricted to verified system operators. General player accounts cannot promote themselves. To perform administration duties, log out and sign in using separate administrator credentials via the dedicated <strong>Admin Portal</strong> tab on the sign-in page.
            </p>
            {user?.role === "admin" ? (
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-red-950/20 border border-red-800/20 text-xs font-mono text-red-400">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>You are recognized as ADMIN</span>
              </div>
            ) : (
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-blue-950/20 border border-blue-800/20 text-xs font-mono text-blue-400">
                <Shield className="w-3.5 h-3.5" />
                <span>Player Role Secured</span>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={handleSaveSettings}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition"
          >
            Save All Configurations
          </button>
        </div>
      </div>
    </div>
  );
};
