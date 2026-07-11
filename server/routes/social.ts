import express, { Request, Response, Router } from "express";
import { GameBotixDB, SocialPost, SocialComment, SocialStory, Notification } from "../db.js";
import { authenticateUser } from "./auth.js";

const router = Router();

// Get all posts in the feed (newest first)
router.get("/posts", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  // Sort posts descending by date
  const sortedPosts = [...db.posts].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({ posts: sortedPosts });
});

// Create a new feed post
router.post("/posts", authenticateUser, (req: Request, res: Response) => {
  const { caption, gameTag, imageUrl, videoUrl, mediaType } = req.body;
  if (!caption || caption.trim() === "") {
    return res.status(400).json({ error: "Caption cannot be empty." });
  }

  const db = GameBotixDB.load();
  const currentUser = db.users.find((u) => u.id === req.user?.id);

  if (!currentUser) {
    return res.status(404).json({ error: "Authenticated user context not found." });
  }

  const newPost: SocialPost = {
    id: `post-${Date.now()}`,
    userId: currentUser.id,
    username: currentUser.username,
    userAvatar: currentUser.profilePicture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`,
    caption: caption.trim(),
    gameTag: gameTag || undefined,
    imageUrl: imageUrl || undefined,
    videoUrl: videoUrl || undefined,
    mediaType: mediaType || "image",
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
  };

  db.posts.push(newPost);
  GameBotixDB.save();

  res.status(201).json({ post: newPost });
});

// Toggle Like on a feed post
router.post("/posts/:postId/like", authenticateUser, (req: Request, res: Response) => {
  const { postId } = req.params;
  const userId = req.user?.id as string;

  const db = GameBotixDB.load();
  const post = db.posts.find((p) => p.id === postId);

  if (!post) {
    return res.status(404).json({ error: "Feed post not found." });
  }

  const likeIndex = post.likes.indexOf(userId);
  if (likeIndex > -1) {
    // Unlike
    post.likes.splice(likeIndex, 1);
  } else {
    // Like
    post.likes.push(userId);
  }

  GameBotixDB.save();
  res.json({ likes: post.likes });
});

// Add comment to a feed post
router.post("/posts/:postId/comment", authenticateUser, (req: Request, res: Response) => {
  const { postId } = req.params;
  const { text } = req.body;

  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "Comment text cannot be empty." });
  }

  const db = GameBotixDB.load();
  const currentUser = db.users.find((u) => u.id === req.user?.id);
  const post = db.posts.find((p) => p.id === postId);

  if (!currentUser) {
    return res.status(404).json({ error: "User session not found." });
  }
  if (!post) {
    return res.status(404).json({ error: "Feed post not found." });
  }

  const newComment: SocialComment = {
    id: `comment-${Date.now()}`,
    userId: currentUser.id,
    username: currentUser.username,
    userAvatar: currentUser.profilePicture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`,
    text: text.trim(),
    createdAt: new Date().toISOString(),
    likes: [],
  };

  post.comments.push(newComment);
  GameBotixDB.save();

  res.status(201).json({ comment: newComment, comments: post.comments });
});

// Toggle Like on a comment on a feed post
router.post("/posts/:postId/comments/:commentId/like", authenticateUser, (req: Request, res: Response) => {
  const { postId, commentId } = req.params;
  const userId = req.user?.id as string;

  const db = GameBotixDB.load();
  const post = db.posts.find((p) => p.id === postId);

  if (!post) {
    return res.status(404).json({ error: "Feed post not found." });
  }

  const comment = post.comments.find((c) => c.id === commentId);
  if (!comment) {
    return res.status(404).json({ error: "Comment not found." });
  }

  if (!comment.likes) {
    comment.likes = [];
  }

  const likeIndex = comment.likes.indexOf(userId);
  if (likeIndex > -1) {
    // Unlike
    comment.likes.splice(likeIndex, 1);
  } else {
    // Like
    comment.likes.push(userId);

    // Create a notification for the comment's author if it's not the user themselves
    if (comment.userId !== userId) {
      const currentUser = db.users.find((u) => u.id === userId);
      if (currentUser) {
        const newNotification: Notification = {
          id: `notif-${Date.now()}`,
          recipientId: comment.userId,
          senderId: userId,
          type: "comment_like",
          title: "New Like on Comment",
          content: `@${currentUser.username} liked your comment: "${comment.text.substring(0, 40)}${comment.text.length > 40 ? "..." : ""}"`,
          status: "unread",
          createdAt: new Date().toISOString(),
        };
        db.notifications = db.notifications || [];
        db.notifications.push(newNotification);
      }
    }
  }

  GameBotixDB.save();
  res.json({ likes: comment.likes, comments: post.comments });
});

// Retrieve all fresh active stories (within the last 24 hours)
router.get("/stories", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  const now = Date.now();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  // Filter out expired stories (older than 24 hours)
  const activeStories = db.stories.filter((story) => {
    const storyTime = new Date(story.createdAt).getTime();
    return now - storyTime <= ONE_DAY_MS;
  });

  // Group stories by user to show in Instagram-style story circles
  // Each circle is a user who has active stories
  const groupedByUserMap: Record<string, {
    userId: string;
    username: string;
    userAvatar: string;
    stories: SocialStory[];
  }> = {};

  activeStories.forEach((story) => {
    if (!groupedByUserMap[story.userId]) {
      groupedByUserMap[story.userId] = {
        userId: story.userId,
        username: story.username,
        userAvatar: story.userAvatar,
        stories: [],
      };
    }
    groupedByUserMap[story.userId].stories.push(story);
  });

  // Sort each user's stories ascending so they play chronologically
  const groupedList = Object.values(groupedByUserMap).map((group) => {
    group.stories.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return group;
  });

  res.json({ groupedStories: groupedList, rawStories: activeStories });
});

// Create/Upload a new story (lasts 24 hours)
router.post("/stories", authenticateUser, (req: Request, res: Response) => {
  const { type, content, backgroundColor } = req.body;

  if (!content || content.trim() === "") {
    return res.status(400).json({ error: "Story content cannot be empty." });
  }
  if (type !== "text" && type !== "image") {
    return res.status(400).json({ error: "Story type must be 'text' or 'image'." });
  }

  const db = GameBotixDB.load();
  const currentUser = db.users.find((u) => u.id === req.user?.id);

  if (!currentUser) {
    return res.status(404).json({ error: "User session invalid." });
  }

  const newStory: SocialStory = {
    id: `story-${Date.now()}`,
    userId: currentUser.id,
    username: currentUser.username,
    userAvatar: currentUser.profilePicture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`,
    type,
    content: content.trim(),
    backgroundColor: backgroundColor || "bg-slate-900 border-brand-cyan/25",
    createdAt: new Date().toISOString(),
  };

  db.stories.push(newStory);
  GameBotixDB.save();

  res.status(201).json({ story: newStory });
});

// GET all game reels
router.get("/reels", authenticateUser, (req: Request, res: Response) => {
  const db = GameBotixDB.load();
  db.reels = db.reels || [];
  const sortedReels = [...db.reels].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({ reels: sortedReels });
});

// CREATE a new game reel
router.post("/reels", authenticateUser, (req: Request, res: Response) => {
  const { title, videoUrl, gameTag } = req.body;
  if (!title || !videoUrl) {
    return res.status(400).json({ error: "Title and video URL are required." });
  }

  const db = GameBotixDB.load();
  const currentUser = db.users.find((u) => u.id === req.user?.id);

  if (!currentUser) {
    return res.status(404).json({ error: "Authenticated user context not found." });
  }

  const newReel = {
    id: `reel-${Date.now()}`,
    userId: currentUser.id,
    username: currentUser.username,
    userAvatar: currentUser.profilePicture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`,
    videoUrl: videoUrl.trim(),
    title: title.trim(),
    likes: [],
    views: 1,
    createdAt: new Date().toISOString(),
    gameTag: gameTag || undefined,
  };

  db.reels = db.reels || [];
  db.reels.push(newReel);
  GameBotixDB.save();

  res.status(201).json({ reel: newReel });
});

// TOGGLE Like on a reel
router.post("/reels/:reelId/like", authenticateUser, (req: Request, res: Response) => {
  const { reelId } = req.params;
  const userId = req.user?.id as string;

  const db = GameBotixDB.load();
  db.reels = db.reels || [];
  const reel = db.reels.find((r) => r.id === reelId);

  if (!reel) {
    return res.status(404).json({ error: "Reel not found." });
  }

  const likeIndex = reel.likes.indexOf(userId);
  if (likeIndex > -1) {
    reel.likes.splice(likeIndex, 1);
  } else {
    reel.likes.push(userId);
  }

  GameBotixDB.save();
  res.json({ likes: reel.likes });
});

export default router;
