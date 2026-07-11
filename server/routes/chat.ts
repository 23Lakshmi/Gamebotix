import express, { Request, Response, Router } from "express";
import { GameBotixDB, Message, ChatRoom, Notification } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Search users for chat
router.get("/users/search", authenticateUser, (req: Request, res: Response) => {
  const query = (req.query.q as string || "").toLowerCase();
  const db = GameBotixDB.load();

  // Return users matching query, excluding the current logged-in user
  const matchingUsers = db.users
    .filter(
      (u) =>
        u.id !== req.user?.id &&
        (u.username.toLowerCase().includes(query) || u.fullName.toLowerCase().includes(query))
    )
    .map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      profilePicture: u.profilePicture,
      status: u.status,
    }));

  res.json({ users: matchingUsers });
});

// Get or Create direct chat room with another user
router.post("/rooms", authenticateUser, (req: Request, res: Response) => {
  const targetUserId = req.body.targetUserId || req.body.recipientId;
  if (!targetUserId) {
    return res.status(400).json({ error: "targetUserId is required." });
  }

  const db = GameBotixDB.load();
  const targetUser = db.users.find((u) => u.id === targetUserId);
  if (!targetUser) {
    return res.status(404).json({ error: "Target user not found." });
  }

  const currentUserId = req.user?.id as string;

  // Find existing direct chat room between these two users
  let room = db.chatRooms.find(
    (r) =>
      r.type === "direct" &&
      r.userIds.includes(currentUserId) &&
      r.userIds.includes(targetUserId)
  );

  if (!room) {
    room = {
      id: `room-${Date.now()}`,
      type: "direct",
      userIds: [currentUserId, targetUserId],
      lastMessage: "No messages yet",
      updatedAt: new Date().toISOString(),
    };
    db.chatRooms.push(room);
    GameBotixDB.save();
  }

  res.json({ room });
});

// Fetch all chat rooms for the authenticated user
router.get("/rooms", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const currentUserId = req.user?.id as string;

  const rooms = db.chatRooms.filter((r) => r.userIds.includes(currentUserId));

  // Decorate room with recipient information and unread status
  const decoratedRooms = rooms.map((r) => {
    const otherUserId = r.userIds.find((uid) => uid !== currentUserId) || "";
    const otherUser = db.users.find((u) => u.id === otherUserId);

    // Count unread messages in this room sent by other user
    const unreadCount = db.messages.filter(
      (m) => m.roomId === r.id && m.senderId !== currentUserId && !m.isRead
    ).length;

    return {
      ...r,
      unreadCount,
      recipient: otherUser
        ? {
            id: otherUser.id,
            fullName: otherUser.fullName,
            username: otherUser.username,
            profilePicture: otherUser.profilePicture,
            status: otherUser.status,
          }
        : {
            id: "system",
            fullName: "System Bot",
            username: "system",
            profilePicture: "https://api.dicebear.com/7.x/bottts/svg?seed=system",
            status: "online",
          },
    };
  });

  res.json({ rooms: decoratedRooms });
});

// Fetch messages inside a chat room
router.get("/rooms/:roomId/messages", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const db = GameBotixDB.load();
  const currentUserId = req.user?.id as string;

  const room = db.chatRooms.find((r) => r.id === roomId);
  if (!room || !room.userIds.includes(currentUserId)) {
    return res.status(403).json({ error: "Access denied to this chat room." });
  }

  const messages = db.messages.filter((m) => m.roomId === roomId);

  // Mark other player's messages in this room as read
  messages.forEach((m) => {
    if (m.senderId !== currentUserId) {
      m.isRead = true;
    }
  });
  GameBotixDB.save();

  res.json({ messages });
});

// Send a message in a chat room
router.post("/rooms/:roomId/messages", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const { text } = req.body;

  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "Message text cannot be empty." });
  }

  const db = GameBotixDB.load();
  const currentUserId = req.user?.id as string;

  const room = db.chatRooms.find((r) => r.id === roomId);
  if (!room || !room.userIds.includes(currentUserId)) {
    return res.status(403).json({ error: "Access denied to this chat room." });
  }

  const newMessage: Message = {
    id: `msg-${Date.now()}`,
    roomId,
    senderId: currentUserId,
    text: text.trim(),
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  db.messages.push(newMessage);

  // Update last message in the room
  room.lastMessage = text.trim();
  room.updatedAt = new Date().toISOString();

  // Create notifications for other users in the chat room
  const otherUserId = room.userIds.find((uid) => uid !== currentUserId);
  if (otherUserId) {
    const notification: Notification = {
      id: `notif-${Date.now()}`,
      recipientId: otherUserId,
      senderId: currentUserId,
      type: "message",
      title: `New message from ${req.user?.username}`,
      content: text.trim().substring(0, 50),
      status: "unread",
      createdAt: new Date().toISOString(),
    };
    db.notifications.push(notification);
  }

  GameBotixDB.save();

  res.status(201).json({ message: newMessage });
});

// Mark all messages in a chat room as read
router.post("/rooms/:roomId/read", authenticateUser, (req: Request, res: Response) => {
  const { roomId } = req.params;
  const db = GameBotixDB.load();
  const currentUserId = req.user?.id as string;

  const room = db.chatRooms.find((r) => r.id === roomId);
  if (!room || !room.userIds.includes(currentUserId)) {
    return res.status(403).json({ error: "Access denied to this chat room." });
  }

  // Mark other player's messages in this room as read
  db.messages.forEach((m) => {
    if (m.roomId === roomId && m.senderId !== currentUserId) {
      m.isRead = true;
    }
  });

  GameBotixDB.save();

  res.json({ success: true, message: "Messages marked as read." });
});

export default router;
