import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { useAuth } from "./AuthContext.js";
import { GameRoom, Notification, User } from "../types.js";

interface WebSocketContextType {
  onlineFriends: Record<string, User>;
  activeInvite: { room: GameRoom; notification: Notification } | null;
  setActiveInvite: (invite: { room: GameRoom; notification: Notification } | null) => void;
  sendJson: (data: any) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [onlineFriends, setOnlineFriends] = useState<Record<string, User>>({});
  const [activeInvite, setActiveInvite] = useState<{ room: GameRoom; notification: Notification } | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.close();
      }
      setOnlineFriends({});
      setActiveInvite(null);
      return;
    }

    const token = user.id; // token is the user's ID
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    // We connect directly to Django port 8000 for development setup
    const wsUrl = `${protocol}//${host}:8000/ws/updates/?token=${token}`;

    console.log("[WebSocket] Connecting to updates stream:", wsUrl);
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("[WebSocket] Connection established.");
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("[WebSocket] Message received:", data);

        // Dispatch a global custom window event for component-specific listening
        const customEvent = new CustomEvent("ws:updates", { detail: data });
        window.dispatchEvent(customEvent);

        // Manage global WebSocket state
        if (data.type === "friend_status") {
          const friendId = data.userId;
          const status = data.status;
          const friendUser = data.user;

          setOnlineFriends((prev) => {
            const updated = { ...prev };
            if (status === "online") {
              updated[friendId] = friendUser;
            } else {
              delete updated[friendId];
            }
            return updated;
          });
        } else if (data.type === "game_invite_received") {
          setActiveInvite({
            room: data.room,
            notification: data.notification,
          });
        } else if (data.type === "game_invite_declined" || data.type === "friend_request_cancelled") {
          // Auto-clear active invitation popup if host declined or sender cancelled
          setActiveInvite((prev) => {
            if (prev && prev.room.id === data.room_id) {
              return null;
            }
            return prev;
          });
        }
      } catch (err) {
        console.error("[WebSocket] Failed to parse message:", err);
      }
    };

    socket.onerror = (err) => {
      console.error("[WebSocket] Error:", err);
    };

    socket.onclose = (e) => {
      console.log("[WebSocket] Closed connection.", e.reason);
      socketRef.current = null;
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [user]);

  const sendJson = (data: any) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(data));
    } else {
      console.warn("[WebSocket] Cannot send message, socket not open.");
    }
  };

  return (
    <WebSocketContext.Provider value={{ onlineFriends, activeInvite, setActiveInvite, sendJson }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error("useWebSocket must be used within a WebSocketProvider");
  }
  return context;
};
