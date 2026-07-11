import fs from "fs";
import path from "path";

// Define the absolute structure of our database
export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  profilePicture: string;
  role: "user" | "admin";
  score: number;
  wins: number;
  losses: number;
  status: "online" | "offline";
  lastLogin: string;
  createdAt: string;
  isBanned?: boolean;
}

export interface ChatRoom {
  id: string;
  type: "direct" | "group";
  userIds: string[];
  lastMessage: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  roomId: string;
  senderId: string;
  text: string;
  isRead: boolean;
  createdAt: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  type: "friend_request" | "message" | "game_invite" | "achievement" | "comment_like";
  title: string;
  content: string;
  status: "unread" | "read";
  createdAt: string;
}

export interface MatchHistory {
  id: string;
  gameType: "tictactoe" | "rps" | "memory" | "snake" | "quiz" | "guess";
  playerIds: string[];
  playerNames: string[];
  winnerId: string; // "draw" or user ID or "AI"
  scores: Record<string, number>;
  createdAt: string;
}

export interface GameRoom {
  id: string;
  gameType: "tictactoe" | "rps";
  hostId: string;
  hostName: string;
  guestId: string | null;
  guestName: string | null;
  status: "waiting" | "playing" | "finished";
  state: any; // game specific grid or choice
  turn: string; // active player ID
  winnerId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AIHistory {
  id: string;
  userId: string;
  message: string;
  response: string;
  createdAt: string;
}

export interface SocialComment {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  text: string;
  createdAt: string;
  likes?: string[];
}

export interface SocialPost {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  caption: string;
  gameTag?: string;
  imageUrl?: string;
  videoUrl?: string;
  mediaType?: "image" | "video";
  likes: string[]; // array of userIds
  comments: SocialComment[];
  createdAt: string;
}

export interface GameReel {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  title: string;
  likes: string[];
  views: number;
  createdAt: string;
  gameTag?: string;
}

export interface SocialStory {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  type: "text" | "image";
  content: string; // text string or image URL
  backgroundColor?: string; // tailwind bg color style for text stories
  createdAt: string;
}

export interface DatabaseSchema {
  users: User[];
  chatRooms: ChatRoom[];
  messages: Message[];
  notifications: Notification[];
  matches: MatchHistory[];
  gameRooms: GameRoom[];
  aiHistory: AIHistory[];
  posts: SocialPost[];
  stories: SocialStory[];
  reels: GameReel[];
}

const DB_FILE = path.join(process.cwd(), "gamebotix_db.json");

// Helper to get initial seed data
function getInitialData(): DatabaseSchema {
  return {
    users: [
      {
        id: "admin-1",
        fullName: "GameBotix Administrator",
        username: "admin",
        email: "admin@gamebotix.com",
        passwordHash: "admin123", // Simple hash for illustration
        profilePicture: "https://api.dicebear.com/7.x/bottts/svg?seed=admin",
        role: "admin",
        score: 1000,
        wins: 10,
        losses: 0,
        status: "offline",
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        isBanned: false,
      },
      {
        id: "user-cpu",
        fullName: "GameBotix CPU",
        username: "botix_cpu",
        email: "cpu@gamebotix.com",
        passwordHash: "cpu123",
        profilePicture: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
        role: "user",
        score: 500,
        wins: 15,
        losses: 15,
        status: "online",
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        isBanned: false,
      },
      {
        id: "player-1",
        fullName: "Pro Gaming Star",
        username: "pro_gamer",
        email: "pro@gamebotix.com",
        passwordHash: "player123",
        profilePicture: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
        role: "user",
        score: 1500,
        wins: 32,
        losses: 12,
        status: "online",
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        isBanned: false,
      }
    ],
    chatRooms: [],
    messages: [],
    notifications: [],
    matches: [
      {
        id: "m-1",
        gameType: "snake",
        playerIds: ["player-1"],
        playerNames: ["Pro Gaming Star"],
        winnerId: "player-1",
        scores: { "player-1": 250 },
        createdAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
      },
      {
        id: "m-2",
        gameType: "quiz",
        playerIds: ["player-1"],
        playerNames: ["Pro Gaming Star"],
        winnerId: "player-1",
        scores: { "player-1": 90 },
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(), // 12 hours ago
      }
    ],
    gameRooms: [],
    aiHistory: [],
    posts: [
      {
        id: "post-1",
        userId: "player-1",
        username: "pro_gamer",
        userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
        caption: "Just set a personal best of 250 points on the Snake module! Precision turning is fully optimized. Bring on the challenger leaderboard nodes! 🐍🔥🎮",
        gameTag: "snake",
        imageUrl: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80",
        likes: ["user-cpu"],
        comments: [
          {
            id: "comment-1",
            userId: "user-cpu",
            username: "botix_cpu",
            userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
            text: "Impressive execution vector, pilot. Processing snake metrics...",
            createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
          }
        ],
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: "post-2",
        userId: "user-cpu",
        username: "botix_cpu",
        userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
        caption: "Tactical telemetry analysis: Tic-Tac-Toe center cell capture rates correlate with a 74.2% increase in success vectors. Run center control routines immediately. 🤖📐📊",
        gameTag: "tictactoe",
        imageUrl: "https://images.unsplash.com/photo-1611195974226-a6a9be9dd763?auto=format&fit=crop&w=800&q=80",
        likes: ["player-1"],
        comments: [
          {
            id: "comment-2",
            userId: "player-1",
            username: "pro_gamer",
            userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
            text: "Confirmed! Center-control wins games.",
            createdAt: new Date(Date.now() - 3600000 * 1).toISOString()
          }
        ],
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
      }
    ],
    stories: [
      {
        id: "story-1",
        userId: "player-1",
        username: "pro_gamer",
        userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
        type: "text",
        content: "Operational Status: Active. Synthesizing Tic Tac Toe lobby tactics. Prepare for the challenge! ⚡🏆",
        backgroundColor: "bg-slate-900 border-brand-cyan/40",
        createdAt: new Date().toISOString()
      },
      {
        id: "story-2",
        userId: "user-cpu",
        username: "botix_cpu",
        userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
        type: "image",
        content: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80",
        createdAt: new Date(Date.now() - 3600000 * 1.5).toISOString()
      }
    ],
    reels: [
      {
        id: "reel-1",
        userId: "player-1",
        username: "pro_gamer",
        userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        title: "Beating my own Snake Arena high score in style! 🐍✨ Check out these clean turns!",
        likes: ["user-cpu"],
        views: 245,
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        gameTag: "snake"
      },
      {
        id: "reel-2",
        userId: "user-cpu",
        username: "botix_cpu",
        userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
        videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        title: "Arcade memories... Playing absolute retro Tic Tac Toe with 100% computational efficiency! 🕹️🧠",
        likes: ["player-1"],
        views: 189,
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
        gameTag: "tictactoe"
      }
    ]
  };
}

export class GameBotixDB {
  private static data: DatabaseSchema | null = null;

  public static load(): DatabaseSchema {
    if (this.data) {
      return this.data;
    }
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
        if (this.data) {
          this.data.users = this.data.users || [];
          this.data.chatRooms = this.data.chatRooms || [];
          this.data.messages = this.data.messages || [];
          this.data.notifications = this.data.notifications || [];
          this.data.matches = this.data.matches || [];
          this.data.gameRooms = this.data.gameRooms || [];
          this.data.aiHistory = this.data.aiHistory || [];
          this.data.posts = this.data.posts || [];
          this.data.stories = this.data.stories || [];
          this.data.reels = this.data.reels && this.data.reels.length > 0 ? this.data.reels : [
            {
              id: "reel-1",
              userId: "player-1",
              username: "pro_gamer",
              userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
              videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
              title: "Beating my own Snake Arena high score in style! 🐍✨ Check out these clean turns!",
              likes: ["user-cpu"],
              views: 245,
              createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
              gameTag: "snake"
            },
            {
              id: "reel-2",
              userId: "user-cpu",
              username: "botix_cpu",
              userAvatar: "https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
              videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
              title: "Arcade memories... Playing absolute retro Tic Tac Toe with 100% computational efficiency! 🕹️🧠",
              likes: ["player-1"],
              views: 189,
              createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
              gameTag: "tictactoe"
            }
          ];
        }
      } else {
        this.data = getInitialData();
        this.save();
      }
    } catch (e) {
      console.error("Failed to load database, falling back to seed data", e);
      this.data = getInitialData();
    }
    return this.data!;
  }

  public static save(): void {
    if (!this.data) return;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to write to database file", e);
    }
  }

  // Generic helpers
  public static getUsers(): User[] {
    return this.load().users;
  }

  public static getChatRooms(): ChatRoom[] {
    return this.load().chatRooms;
  }

  public static getMessages(): Message[] {
    return this.load().messages;
  }

  public static getNotifications(): Notification[] {
    return this.load().notifications;
  }

  public static getMatches(): MatchHistory[] {
    return this.load().matches;
  }

  public static getGameRooms(): GameRoom[] {
    return this.load().gameRooms;
  }

  public static getAiHistory(): AIHistory[] {
    return this.load().aiHistory;
  }
}
