import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.js";
import { WebSocketProvider } from "./context/WebSocketContext.js";
import { Layout } from "./components/Layout.js";

// Page Components
import { Landing } from "./pages/Landing.js";
import { Login } from "./pages/Login.js";
import { Signup } from "./pages/Signup.js";
import { ForgotPassword } from "./pages/ForgotPassword.js";
import { Dashboard } from "./pages/Dashboard.js";
import { Games } from "./pages/Games.js";
import { Multiplayer } from "./pages/Multiplayer.js";
import { Chat } from "./pages/Chat.js";
import { SocialFeed } from "./pages/SocialFeed.js";
import { Leaderboard } from "./pages/Leaderboard.js";
import { AiAssistant } from "./pages/AiAssistant.js";
import { Profile } from "./pages/Profile.js";
import { Settings } from "./pages/Settings.js";
import { AdminDashboard } from "./pages/AdminDashboard.js";
import { Reels } from "./pages/Reels.js";
import { Notifications } from "./pages/Notifications.js";
import { Friends } from "./pages/Friends.js";

// Route protection for signed-in players
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <span className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
        <p className="font-mono text-xs text-slate-500">SYNCHRONIZING SECURE KEY DATA...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

// Route protection to prevent authenticated users from viewing login/signup
const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <span className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
        <p className="font-mono text-xs text-slate-500">READING PROFILE INDEX...</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<GuestRoute><Landing /></GuestRoute>} />
            <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
            <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Protected Gameplay Portal Routes */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/games" element={<ProtectedRoute><Games /></ProtectedRoute>} />
            <Route path="/multiplayer" element={<ProtectedRoute><Multiplayer /></ProtectedRoute>} />
            <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
            <Route path="/feed" element={<ProtectedRoute><SocialFeed /></ProtectedRoute>} />
            <Route path="/reels" element={<ProtectedRoute><Reels /></ProtectedRoute>} />
            <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
            <Route path="/ai-assistant" element={<ProtectedRoute><AiAssistant /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/friends" element={<ProtectedRoute><Friends /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </WebSocketProvider>
    </AuthProvider>
  );
}
