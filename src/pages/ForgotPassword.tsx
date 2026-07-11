import React, { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api.js";
import { Gamepad2, KeyRound, Mail, AlertCircle, ArrowLeft, CheckCircle, RefreshCw } from "lucide-react";

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [success, setSuccess] = useState(false);
  const [debugCode, setDebugCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please provide your email address.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const data = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setDebugCode(data.debugCode);
      setResetSent(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setError("Please enter your new password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, newPassword }),
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 grid-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md p-8 rounded-3xl bg-slate-900 border border-blue-900/40 shadow-2xl relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500"></div>

        <div className="flex flex-col items-center space-y-2 mb-6 text-center">
          <KeyRound className="w-12 h-12 text-blue-500 animate-pulse" />
          <h2 className="font-display font-black text-2xl text-slate-100 tracking-wider">RESET PILOT ACCESS</h2>
          <p className="text-slate-400 text-xs">Verify your pilot email to unlock coordinates</p>
        </div>

        {error && (
          <div className="mb-4 p-4 rounded-xl bg-red-950/40 border border-red-800/40 text-red-300 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-6 text-center">
            <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/30 text-blue-300 text-sm flex items-center justify-center space-x-2">
              <CheckCircle className="w-5 h-5 text-blue-400" />
              <span>Password Reset Successful!</span>
            </div>
            <p className="text-xs text-slate-400">
              Your security credentials have been updated on the database. You can now use your new password.
            </p>
            <Link
              to="/login"
              className="block w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition text-center"
            >
              Sign In Now
            </Link>
          </div>
        ) : !resetSent ? (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pro@gamebotix.com"
                  className="w-full pl-11 pr-4 py-3 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl text-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {submitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <span>Request Verification Code</span>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-5">
            <div className="p-3 rounded-xl bg-blue-950/55 border border-blue-800/20 text-xs space-y-1 text-slate-300">
              <p className="text-blue-400 font-bold font-mono">🔑 Direct Reset Connected!</p>
              <p>Verify Code: <span className="text-yellow-400 font-mono font-bold">{debugCode}</span></p>
              <p className="text-[10px] text-slate-400">Simulation mode: Reset code validated automatically.</p>
            </div>

            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono">Enter New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl text-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {submitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <span>Over-write Credentials</span>
              )}
            </button>
          </form>
        )}

        <div className="mt-8 text-center">
          <Link to="/login" className="text-slate-400 hover:text-slate-200 text-xs flex items-center justify-center space-x-1.5 transition">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
