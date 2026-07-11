import express, { Request, Response, Router } from "express";
import { GameBotixDB, MatchHistory, User, Notification } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Track & Save Score after a game
router.post("/record", authenticateUser, (req: Request, res: Response) => {
  const { gameType, score, result } = req.body; // gameType, score, result: "win", "loss", "draw"

  if (!gameType || score === undefined || !result) {
    return res.status(400).json({ error: "gameType, score, and result are required." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.id === req.user?.id);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  // Update user stats
  if (result === "win") {
    user.wins += 1;
    user.score += score || 50; // increment score
  } else if (result === "loss") {
    user.losses += 1;
    user.score = Math.max(0, user.score - Math.round((score || 10) / 2)); // slight penalty for loss
  } else {
    // draw
    user.score += Math.round((score || 20) / 2);
  }

  // Save to match history
  const newMatch: MatchHistory = {
    id: `match-${Date.now()}`,
    gameType,
    playerIds: [user.id],
    playerNames: [user.username],
    winnerId: result === "win" ? user.id : result === "loss" ? "AI" : "draw",
    scores: { [user.username]: score },
    createdAt: new Date().toISOString(),
  };

  db.matches.push(newMatch);

  // Check and unlock Achievements
  const totalGames = user.wins + user.losses;
  const achievementsToUnlock: string[] = [];

  if (totalGames === 1) {
    achievementsToUnlock.push("First Step (Play your first game!)");
  }
  if (user.wins === 1) {
    achievementsToUnlock.push("First Victory (Win your first game!)");
  }
  if (user.wins === 5) {
    achievementsToUnlock.push("Unstoppable (Win 5 matches!)");
  }
  if (user.score >= 1000) {
    achievementsToUnlock.push("Elite Player (Reach 1000 rating points!)");
  }

  // Create notifications for newly unlocked achievements
  achievementsToUnlock.forEach((ach) => {
    // Check if we already have this notification
    const alreadyNotified = db.notifications.some(
      (n) => n.recipientId === user.id && n.type === "achievement" && n.content.includes(ach)
    );
    if (!alreadyNotified) {
      db.notifications.push({
        id: `notif-${Date.now()}-${Math.random()}`,
        recipientId: user.id,
        senderId: "system",
        type: "achievement",
        title: "Achievement Unlocked! 🏆",
        content: `You unlocked the achievement: ${ach}`,
        status: "unread",
        createdAt: new Date().toISOString(),
      });
    }
  });

  GameBotixDB.save();

  res.json({
    message: "Match recorded successfully!",
    newScore: user.score,
    wins: user.wins,
    losses: user.losses,
    achievementsUnlocked: achievementsToUnlock,
  });
});

// Fetch complete Match History for a user
router.get("/history", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  const history = db.matches.filter((m) => m.playerIds.includes(userId));
  res.json({ history });
});

// Leaderboard: Global, Weekly, Monthly
router.get("/leaderboard", (req: Request, res: Response) => {
  const timeframe = (req.query.timeframe as string || "global").toLowerCase(); // global, weekly, monthly
  const db = GameBotixDB.load();

  let ranking: Array<{
    id: string;
    username: string;
    fullName: string;
    profilePicture: string;
    wins: number;
    losses: number;
    score: number;
  }> = [];

  const now = new Date();

  if (timeframe === "global") {
    // Rank by user profile's total rating points
    ranking = db.users
      .filter((u) => !u.isBanned && u.id !== "user-cpu")
      .map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
        profilePicture: u.profilePicture,
        wins: u.wins,
        losses: u.losses,
        score: u.score,
      }))
      .sort((a, b) => b.score - a.score);
  } else {
    // Aggregate wins and points from MatchHistory based on date
    const daysLimit = timeframe === "weekly" ? 7 : 30;
    const dateLimit = new Date(now.getTime() - daysLimit * 24 * 60 * 60 * 1000);

    const periodMatches = db.matches.filter((m) => new Date(m.createdAt) >= dateLimit);

    // Map aggregate counts
    const userStatsMap: Record<string, { wins: number; score: number }> = {};

    periodMatches.forEach((m) => {
      m.playerIds.forEach((pId, idx) => {
        if (pId === "user-cpu" || pId === "AI") return;
        if (!userStatsMap[pId]) {
          userStatsMap[pId] = { wins: 0, score: 0 };
        }
        const pName = m.playerNames[idx];
        const pScore = m.scores[pName] || 0;
        userStatsMap[pId].score += pScore;
        if (m.winnerId === pId) {
          userStatsMap[pId].wins += 1;
        }
      });
    });

    // Match with user detail information
    ranking = db.users
      .filter((u) => !u.isBanned && u.id !== "user-cpu")
      .map((u) => {
        const stats = userStatsMap[u.id] || { wins: 0, score: 0 };
        return {
          id: u.id,
          username: u.username,
          fullName: u.fullName,
          profilePicture: u.profilePicture,
          wins: stats.wins,
          losses: u.losses, // overall
          score: stats.score > 0 ? stats.score : u.score, // show points scored in period, fall back to global
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  res.json({ leaderboard: ranking });
});

export default router;
