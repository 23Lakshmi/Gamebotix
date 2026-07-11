import express, { Request, Response, Router } from "express";
import { GameBotixDB, User, ChatRoom, Message, AIHistory, MatchHistory } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Middleware to ensure user is an Admin
function requireAdmin(req: Request, res: Response, next: any) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden. Administrative privileges required." });
  }
  next();
}

// Get administrative analytics
router.get("/analytics", authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const db = GameBotixDB.load();

  const totalUsers = db.users.length;
  const onlineUsers = db.users.filter((u) => u.status === "online").length;
  const totalMatches = db.matches.length;
  const totalAiInteractions = db.aiHistory.length;

  // Breakdown of match game types
  const gameBreakdown: Record<string, number> = {};
  db.matches.forEach((m) => {
    gameBreakdown[m.gameType] = (gameBreakdown[m.gameType] || 0) + 1;
  });

  res.json({
    totalUsers,
    onlineUsers,
    totalMatches,
    totalAiInteractions,
    gameBreakdown,
  });
});

// Get detailed administrative metrics
router.get("/metrics", authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const db = GameBotixDB.load();

  res.json({
    stats: {
      totalUsers: db.users.length,
      aiRequests: db.aiHistory.length,
      totalMessages: db.messages.length,
      activeLobbies: db.gameRooms.length,
    },
    users: db.users,
    chatLogs: db.messages,
    aiHistory: db.aiHistory,
  });
});

// User list management
router.get("/users", authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  res.json({ users: db.users });
});

// Ban/Unban user
router.post("/users/:userId/ban", authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const { userId } = req.params;
  const { ban, isBanned } = req.body; // boolean

  if (userId === req.user?.id) {
    return res.status(400).json({ error: "You cannot ban yourself." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  user.isBanned = ban !== undefined ? !!ban : !!isBanned;
  if (user.isBanned) {
    user.status = "offline"; // Disconnect online status if banned
  }

  GameBotixDB.save();

  res.json({
    message: `User has been successfully ${user.isBanned ? "banned" : "unbanned"}.`,
    user,
  });
});

// View all AI conversational logs across the platform
router.get("/ai-logs", authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const db = GameBotixDB.load();

  const populatedLogs = db.aiHistory.map((log) => {
    const user = db.users.find((u) => u.id === log.userId);
    return {
      ...log,
      username: user ? user.username : "Unknown User",
      profilePicture: user ? user.profilePicture : "",
    };
  });

  res.json({ logs: populatedLogs });
});

// Moderate / Clean specific chat room messages (supports both /messages and /chats paths)
router.delete(["/messages/:messageId", "/chats/:messageId"], authenticateUser, requireAdmin, (req: Request, res: Response) => {
  const { messageId } = req.params;
  const db = GameBotixDB.load();

  const msgIndex = db.messages.findIndex((m) => m.id === messageId);
  if (msgIndex === -1) {
    return res.status(404).json({ error: "Message not found." });
  }

  db.messages.splice(msgIndex, 1);
  GameBotixDB.save();

  res.json({ message: "Chat message successfully removed for moderation." });
});

export default router;
