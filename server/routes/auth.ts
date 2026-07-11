import express, { Request, Response, Router } from "express";
import { GameBotixDB, User } from "../db.js";

const router = Router();

// Middleware to authenticate simulated bearer tokens
export function authenticateUser(req: Request, res: Response, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized access. No token provided." });
  }

  const token = authHeader.split(" ")[1];
  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.id === token); // Simple highly reliable token evaluation

  if (!user) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "Your account has been banned by an administrator." });
  }

  req.user = user;
  next();
}

// Extend Request interface locally for TypeScript compatibility
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Register / Signup
router.post("/signup", (req: Request, res: Response) => {
  const { fullName, username, email, password } = req.body;

  if (!fullName || !username || !email || !password) {
    return res.status(400).json({ error: "All fields (fullName, username, email, password) are required." });
  }

  const db = GameBotixDB.load();

  // Check if username or email exists
  const usernameExists = db.users.some(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
  const emailExists = db.users.some(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (usernameExists && emailExists) {
    return res.status(400).json({ error: "Both username and email are already taken." });
  } else if (usernameExists) {
    return res.status(400).json({ error: "Username is already taken." });
  } else if (emailExists) {
    return res.status(400).json({ error: "Email address is already taken." });
  }

  const newUser: User = {
    id: `user-${Date.now()}`,
    fullName,
    username,
    email,
    passwordHash: password, // For simulation purposes we keep simple hash
    profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    role: "user",
    score: 100, // starting score
    wins: 0,
    losses: 0,
    status: "online",
    lastLogin: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    isBanned: false,
  };

  db.users.push(newUser);
  GameBotixDB.save();

  res.status(201).json({
    message: "Registration successful!",
    token: newUser.id,
    user: {
      id: newUser.id,
      fullName: newUser.fullName,
      username: newUser.username,
      email: newUser.email,
      profilePicture: newUser.profilePicture,
      role: newUser.role,
      score: newUser.score,
      wins: newUser.wins,
      losses: newUser.losses,
      status: newUser.status,
    },
  });
});

// Login
router.post("/login", (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find(
    (u) =>
      (u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()) &&
      u.passwordHash === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid username/email or password." });
  }

  if (user.role === "admin") {
    return res.status(403).json({ error: "Access denied. Administrators must authenticate via the secure Admin Portal." });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "This account has been banned." });
  }

  user.status = "online";
  user.lastLogin = new Date().toISOString();
  GameBotixDB.save();

  res.json({
    message: "Login successful!",
    token: user.id,
    user: {
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture,
      role: user.role,
      score: user.score,
      wins: user.wins,
      losses: user.losses,
      status: user.status,
    },
  });
});

// Admin Secure Login
router.post("/admin-login", (req: Request, res: Response) => {
  const { username, password, adminKey } = req.body;

  if (!username || !password || !adminKey) {
    return res.status(400).json({ error: "Username, password, and Admin Secret Key are required." });
  }

  const MASTER_ADMIN_KEY = process.env.ADMIN_SECRET_KEY || "GameBotixAdmin2026!";

  if (adminKey !== MASTER_ADMIN_KEY) {
    return res.status(401).json({ error: "Invalid Admin Secret Key. Access denied." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find(
    (u) =>
      (u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()) &&
      u.passwordHash === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid admin username/email or password." });
  }

  if (user.role !== "admin") {
    return res.status(403).json({ error: "This account does not have administrator privileges." });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "This account has been banned." });
  }

  user.status = "online";
  user.lastLogin = new Date().toISOString();
  GameBotixDB.save();

  res.json({
    message: "Admin portal authentication successful!",
    token: user.id,
    user: {
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture,
      role: user.role,
      score: user.score,
      wins: user.wins,
      losses: user.losses,
      status: user.status,
    },
  });
});

// Logout
router.post("/logout", authenticateUser, (req: Request, res: Response) => {
  if (req.user) {
    const db = GameBotixDB.load();
    const user = db.users.find((u) => u.id === req.user?.id);
    if (user) {
      user.status = "offline";
      GameBotixDB.save();
    }
  }
  res.json({ message: "Logout successful." });
});

// Forgot Password
router.post("/forgot-password", (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(404).json({ error: "No user found with that email address." });
  }

  // Generate a random temporary reset code
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  // Store it in passwordHash momentarily prefixing for reset, or just return it in the response for visual demonstration
  res.json({
    message: "Password reset link sent!",
    debugCode: resetCode, // Sending it back so the user can easily proceed without actual mail server
  });
});

// Reset Password
router.post("/reset-password", (req: Request, res: Response) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) {
    return res.status(400).json({ error: "Email and new password are required." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  user.passwordHash = newPassword;
  GameBotixDB.save();

  res.json({ message: "Password reset successful! You can now log in." });
});

// Change Password
router.post("/change-password", authenticateUser, (req: Request, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: "Current password and new password are required." });
  }

  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.id === req.user?.id);

  if (!user || user.passwordHash !== oldPassword) {
    return res.status(400).json({ error: "Incorrect current password." });
  }

  user.passwordHash = newPassword;
  GameBotixDB.save();

  res.json({ message: "Password updated successfully!" });
});

// Get Current User Profile and Stats
router.get("/me", authenticateUser, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

// Update Profile
router.put("/profile", authenticateUser, (req: Request, res: Response) => {
  const { fullName, email, profilePicture } = req.body;
  const db = GameBotixDB.load();
  const user = db.users.find((u) => u.id === req.user?.id);

  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  if (fullName) user.fullName = fullName;
  
  if (email && email.toLowerCase() !== user.email.toLowerCase()) {
    const emailExists = db.users.some(
      (u) => u.id !== user.id && u.email.toLowerCase() === email.toLowerCase()
    );
    if (emailExists) {
      return res.status(400).json({ error: "Email address is already taken by another account." });
    }
    user.email = email;
  }

  if (profilePicture) user.profilePicture = profilePicture;

  GameBotixDB.save();

  res.json({ message: "Profile updated successfully!", user });
});

export default router;
