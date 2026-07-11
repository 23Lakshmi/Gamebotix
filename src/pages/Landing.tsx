import React from "react";
import { Link } from "react-router-dom";
import { Gamepad2, ArrowRight, Shield, Zap, MessageSquare, Bot, Trophy } from "lucide-react";

export const Landing: React.FC = () => {
  const gamesList = [
    { name: "Tic Tac Toe", desc: "Classic grid game. Play against the AI CPU or go head-to-head in real-time online lobbies.", emoji: "❌⭕" },
    { name: "Rock Paper Scissors", desc: "Test your intuition and speed in single-player or instant multi-match room rooms.", emoji: "✊🖐️✌️" },
    { name: "Snake Arena", desc: "Control a classic snake to eat glowing gems and grow without hitting the walls.", emoji: "🐍💎" },
    { name: "Memory Card Pairs", desc: "Improve your memory and match cards to set a new record.", emoji: "🃏🧩" },
    { name: "Tech & Game Quiz", desc: "Show off gaming trivia wisdom and tech knowledge across categories.", emoji: "🧠🎓" },
    { name: "Number Guessing Pro", desc: "A fun number guessing game with helpful clues to find the answer in the fewest turns.", emoji: "🔢🎯" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 grid-bg flex flex-col justify-between">
      {/* Landing Navbar */}
      <nav className="w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-blue-950/40">
        <div className="flex items-center space-x-3">
          <Gamepad2 className="w-8 h-8 text-blue-500 animate-pulse" />
          <span className="font-display font-bold text-xl tracking-wider bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent glow-blue">
            GAMEBOTIX
          </span>
        </div>
        <div className="flex items-center space-x-4">
          <Link to="/login" className="text-sm font-medium text-slate-300 hover:text-white transition">
            Log In
          </Link>
          <Link
            to="/signup"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition transform hover:scale-105 shadow-lg shadow-blue-500/20"
          >
            Create Account
          </Link>
        </div>
      </nav>

      {/* Hero Banner Section */}
      <section className="max-w-5xl mx-auto px-6 py-16 text-center flex flex-col items-center space-y-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-blue-950/60 border border-blue-800/40 text-xs font-mono text-blue-400 animate-bounce">
          <Zap className="w-3.5 h-3.5" />
          <span>GameBotix v2.5 is Live!</span>
        </div>

        <h1 className="font-display font-black text-4xl md:text-6xl tracking-tight leading-tight text-white max-w-4xl">
          The Best Online Home For{" "}
          <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent glow-cyan">
            Social & AI Gaming
          </span>
        </h1>

        <p className="text-slate-400 max-w-2xl text-base md:text-lg">
          Play fun games, challenge other players in real-time rooms, chat with friends, and get helpful tips from the AI Gaming Assistant.
        </p>

        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 pt-4">
          <Link
            to="/signup"
            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xl shadow-blue-600/30 flex items-center justify-center space-x-2 transition transform hover:scale-105"
          >
            <span>Play Now & Earn XP</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/login"
            className="px-8 py-3 bg-slate-900 hover:bg-slate-800 border border-blue-900/30 text-white font-bold rounded-xl flex items-center justify-center space-x-2 transition"
          >
            <span>Access Dashboard</span>
          </Link>
        </div>
      </section>

      {/* Feature Blocks (Bento Style) */}
      <section className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-blue-950/60 flex flex-col space-y-3">
          <Gamepad2 className="w-8 h-8 text-blue-400" />
          <h3 className="font-display font-bold text-lg text-blue-100">6 Interactive Games</h3>
          <p className="text-xs text-slate-400">
            From classic Snake and Memory Pairs to multiplayer Rock Paper Scissors and Tic Tac Toe.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-blue-950/60 flex flex-col space-y-3">
          <Bot className="w-8 h-8 text-cyan-400" />
          <h3 className="font-display font-bold text-lg text-cyan-100">AI Gaming Assistant</h3>
          <p className="text-xs text-slate-400">
            A helpful computer companion that answers game questions and shares strategies.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-blue-950/60 flex flex-col space-y-3">
          <MessageSquare className="w-8 h-8 text-purple-400" />
          <h3 className="font-display font-bold text-lg text-purple-100">Real-Time Social Chat</h3>
          <p className="text-xs text-slate-400">
            Connect instantly with global gamers. Check online presence, typing status, and direct history.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-slate-900/80 border border-blue-950/60 flex flex-col space-y-3">
          <Trophy className="w-8 h-8 text-yellow-400" />
          <h3 className="font-display font-bold text-lg text-yellow-100">Live Leaderboards</h3>
          <p className="text-xs text-slate-400">
            Track weekly, monthly, and global rating XP. Unlock rare achievements with every win streak.
          </p>
        </div>
      </section>

      {/* Supported Games List Grid */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-blue-950/40 w-full">
        <div className="text-center space-y-2 mb-12">
          <h2 className="font-display font-bold text-3xl">Supported Games Arena</h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm">
            Enjoy highly polished client and multiplayer games directly in-app. All scores sync automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gamesList.map((g, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-slate-900/40 hover:bg-slate-900/80 border border-blue-950/30 hover:border-blue-800/40 transition flex flex-col space-y-3 transform hover:-translate-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{g.emoji}</span>
                <span className="text-[10px] font-mono text-blue-500 uppercase font-bold tracking-wider">Playable</span>
              </div>
              <h3 className="font-display font-bold text-lg text-slate-200">{g.name}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{g.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full bg-slate-950 border-t border-blue-950/40 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} GameBotix Gaming Network. All rights reserved.</p>
        <p className="mt-1 font-mono text-[10px] text-blue-900">A fun place to play games and connect</p>
      </footer>
    </div>
  );
};
