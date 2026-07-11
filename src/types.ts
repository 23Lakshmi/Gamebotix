export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  profilePicture: string;
  role: "user" | "admin";
  score: number;
  wins: number;
  losses: number;
  status: "online" | "offline";
  currentlyPlaying?: string;
  lastSeen?: string;
  lastLogin?: string;
  createdAt?: string;
  isBanned?: boolean;
}

export interface ChatRoom {
  id: string;
  type: "direct" | "group";
  userIds: string[];
  lastMessage: string;
  updatedAt: string;
  unreadCount?: number;
  recipient?: {
    id: string;
    fullName: string;
    username: string;
    profilePicture: string;
    status: "online" | "offline";
  };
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
  winnerId: string;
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
  state: {
    board?: string[];
    movesCount?: number;
    hostChoice?: string | null;
    guestChoice?: string | null;
    guest_ready?: boolean;
  };
  turn: string;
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
  likes: string[];
  comments: SocialComment[];
  createdAt: string;
}

export interface ReelComment {
  id: string;
  reelId: string;
  userId: string;
  username: string;
  userAvatar: string;
  text: string;
  createdAt: string;
}

export interface GameReel {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnailUrl?: string;
  title: string;
  likes: string[];
  saves: string[];
  reports: string[];
  sharesCount: number;
  comments: ReelComment[];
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
  content: string;
  backgroundColor?: string;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  sender: User;
  receiver: User;
  status: "pending" | "ignored";
  createdAt: string;
}

export interface FriendEntry {
  friendshipId: string;
  friend: User;
  createdAt: string;
}

export interface BlockedEntry {
  id: string;
  blocker: User;
  blocked: User;
  createdAt: string;
}
