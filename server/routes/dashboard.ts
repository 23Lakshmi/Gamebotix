import express, { Request, Response, Router } from "express";
import { GameBotixDB, Notification } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Get complete stats and notifications for Dashboard
router.get("/summary", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  // Retrieve user matching statistics
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  // Retrieve unread notifications
  const notifications = db.notifications.filter((n) => n.recipientId === userId);

  // Retrieve recent 5 matches
  const recentMatches = db.matches
    .filter((m) => m.playerIds.includes(userId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Retrieve recent AI logs
  const aiLogs = db.aiHistory
    .filter((log) => log.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  // Derive Achievements unlocked from notifications or custom counts
  const achievements = db.notifications
    .filter((n) => n.recipientId === userId && n.type === "achievement")
    .map((n) => ({
      title: n.title,
      description: n.content,
      createdAt: n.createdAt,
    }));

  res.json({
    user,
    notifications,
    recentMatches,
    aiLogs,
    achievements,
  });
});

// Mark all notifications as read
router.post("/notifications/read", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  db.notifications
    .filter((n) => n.recipientId === userId)
    .forEach((n) => {
      n.status = "read";
    });

  GameBotixDB.save();
  res.json({ message: "Notifications marked as read." });
});

export default router;
