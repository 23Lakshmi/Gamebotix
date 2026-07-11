import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { Gamepad2, UserPlus, User, Mail, Lock, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

export const Signup: React.FC = () => {
  const { signup, error, setError } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !username || !email || !password) {
      setError("Please fill in all registration fields.");
      return;
    }
    setSubmitting(true);
    try {
      await signup(fullName, username, email, password);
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
        {/* Decorative Top Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-500 to-purple-500"></div>

        <div className="flex flex-col items-center space-y-2 mb-6 text-center">
          <Gamepad2 className="w-12 h-12 text-blue-500 animate-pulse" />
          <h2 className="font-display font-black text-2xl text-slate-100 tracking-wider">CREATE PILOT ID</h2>
          <p className="text-slate-400 text-xs">Establish your gaming signature on the database</p>
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-950/40 border border-red-800/40 text-red-300 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-11 pr-4 py-2.5 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Desired Username</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username123"
                className="w-full pl-11 pr-4 py-2.5 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full pl-11 pr-4 py-2.5 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <div className="flex flex-col space-y-1">
            <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider font-mono">Secure Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-2.5 bg-slate-950/60 border border-blue-950 rounded-xl text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder-slate-600 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl text-sm shadow-lg shadow-blue-600/20 transition transform hover:scale-102 flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Establish Pilot Key</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-400">
          Already have a signature key?{" "}
          <Link to="/login" className="text-blue-400 font-semibold hover:text-blue-300 transition">
            Initialize Access
          </Link>
        </div>
      </div>
    </div>
  );
};
