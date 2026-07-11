import express, { Request, Response, Router } from "express";
import { GameBotixDB, GameRoom, MatchHistory, Notification } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Get active/waiting multiplayer lobbies
router.get("/rooms", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const waitingRooms = db.gameRooms.filter((r) => r.status === "waiting" || r.status === "playing");
  res.json({ rooms: waitingRooms });
});

// Create multiplayer game room
router.post("/rooms", authenticateUser, (req: Request, res: Response) => {
  const { gameType } = req.body; // "tictactoe" or "rps"
  if (!gameType || (gameType !== "tictactoe" && gameType !== "rps")) {
    return res.status(400).json({ error: "Invalid gameType. Must be 'tictactoe' or 'rps'." });
  }

  const db = GameBotixDB.load();
  const userId = req.user?.id as string;
  const username = req.user?.username as string;

  // Clean up any stale rooms this user created
  db.gameRooms = db.gameRooms.filter((r) => r.hostId !== userId || r.status === "finished");

  const initialGameStates = {
    tictactoe: {
      board: Array(9).fill(""),
      movesCount: 0,
    },
    rps: {
      hostChoice: null,
      guestChoice: null,
    },
  };

  const newRoom: GameRoom = {
    id: `g-room-${Date.now()}`,
    gameType,
    hostId: userId,
    hostName: username,
    guestId: null,
    guestName: null,
    status: "waiting",
    state: initialGameStates[gameType],
    turn: userId,
    winnerId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.gameRooms.push(newRoom);
  GameBotixDB.save();

  res.status(201).json({ room: newRoom });
});

// Join multiplayer room
router.post("/rooms/:roomId/join", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;
  const username = req.user?.username as string;

  const room = db.gameRooms.find((r) => r.id === roomId);
  if (!room) {
    return res.status(404).json({ error: "Game room not found." });
  }

  if (room.hostId === userId) {
    return res.status(400).json({ error: "You are the host of this room." });
  }

  if (room.status !== "waiting") {
    return res.status(400).json({ error: "This game room is already full or finished." });
  }

  room.guestId = userId;
  room.guestName = username;
  room.status = "playing";
  room.updatedAt = new Date().toISOString();

  // Notify host
  db.notifications.push({
    id: `notif-${Date.now()}`,
    recipientId: room.hostId,
    senderId: userId,
    type: "game_invite",
    title: "Player Joined! 🕹️",
    content: `${username} joined your ${room.gameType === "tictactoe" ? "Tic Tac Toe" : "Rock Paper Scissors"} lobby!`,
    status: "unread",
    createdAt: new Date().toISOString(),
  });

  GameBotixDB.save();

  res.json({ room });
});

// Polling single room status
router.get("/rooms/:roomId", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const db = GameBotixDB.load();
  const room = db.gameRooms.find((r) => r.id === roomId);

  if (!room) {
    return res.status(404).json({ error: "Game room not found." });
  }

  res.json({ room });
});

// Make a turn/move
router.post("/rooms/:roomId/move", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const { move } = req.body; // Index for TTT (0-8), or rock/paper/scissors for RPS
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  const room = db.gameRooms.find((r) => r.id === roomId);
  if (!room) {
    return res.status(404).json({ error: "Game room not found." });
  }

  if (room.status !== "playing") {
    return res.status(400).json({ error: "Game is not active." });
  }

  const isHost = userId === room.hostId;
  const isGuest = userId === room.guestId;

  if (!isHost && !isGuest) {
    return res.status(403).json({ error: "You are not a participant in this room." });
  }

  // Handle Tic Tac Toe Move
  if (room.gameType === "tictactoe") {
    if (room.turn !== userId) {
      return res.status(400).json({ error: "It is not your turn yet." });
    }

    const index = parseInt(move);
    if (isNaN(index) || index < 0 || index > 8) {
      return res.status(400).json({ error: "Invalid board index." });
    }

    if (room.state.board[index] !== "") {
      return res.status(400).json({ error: "Cell already taken." });
    }

    // Set symbol
    room.state.board[index] = isHost ? "X" : "O";
    room.state.movesCount += 1;

    // Check winner
    const winningCombos = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
      [0, 4, 8], [2, 4, 6]             // diagonals
    ];

    let hasWon = false;
    for (const combo of winningCombos) {
      const [a, b, c] = combo;
      if (
        room.state.board[a] &&
        room.state.board[a] === room.state.board[b] &&
        room.state.board[a] === room.state.board[c]
      ) {
        hasWon = true;
        break;
      }
    }

    if (hasWon) {
      room.status = "finished";
      room.winnerId = userId;
      recordMatch(db, "tictactoe", [room.hostId, room.guestId!], [room.hostName, room.guestName!], userId);
    } else if (room.state.movesCount >= 9) {
      room.status = "finished";
      room.winnerId = "draw";
      recordMatch(db, "tictactoe", [room.hostId, room.guestId!], [room.hostName, room.guestName!], "draw");
    } else {
      // Toggle turn
      room.turn = isHost ? room.guestId! : room.hostId;
    }
  }

  // Handle Rock Paper Scissors Move
  if (room.gameType === "rps") {
    const choice = move as string; // "rock", "paper", "scissors"
    if (!["rock", "paper", "scissors"].includes(choice)) {
      return res.status(400).json({ error: "Invalid selection. Choose Rock, Paper, or Scissors." });
    }

    if (isHost) {
      room.state.hostChoice = choice;
    } else {
      room.state.guestChoice = choice;
    }

    // Check if both made choices
    if (room.state.hostChoice && room.state.guestChoice) {
      const hC = room.state.hostChoice;
      const gC = room.state.guestChoice;

      let winner: string | null = null; // null for draw, or id

      if (hC === gC) {
        winner = "draw";
      } else if (
        (hC === "rock" && gC === "scissors") ||
        (hC === "scissors" && gC === "paper") ||
        (hC === "paper" && gC === "rock")
      ) {
        winner = room.hostId;
      } else {
        winner = room.guestId!;
      }

      room.status = "finished";
      room.winnerId = winner;
      recordMatch(db, "rps", [room.hostId, room.guestId!], [room.hostName, room.guestName!], winner);
    }
  }

  room.updatedAt = new Date().toISOString();
  GameBotixDB.save();

  res.json({ room });
});

// Leave multiplayer room
router.post("/rooms/:roomId/leave", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const db = GameBotixDB.load();
  const userId = req.user?.id as string;

  const room = db.gameRooms.find((r) => r.id === roomId);
  if (!room) {
    return res.status(404).json({ error: "Game room not found." });
  }

  if (room.hostId === userId) {
    room.status = "finished";
    room.winnerId = room.guestId || "draw"; // forfeit
  } else if (room.guestId === userId) {
    room.status = "finished";
    room.winnerId = room.hostId; // forfeit
  }

  room.updatedAt = new Date().toISOString();
  GameBotixDB.save();

  res.json({ message: "Left game room.", room });
});

// Helper to record match results
function recordMatch(db: any, gameType: string, playerIds: string[], playerNames: string[], winnerId: string) {
  // Add match
  const newMatch: MatchHistory = {
    id: `match-${Date.now()}`,
    gameType: gameType as any,
    playerIds,
    playerNames,
    winnerId,
    scores: {},
    createdAt: new Date().toISOString(),
  };

  db.matches.push(newMatch);

  // Update overall scores in database
  playerIds.forEach((pId) => {
    const user = db.users.find((u: any) => u.id === pId);
    if (!user) return;
    if (winnerId === "draw") {
      user.score += 25;
    } else if (winnerId === pId) {
      user.wins += 1;
      user.score += 100;
    } else {
      user.losses += 1;
      user.score = Math.max(0, user.score - 25);
    }
  });
}

export default router;
