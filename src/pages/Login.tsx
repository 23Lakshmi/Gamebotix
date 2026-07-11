import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { Gamepad2, LogIn, Lock, Mail, AlertCircle, RefreshCw, Shield } from "lucide-react";

export const Login: React.FC = () => {
  const { login, adminLogin, error, setError } = useAuth();
  const navigate = useNavigate();
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (isAdminMode && !adminKey) {
      setError("Please enter the Admin Secret Key.");
      return;
    }
    setSubmitting(true);
    try {
      if (isAdminMode) {
        await adminLogin(username, password, adminKey);
      } else {
        await login(username, password);
      }
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 grid-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900 border border-blue-900/40 shadow-2xl relative overflow-hidden">
        {/* Glow Element */}
        <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1.5 bg-gradient-to-r ${isAdminMode ? 'from-red-500 to-amber-500' : 'from-blue-500 to-cyan-500'} rounded-full transition-all duration-300`}></div>

        <div className="flex flex-col items-center space-y-2 mb-6 text-center">
          {isAdminMode ? (
            <Shield className="w-12 h-12 text-red-500 animate-pulse" />
          ) : (
            <Gamepad2 className="w-12 h-12 text-blue-500 animate-bounce" />
          )}
          <h2 className="font-display font-black text-2xl text-slate-100 tracking-wider">
            {isAdminMode ? "SECURE ADMIN PORTAL" : "WELCOME BACK PLAYER"}
          </h2>
          <p className="text-slate-400 text-xs">
            {isAdminMode ? "System operator authentication gate" : "Enter your GameBotix coordinates to resume play"}
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="grid grid-cols-2 p-1 bg-slate-950 border border-blue-950/60 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setError(null);
            }}
            className={`py-2 text-xs font-bold font-mono rounded-lg transition-all ${
              !isAdminMode
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            🕹️ Player Login
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(true);
              setError(null);
            }}
            className={`py-2 text-xs font-bold font-mono rounded-lg transition-all ${
              isAdminMode
                ? "bg-red-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            🛡️ Admin Portal
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/40 text-red-300 text-xs flex items-start space-x-2 animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
              {isAdminMode ? "Admin Username" : "Username or Email"}
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isAdminMode ? "admin" : "pro_gamer or pro@gamebotix.com"}
                className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <div className="flex flex-col space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">Password</label>
              {!isAdminMode && (
                <Link to="/forgot-password" className="text-xs text-blue-400 hover:text-blue-300 transition">
                  Forgot Coordinates?
                </Link>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          {isAdminMode && (
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">
                Admin Secret Key
              </label>
              <div className="relative">
                <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter Master Security Passkey"
                  className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-red-950/40 rounded-xl text-sm focus:outline-none focus:border-red-500 text-slate-200 placeholder-slate-600 transition"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-3 text-white font-bold rounded-xl text-sm shadow-lg transition transform hover:scale-102 flex items-center justify-center space-x-2 disabled:opacity-50 ${
              isAdminMode
                ? "bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 shadow-red-600/20"
                : "bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-blue-600/20"
            }`}
          >
            {submitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>{isAdminMode ? "Authenticate Admin" : "Initialize Login"}</span>
              </>
            )}
          </button>
        </form>

        {!isAdminMode && (
          <div className="mt-8 text-center text-xs text-slate-400">
            New to the Network?{" "}
            <Link to="/signup" className="text-blue-400 font-semibold hover:text-blue-300 transition">
              Create New Pilot Key
            </Link>
          </div>
        )}

        {/* Guest Demo Coordinates Panel */}
        <div className="mt-6 p-4 rounded-xl bg-blue-950/10 border border-blue-900/10 text-[11px] font-mono text-slate-500 space-y-1.5">
          <p className="font-semibold text-blue-400 mb-1">🎮 Demo Coordinates:</p>
          {isAdminMode ? (
            <>
              <p>Username: <span className="text-slate-300">admin</span></p>
              <p>Password: <span className="text-slate-300">admin123</span></p>
              <p>Secret Key: <span className="text-red-400">GameBotixAdmin2026!</span></p>
            </>
          ) : (
            <>
              <p>Username: <span className="text-slate-300">pro_gamer</span></p>
              <p>Password: <span className="text-slate-300">player123</span></p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
