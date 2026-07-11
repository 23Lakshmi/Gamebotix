import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "../types.js";
import { apiRequest, setAuthToken, removeAuthToken, getAuthToken } from "../api.js";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  adminLogin: (username: string, password: string, adminKey: string) => Promise<void>;
  signup: (fullName: string, username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  error: string | null;
  setError: (err: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest("/auth/me");
      setUser(data.user);
    } catch (e: any) {
      console.error("Session authentication failed, clearing token", e);
      removeAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (username: string, password: string) => {
    setError(null);
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: { username, password },
      });
      setAuthToken(data.token);
      setUser(data.user);
    } catch (e: any) {
      setError(e.message || "Invalid credentials.");
      throw e;
    }
  };

  const adminLogin = async (username: string, password: string, adminKey: string) => {
    setError(null);
    try {
      const data = await apiRequest("/auth/admin-login", {
        method: "POST",
        body: { username, password, adminKey },
      });
      setAuthToken(data.token);
      setUser(data.user);
    } catch (e: any) {
      setError(e.message || "Admin authentication failed.");
      throw e;
    }
  };

  const signup = async (fullName: string, username: string, email: string, password: string) => {
    setError(null);
    try {
      const data = await apiRequest("/auth/signup", {
        method: "POST",
        body: { fullName, username, email, password },
      });
      setAuthToken(data.token);
      setUser(data.user);
    } catch (e: any) {
      setError(e.message || "Signup failed.");
      throw e;
    }
  };

  const logout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch (e) {
      console.error("Logout request failed:", e);
    } finally {
      removeAuthToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, signup, logout, refreshUser, error, setError }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
