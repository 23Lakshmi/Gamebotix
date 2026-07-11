import express, { Request, Response, Router } from "express";
import { GameBotixDB, AIHistory } from "../db.js";
import { authenticateUser } from "./auth.js";
import { askGameBotixAI } from "../services/aiService.js";

const router = Router();

// Ask GameBotix AI
router.post("/ask", authenticateUser, async (req: Request, res: Response) => {
  const { message } = req.body;
  if (!message || message.trim() === "") {
    return res.status(400).json({ error: "Message cannot be empty." });
  }

  const userId = req.user?.id as string;
  const db = GameBotixDB.load();

  try {
    const aiResponse = await askGameBotixAI(userId, message);

    // Save logs in MySQL-emulated DB
    const newLog: AIHistory = {
      id: `ai-${Date.now()}`,
      userId,
      message: message.trim(),
      response: aiResponse,
      createdAt: new Date().toISOString(),
    };

    db.aiHistory.push(newLog);
    GameBotixDB.save();

    res.json({ response: aiResponse, log: newLog });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to process AI request. " + error.message });
  }
});

// Fetch AI chat logs for current user
router.get("/logs", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  const logs = db.aiHistory
    .filter((log) => log.userId === userId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  res.json({ logs });
});

export default router;
