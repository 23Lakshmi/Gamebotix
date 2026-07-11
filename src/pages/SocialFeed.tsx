import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { SocialPost, SocialComment, SocialStory } from "../types.js";
import {
  Heart,
  MessageCircle,
  Send,
  Plus,
  X,
  Image as ImageIcon,
  Tag,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Loader2,
  Gamepad2,
  Calendar,
  Share2
} from "lucide-react";

// Standard gaming presets for fast post creations
const IMAGE_PRESETS = [
  { name: "Neon Battle Station", url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80" },
  { name: "Cyber Retro Arcade", url: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=600&q=80" },
  { name: "Competitive Arena", url: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=600&q=80" },
  { name: "Matrix Code Node", url: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80" },
  { name: "Cosmic Nebula", url: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=600&q=80" }
];

const GRADIENTS = [
  "from-pink-500 via-red-500 to-yellow-500",
  "from-purple-600 to-blue-500",
  "from-green-400 to-cyan-500",
  "from-yellow-400 via-pink-500 to-purple-600",
  "from-indigo-900 via-slate-900 to-blue-900"
];

interface StoryGroup {
  userId: string;
  username: string;
  userAvatar: string;
  stories: SocialStory[];
}

export const SocialFeed: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);

  // Post composer state
  const [newCaption, setNewCaption] = useState("");
  const [selectedGameTag, setSelectedGameTag] = useState("");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [selectedPresetUrl, setSelectedPresetUrl] = useState("");
  const [customVideoUrl, setCustomVideoUrl] = useState("");
  const [selectedPresetVideoUrl, setSelectedPresetVideoUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // AI Generation state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [showAiHelper, setShowAiHelper] = useState(false);

  // Story composer state
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyType, setStoryType] = useState<"text" | "image">("text");
  const [storyTextContent, setStoryTextContent] = useState("");
  const [storyImageUrl, setStoryImageUrl] = useState("");
  const [storyBgIndex, setStoryBgIndex] = useState(0);
  const [submittingStory, setSubmittingStory] = useState(false);

  // Story viewer state
  const [activeViewerGroupIndex, setActiveViewerGroupIndex] = useState<number | null>(null);
  const [activeStorySubIndex, setActiveStorySubIndex] = useState<number>(0);
  const [storyProgress, setStoryProgress] = useState(0);
  const storyTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Comments temporary values
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Media upload state
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: "post-image" | "post-video" | "story-image") => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setUploadError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await apiRequest("/upload", {
        method: "POST",
        body: formData,
      });

      if (response && response.url) {
        if (target === "post-image") {
          setCustomImageUrl(response.url);
          setSelectedPresetUrl("");
        } else if (target === "post-video") {
          setCustomVideoUrl(response.url);
          setSelectedPresetVideoUrl("");
        } else if (target === "story-image") {
          setStoryImageUrl(response.url);
        }
      } else {
        throw new Error("No URL returned from upload server.");
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      setUploadError(err.message || "File upload failed.");
    } finally {
      setUploadingMedia(false);
    }
  };

  // Load feed and stories
  const loadSocialData = async () => {
    try {
      const postsRes = await apiRequest("/social/posts");
      setPosts(postsRes.posts || []);

      const storiesRes = await apiRequest("/social/stories");
      setStoryGroups(storiesRes.groupedStories || []);
    } catch (e) {
      console.error("Failed to load social metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSocialData();
  }, []);

  // Story Auto-Advance Timer logic
  useEffect(() => {
    if (activeViewerGroupIndex === null) {
      setStoryProgress(0);
      if (storyTimerRef.current) clearInterval(storyTimerRef.current);
      return;
    }

    const group = storyGroups[activeViewerGroupIndex];
    if (!group) return;

    setStoryProgress(0);
    if (storyTimerRef.current) clearInterval(storyTimerRef.current);

    const stepTime = 50; // ms
    const totalTime = 4000; // 4 seconds per story
    const totalSteps = totalTime / stepTime;
    let currentStep = 0;

    storyTimerRef.current = setInterval(() => {
      currentStep++;
      const percent = (currentStep / totalSteps) * 100;
      setStoryProgress(percent);

      if (currentStep >= totalSteps) {
        clearInterval(storyTimerRef.current!);
        handleNextStory();
      }
    }, stepTime);

    return () => {
      if (storyTimerRef.current) clearInterval(storyTimerRef.current);
    };
  }, [activeViewerGroupIndex, activeStorySubIndex, storyGroups]);

  const handleNextStory = () => {
    if (activeViewerGroupIndex === null) return;
    const group = storyGroups[activeViewerGroupIndex];
    if (!group) return;

    if (activeStorySubIndex < group.stories.length - 1) {
      // Go to next story of same user
      setActiveStorySubIndex(prev => prev + 1);
    } else {
      // Go to next user's story
      if (activeViewerGroupIndex < storyGroups.length - 1) {
        setActiveViewerGroupIndex(prev => prev + 1);
        setActiveStorySubIndex(0);
      } else {
        // No more stories, close
        setActiveViewerGroupIndex(null);
        setActiveStorySubIndex(0);
      }
    }
  };

  const handlePrevStory = () => {
    if (activeViewerGroupIndex === null) return;
    const group = storyGroups[activeViewerGroupIndex];
    if (!group) return;

    if (activeStorySubIndex > 0) {
      // Previous story of same user
      setActiveStorySubIndex(prev => prev - 1);
    } else {
      // Go to previous user's story
      if (activeViewerGroupIndex > 0) {
        const prevGroup = storyGroups[activeViewerGroupIndex - 1];
        setActiveViewerGroupIndex(prev => prev - 1);
        setActiveStorySubIndex(prevGroup.stories.length - 1);
      } else {
        // Already at very start, restart active story
        setStoryProgress(0);
        setActiveStorySubIndex(0);
      }
    }
  };

  // Create a new post
  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaption.trim()) return;

    setSubmittingPost(true);
    const finalImage = mediaType === "image" ? (customImageUrl.trim() || selectedPresetUrl) : undefined;
    const finalVideo = mediaType === "video" ? (customVideoUrl.trim() || selectedPresetVideoUrl) : undefined;

    try {
      await apiRequest("/social/posts", {
        method: "POST",
        body: JSON.stringify({
          caption: newCaption,
          gameTag: selectedGameTag || undefined,
          imageUrl: finalImage || undefined,
          videoUrl: finalVideo || undefined,
          mediaType: mediaType,
        }),
      });

      // Reset form
      setNewCaption("");
      setSelectedGameTag("");
      setCustomImageUrl("");
      setSelectedPresetUrl("");
      setCustomVideoUrl("");
      setSelectedPresetVideoUrl("");
      setMediaType("image");
      setShowImageSelector(false);

      // Refresh feed
      await loadSocialData();
    } catch (e) {
      console.error("Error submitting experience post:", e);
    } finally {
      setSubmittingPost(false);
    }
  };

  // Ask Gemini AI to draft caption
  const generateCaptionWithAI = async () => {
    if (!selectedGameTag) {
      alert("Please select a tagged game first to help guide the AI model!");
      return;
    }
    setAiGenerating(true);
    try {
      const response = await apiRequest("/ai/ask", {
        method: "POST",
        body: JSON.stringify({
          message: `Generate a fun, enthusiastic, high-impact gaming post caption (1 to 2 sentences) about my gameplay experience on the game: "${selectedGameTag}". Add some gaming emojis. Extra context prompt: "${aiPrompt}". Keep it under 150 characters, clean, and styled like a top gaming social account. Do not wrap in quotation marks.`
        })
      });

      if (response && response.response) {
        setNewCaption(response.response.replace(/^["']|["']$/g, ""));
        setShowAiHelper(false);
        setAiPrompt("");
      }
    } catch (e) {
      console.error("Failed to generate AI caption:", e);
    } finally {
      setAiGenerating(false);
    }
  };

  // Toggle Like on post
  const handleLikeToggle = async (postId: string) => {
    try {
      // Optimistic update
      setPosts(prev =>
        prev.map(p => {
          if (p.id === postId) {
            const hasLiked = p.likes.includes(user?.id || "");
            const newLikes = hasLiked
              ? p.likes.filter(id => id !== user?.id)
              : [...p.likes, user?.id || ""];
            return { ...p, likes: newLikes };
          }
          return p;
        })
      );

      await apiRequest(`/social/posts/${postId}/like`, { method: "POST" });
    } catch (e) {
      console.error("Failed to like post:", e);
      // Revert changes on error
      loadSocialData();
    }
  };

  // Like/Unlike a comment on a post
  const handleLikeComment = async (postId: string, commentId: string) => {
    try {
      // Optimistic update
      setPosts(prev =>
        prev.map(p => {
          if (p.id === postId) {
            const updatedComments = p.comments.map(c => {
              if (c.id === commentId) {
                const existingLikes = c.likes || [];
                const hasLiked = existingLikes.includes(user?.id || "");
                const newLikes = hasLiked
                  ? existingLikes.filter(id => id !== user?.id)
                  : [...existingLikes, user?.id || ""];
                return { ...c, likes: newLikes };
              }
              return c;
            });
            return { ...p, comments: updatedComments };
          }
          return p;
        })
      );

      const res = await apiRequest(`/social/posts/${postId}/comments/${commentId}/like`, { method: "POST" });
      if (res && res.comments) {
        setPosts(prev =>
          prev.map(p => (p.id === postId ? { ...p, comments: res.comments } : p))
        );
      }
    } catch (e) {
      console.error("Failed to like comment:", e);
      loadSocialData();
    }
  };

  // Comment posting
  const handleAddComment = async (postId: string) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    try {
      // Save input
      setCommentInputs(prev => ({ ...prev, [postId]: "" }));

      // Optimistic update for speedy feel
      setPosts(prev =>
        prev.map(p => {
          if (p.id === postId) {
            const tempComment: SocialComment = {
              id: `temp-${Date.now()}`,
              userId: user?.id || "",
              username: user?.username || "me",
              userAvatar: user?.profilePicture || "https://api.dicebear.com/7.x/avataaars/svg?seed=me",
              text: text.trim(),
              createdAt: new Date().toISOString()
            };
            return { ...p, comments: [...p.comments, tempComment] };
          }
          return p;
        })
      );

      const res = await apiRequest(`/social/posts/${postId}/comment`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });

      // Update post with real comment list from server
      setPosts(prev =>
        prev.map(p => (p.id === postId ? { ...p, comments: res.comments } : p))
      );
    } catch (e) {
      console.error("Failed to post comment:", e);
      loadSocialData();
    }
  };

  // Submit a story
  const handleStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalContent = storyType === "text" ? storyTextContent : storyImageUrl;
    if (!finalContent.trim()) return;

    setSubmittingStory(true);
    try {
      await apiRequest("/social/stories", {
        method: "POST",
        body: JSON.stringify({
          type: storyType,
          content: finalContent,
          backgroundColor: storyType === "text" ? GRADIENTS[storyBgIndex] : undefined,
        }),
      });

      // Reset story composer
      setStoryTextContent("");
      setStoryImageUrl("");
      setShowStoryModal(false);

      // Refresh social stream
      await loadSocialData();
    } catch (e) {
      console.error("Failed to post story:", e);
    } finally {
      setSubmittingStory(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16" id="social-feed-container">
      {/* Top Banner */}
      <div className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md sticky top-0 z-10 py-4 px-6 flex justify-between items-center" id="social-header">
        <div>
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 bg-clip-text text-transparent flex items-center gap-2">
            <Share2 className="w-5 h-5 text-cyan-400 animate-pulse" />
            COMMUNITY FEED
          </h1>
          <p className="text-xs text-slate-400 font-mono">GAME UPDATES & MEMORIES</p>
        </div>
        <button
          onClick={() => setShowStoryModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-lg text-xs transition duration-200 shadow-lg shadow-cyan-500/10"
          id="btn-add-story"
        >
          <Plus className="w-3.5 h-3.5" />
          ADD STORY
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed + Stories Panel */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* STORIES CAROUSEL ROW */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 flex items-center space-x-4 overflow-x-auto scrollbar-none" id="stories-tray">
            {/* Create Story Circle */}
            <div className="flex flex-col items-center flex-shrink-0 cursor-pointer" onClick={() => setShowStoryModal(true)}>
              <div className="relative w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center border-2 border-dashed border-slate-600 hover:border-cyan-400 transition group">
                <Plus className="w-6 h-6 text-slate-400 group-hover:text-cyan-400 group-hover:scale-110 transition" />
              </div>
              <span className="text-[10px] font-mono text-slate-400 mt-1.5">Add Story</span>
            </div>

            {/* Story Groups Active */}
            {storyGroups.length === 0 ? (
              <div className="flex items-center text-slate-500 text-xs font-mono h-16 px-4">
                No active stories in last 24hrs.
              </div>
            ) : (
              storyGroups.map((group, idx) => (
                <div
                  key={group.userId}
                  className="flex flex-col items-center flex-shrink-0 cursor-pointer"
                  onClick={() => {
                    setActiveViewerGroupIndex(idx);
                    setActiveStorySubIndex(0);
                  }}
                >
                  <div className="relative p-[3px] rounded-full bg-gradient-to-tr from-cyan-500 via-pink-500 to-yellow-400 animate-gradient-xy">
                    <div className="p-[2px] rounded-full bg-slate-950">
                      <img
                        src={group.userAvatar}
                        alt={group.username}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-full object-cover bg-slate-800"
                      />
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-300 mt-1.5 truncate max-w-[70px]">
                    {group.username}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* CHRONICLE COMPOSER */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5" id="feed-composer">
            <h2 className="text-sm font-bold tracking-wider text-cyan-400 uppercase flex items-center gap-2 mb-4">
              <Gamepad2 className="w-4 h-4" /> Share Game Moment
            </h2>
            <form onSubmit={handlePostSubmit} className="space-y-4">
              <textarea
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder="Share your gameplay moments, high scores, achievements or tips..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 h-24 resize-none transition"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Game tag */}
                  <div className="relative">
                    <select
                      value={selectedGameTag}
                      onChange={(e) => setSelectedGameTag(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-500 appearance-none pr-8 cursor-pointer"
                    >
                      <option value="">Select a Game...</option>
                      <option value="tictactoe">Tic Tac Toe</option>
                      <option value="rps">Rock Paper Scissors</option>
                      <option value="memory">Memory Cards</option>
                      <option value="snake">Classic Snake</option>
                      <option value="quiz">Trivia Quiz</option>
                      <option value="guess">Number Guess</option>
                    </select>
                    <Tag className="w-3 h-3 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                  </div>

                  {/* Preset Selector Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowImageSelector(!showImageSelector)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-mono transition duration-150 ${
                      showImageSelector || selectedPresetUrl || customImageUrl || selectedPresetVideoUrl || customVideoUrl
                        ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                        : "border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-400"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {(selectedPresetUrl || customImageUrl || selectedPresetVideoUrl || customVideoUrl) ? "Media Selected" : "Add Photo / Video"}
                  </button>

                  {/* AI Generation Trigger */}
                  <button
                    type="button"
                    onClick={() => setShowAiHelper(!showAiHelper)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 text-xs font-mono transition duration-150"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    Use AI Caption Generator
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submittingPost || !newCaption.trim()}
                  className="px-5 py-2 bg-slate-100 hover:bg-white text-slate-950 font-bold rounded-lg text-xs font-mono transition flex items-center gap-1.5 disabled:opacity-40"
                >
                  {submittingPost ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                  PUBLISH POST
                </button>
              </div>

              {/* AI HELPER COMPONENT */}
              <AnimatePresence>
                {showAiHelper && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="bg-indigo-950/40 border border-indigo-800/60 rounded-lg p-3 space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-mono text-indigo-300 font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-400" />
                        AI CAPTION HELPER
                      </span>
                      <button type="button" onClick={() => setShowAiHelper(false)}>
                        <X className="w-3.5 h-3.5 text-slate-400 hover:text-white" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Pick a game first, then add details to get a custom caption suggestion.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g. 'high score of 120', 'close victory', 'epic fail'..."
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={generateCaptionWithAI}
                        disabled={aiGenerating}
                        className="px-3 py-1 bg-indigo-500 hover:bg-indigo-400 text-white font-bold rounded text-[11px] font-mono transition flex items-center gap-1 disabled:opacity-50"
                      >
                        {aiGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        GENERATE
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* IMAGE / VIDEO SELECTION PANEL */}
              <AnimatePresence>
                {showImageSelector && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden space-y-3 border-t border-slate-800 pt-3"
                  >
                    <div className="flex space-x-2 border-b border-slate-800 pb-2">
                      <button
                        type="button"
                        onClick={() => setMediaType("image")}
                        className={`px-3 py-1 text-xs font-mono rounded-lg transition ${mediaType === "image" ? "bg-cyan-500 text-slate-950 font-bold" : "text-slate-400 hover:text-white"}`}
                      >
                        Upload Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => setMediaType("video")}
                        className={`px-3 py-1 text-xs font-mono rounded-lg transition ${mediaType === "video" ? "bg-pink-500 text-slate-100 font-bold" : "text-slate-400 hover:text-white"}`}
                      >
                        Upload Video
                      </button>
                    </div>

                    {mediaType === "image" ? (
                      <div className="space-y-3">
                        <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                          Choose an image from Gallery or paste a link
                        </label>
                        <div className="grid grid-cols-5 gap-2">
                          {IMAGE_PRESETS.map((preset) => (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => {
                                setSelectedPresetUrl(preset.url);
                                setCustomImageUrl("");
                              }}
                              className={`relative aspect-video rounded overflow-hidden border transition group ${
                                selectedPresetUrl === preset.url ? "border-cyan-400 ring-1 ring-cyan-400" : "border-slate-800"
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-slate-950/80 p-0.5 text-[8px] font-mono truncate text-center text-slate-300">
                                {preset.name}
                              </div>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-col md:flex-row gap-3">
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={customImageUrl}
                              onChange={(e) => {
                                setCustomImageUrl(e.target.value);
                                setSelectedPresetUrl("");
                              }}
                              placeholder="Or paste any custom image URL (https://...)"
                              className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                            />
                            {(selectedPresetUrl || customImageUrl) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPresetUrl("");
                                  setCustomImageUrl("");
                                }}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded transition font-mono"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-slate-500 font-mono">or</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, "post-image")}
                              className="hidden"
                              id="post-image-file-upload"
                              disabled={uploadingMedia}
                            />
                            <label
                              htmlFor="post-image-file-upload"
                              className={`px-3 py-1.5 bg-slate-850 hover:bg-slate-700 text-slate-200 border border-slate-750 text-xs font-mono font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 ${uploadingMedia ? 'opacity-50 pointer-events-none' : ''}`}
                            >
                              📂 Choose From Folders
                            </label>
                          </div>
                        </div>
                        {uploadError && <p className="text-[11px] text-red-400 font-mono">{uploadError}</p>}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <label className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                          Choose a video loop from Gallery or paste a link
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { name: "Retro Synth Arena", url: "https://player.vimeo.com/external/371433846.sd.mp4?s=236da2f3c0543542a3eed44558e930069300300c&profile_id=165&oauth2_token_id=57447761" },
                            { name: "Classic Arcade", url: "https://player.vimeo.com/external/517602051.sd.mp4?s=d00ca4ec421e14949b29fc5f32b604e0e479c884&profile_id=165&oauth2_token_id=57447761" },
                            { name: "Gamer Setup Loop", url: "https://assets.mixkit.co/videos/preview/mixkit-gaming-room-with-neon-lights-and-screens-41484-large.mp4" }
                          ].map((preset) => (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() => {
                                setSelectedPresetVideoUrl(preset.url);
                                setCustomVideoUrl("");
                              }}
                              className={`relative p-2 rounded-lg border text-left text-xs transition ${
                                selectedPresetVideoUrl === preset.url ? "border-pink-500 bg-pink-500/10 text-pink-300" : "border-slate-800 bg-slate-950 hover:border-slate-700"
                              }`}
                            >
                              <div className="font-bold truncate">{preset.name}</div>
                              <div className="text-[9px] text-slate-500">Preset Video</div>
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-col md:flex-row gap-3">
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={customVideoUrl}
                              onChange={(e) => {
                                setCustomVideoUrl(e.target.value);
                                setSelectedPresetVideoUrl("");
                              }}
                              placeholder="Or paste any custom video URL (https://...) .mp4"
                              className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-pink-500"
                            />
                            {(selectedPresetVideoUrl || customVideoUrl) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPresetVideoUrl("");
                                  setCustomVideoUrl("");
                                }}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded transition font-mono"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-slate-500 font-mono">or</span>
                            <input
                              type="file"
                              accept="video/*"
                              onChange={(e) => handleFileUpload(e, "post-video")}
                              className="hidden"
                              id="post-video-file-upload"
                              disabled={uploadingMedia}
                            />
                            <label
                              htmlFor="post-video-file-upload"
                              className={`px-3 py-1.5 bg-slate-850 hover:bg-slate-700 text-slate-200 border border-slate-750 text-xs font-mono font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 ${uploadingMedia ? 'opacity-50 pointer-events-none' : ''}`}
                            >
                              📂 Choose From Folders
                            </label>
                          </div>
                        </div>
                        {uploadError && <p className="text-[11px] text-red-400 font-mono">{uploadError}</p>}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          {/* CHRONICLES STREAM FEED */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              <p className="text-xs text-slate-500 font-mono">LOADING FEED...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-10 text-center space-y-3">
              <Share2 className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-mono text-slate-400">The feed is currently empty.</p>
              <p className="text-xs text-slate-500">Be the first to share a high score or game update!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => {
                const likedByMe = post.likes.includes(user?.id || "");
                return (
                  <div key={post.id} className="bg-slate-900 border border-slate-800/80 rounded-xl overflow-hidden transition hover:border-slate-700/80 shadow-md">
                    
                    {/* Post Header */}
                    <div className="p-4 flex items-center justify-between border-b border-slate-800/40">
                      <div className="flex items-center space-x-3">
                        <img
                          src={post.userAvatar}
                          alt={post.username}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full border border-slate-700 bg-slate-800"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-slate-200">{post.username}</span>
                            {post.userId === "admin-1" && (
                              <span className="text-[9px] bg-red-500/10 text-red-400 border border-red-500/20 px-1 py-0.5 rounded font-mono font-bold">
                                STAFF
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">
                            {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {post.gameTag && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/10 border border-cyan-500/20 text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                          <Gamepad2 className="w-3 h-3" />
                          {post.gameTag}
                        </span>
                      )}
                    </div>

                    {/* Post Content */}
                    <div className="p-4 space-y-3">
                      <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {post.caption}
                      </p>
                    </div>

                    {/* Post Image or Video (optional) */}
                    {post.mediaType === "video" || post.videoUrl ? (
                      <div className="border-y border-slate-800/60 bg-black max-h-[420px] overflow-hidden flex items-center justify-center relative">
                        <video
                          src={post.videoUrl}
                          controls
                          loop
                          muted
                          playsInline
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover max-h-[420px]"
                        />
                      </div>
                    ) : post.imageUrl ? (
                      <div className="border-y border-slate-800/60 bg-black max-h-[420px] overflow-hidden flex items-center justify-center">
                        <img
                          src={post.imageUrl}
                          alt="Post Image"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover max-h-[420px]"
                        />
                      </div>
                    ) : null}

                    {/* Action buttons & Stats bar */}
                    <div className="px-4 py-3 border-b border-slate-800/40 flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {/* Like toggle */}
                        <button
                          onClick={() => handleLikeToggle(post.id)}
                          className="flex items-center gap-1.5 group focus:outline-none"
                        >
                          <Heart
                            className={`w-5 h-5 transition-transform duration-200 active:scale-125 ${
                              likedByMe ? "fill-red-500 text-red-500" : "text-slate-400 group-hover:text-red-400"
                            }`}
                          />
                          <span className={`text-xs font-mono ${likedByMe ? "text-red-400" : "text-slate-400"}`}>
                            {post.likes.length}
                          </span>
                        </button>

                        {/* Comments Count Indicator */}
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <MessageCircle className="w-5 h-5" />
                          <span className="text-xs font-mono">{post.comments.length}</span>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Comments Drawer Area */}
                    <div className="bg-slate-950/40 p-4 space-y-4">
                      {post.comments.length > 0 && (
                        <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                          {post.comments.map((comment) => (
                            <div key={comment.id} className="flex items-start space-x-2.5 text-xs">
                              <img
                                src={comment.userAvatar}
                                alt={comment.username}
                                referrerPolicy="no-referrer"
                                className="w-6.5 h-6.5 rounded-full border border-slate-800 bg-slate-900 mt-0.5"
                              />
                              <div className="flex-1 bg-slate-900/60 rounded-lg p-2 border border-slate-800/30">
                                <div className="flex items-center justify-between mb-0.5">
                                  <span className="font-bold text-slate-300">@{comment.username}</span>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-[8px] font-mono text-slate-500">
                                      {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <button
                                      onClick={() => handleLikeComment(post.id, comment.id)}
                                      className={`flex items-center space-x-1 p-0.5 rounded transition ${
                                        (comment.likes || []).includes(user?.id || "")
                                          ? "text-pink-500 hover:text-pink-400"
                                          : "text-slate-500 hover:text-slate-300"
                                      }`}
                                      title="Like comment"
                                    >
                                      <Heart className={`w-3 h-3 ${(comment.likes || []).includes(user?.id || "") ? "fill-current" : ""}`} />
                                      {comment.likes && comment.likes.length > 0 && (
                                        <span className="text-[9px] font-mono font-bold">
                                          {comment.likes.length}
                                        </span>
                                      )}
                                    </button>
                                  </div>
                                </div>
                                <p className="text-slate-300 leading-relaxed">{comment.text}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add comment form */}
                      <div className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={commentInputs[post.id] || ""}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddComment(post.id);
                          }}
                          placeholder="Write feedback, strategies, or praise..."
                          className="flex-1 bg-slate-900 border border-slate-800/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                        <button
                          onClick={() => handleAddComment(post.id)}
                          disabled={!commentInputs[post.id]?.trim()}
                          className="p-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition disabled:opacity-30"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* Right Sidebar - Info and Guidelines */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-slate-400 uppercase">
              COMMUNITY HIGHLIGHTS
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Share your game moments! Post updates, select which game you are playing, and share screenshots.
            </p>
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <div className="flex items-start gap-2 text-xs">
                <Calendar className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-300 font-mono">24-Hour Stories</h4>
                  <p className="text-[11px] text-slate-500">Stories disappear automatically 24 hours after being posted.</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-300 font-mono">Smart AI Captions</h4>
                  <p className="text-[11px] text-slate-500">Get help writing clear, fun captions tailored to how you play.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 text-center">
            <h4 className="text-xs font-bold text-cyan-400 font-mono mb-1">LIVE UPDATES</h4>
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
              Connected to Community
            </div>
          </div>
        </div>
      </div>

      {/* STORY COMPOSER MODAL */}
      <AnimatePresence>
        {showStoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-5 relative shadow-2xl"
            >
              <button
                onClick={() => setShowStoryModal(false)}
                className="absolute right-4 top-4 p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-cyan-400" /> Create a Story
                </h3>
                <p className="text-xs text-slate-400 font-mono uppercase tracking-wider mt-0.5">Disappears after 24 hours</p>
              </div>

              {/* Story Type Selector */}
              <div className="flex border border-slate-800 rounded-lg overflow-hidden bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => setStoryType("text")}
                  className={`flex-1 py-1.5 text-xs font-bold font-mono rounded-md transition ${
                    storyType === "text" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
                  }`}
                >
                  TEXT STORY
                </button>
                <button
                  type="button"
                  onClick={() => setStoryType("image")}
                  className={`flex-1 py-1.5 text-xs font-bold font-mono rounded-md transition ${
                    storyType === "image" ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
                  }`}
                >
                  IMAGE STORY
                </button>
              </div>

              <form onSubmit={handleStorySubmit} className="space-y-4">
                {storyType === "text" ? (
                  <div className="space-y-3">
                    <label className="text-[11px] font-mono text-slate-400 uppercase block">Choose Aesthetic Theme</label>
                    <div className="flex gap-2">
                      {GRADIENTS.map((gradient, idx) => (
                        <button
                          key={gradient}
                          type="button"
                          onClick={() => setStoryBgIndex(idx)}
                          className={`w-8 h-8 rounded-full bg-gradient-to-tr ${gradient} border transition ${
                            storyBgIndex === idx ? "border-white ring-1 ring-white scale-110" : "border-transparent"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="relative">
                      <textarea
                        value={storyTextContent}
                        onChange={(e) => setStoryTextContent(e.target.value)}
                        placeholder="Write something cool... 'Rocking TicTacToe right now!'"
                        maxLength={180}
                        className={`w-full aspect-[9/12] max-h-72 bg-gradient-to-tr ${GRADIENTS[storyBgIndex]} rounded-lg p-5 text-sm text-white placeholder-white/60 focus:outline-none resize-none flex items-center justify-center text-center font-bold font-mono shadow-inner border border-white/10`}
                      />
                      <span className="absolute bottom-2.5 right-2.5 text-[9px] font-mono text-white/50">
                        {storyTextContent.length}/180
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[11px] font-mono text-slate-400 uppercase block">Arcade Presets</label>
                      <div className="grid grid-cols-3 gap-2">
                        {IMAGE_PRESETS.slice(0, 3).map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => setStoryImageUrl(preset.url)}
                            className={`relative aspect-[9/12] max-h-24 rounded-lg overflow-hidden border transition ${
                              storyImageUrl === preset.url ? "border-cyan-400 ring-1 ring-cyan-400" : "border-slate-800"
                            }`}
                          >
                            <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-1 text-[8px] font-mono text-center text-white">
                              {preset.name}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-mono text-slate-400 uppercase block">Custom image link</label>
                      <input
                        type="text"
                        value={storyImageUrl}
                        onChange={(e) => setStoryImageUrl(e.target.value)}
                        placeholder="Paste image address (https://...)"
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="space-y-2 border border-slate-800/60 bg-slate-950 p-3 rounded-lg">
                      <label className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider font-bold block">
                        📂 Or Choose Image from Folders
                      </label>
                      <div className="flex items-center space-x-3">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, "story-image")}
                          className="hidden"
                          id="story-image-upload"
                          disabled={uploadingMedia}
                        />
                        <label
                          htmlFor="story-image-upload"
                          className={`px-3 py-1.5 bg-slate-850 hover:bg-slate-700 text-slate-200 border border-slate-750 text-xs font-mono font-bold rounded cursor-pointer transition ${uploadingMedia ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                          {uploadingMedia ? "Uploading..." : "Choose File"}
                        </label>
                        <span className="text-[10px] text-slate-500 font-mono truncate max-w-[150px]">
                          {storyImageUrl ? "Selected & Uploaded!" : "No file chosen"}
                        </span>
                      </div>
                    </div>

                    {storyImageUrl && (
                      <div className="relative aspect-[9/12] max-h-48 rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                        <img src={storyImageUrl} alt="Story preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowStoryModal(false)}
                    className="flex-1 py-2 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold font-mono rounded-lg transition"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={submittingStory || !(storyType === "text" ? storyTextContent.trim() : storyImageUrl.trim())}
                    className="flex-1 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold font-mono rounded-lg transition disabled:opacity-40"
                  >
                    {submittingStory ? "Posting story..." : "Post Story"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* INSTAGRAM-STYLE STORY FULLSCREEN VIEW MODAL */}
      <AnimatePresence>
        {activeViewerGroupIndex !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 md:p-10">
            {/* Close trigger background */}
            <div className="absolute inset-0" onClick={() => setActiveViewerGroupIndex(null)} />

            {/* Left Control Arrow */}
            <button
              onClick={handlePrevStory}
              className="absolute left-4 md:left-10 z-10 p-2 rounded-full bg-slate-900/80 border border-slate-800 hover:bg-slate-800 text-slate-300 transition"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Main Interactive Story Card Frame */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative aspect-[9/16] w-full max-w-[420px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between"
            >
              {/* TOP STORY HEADER & PROGRESS BARS */}
              <div className="p-4 bg-gradient-to-b from-black/80 to-transparent z-10 space-y-3.5 absolute top-0 inset-x-0">
                {/* Progress bar line indicators */}
                <div className="flex gap-1.5">
                  {storyGroups[activeViewerGroupIndex]?.stories.map((story, idx) => (
                    <div key={story.id} className="h-[3px] flex-1 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-white transition-all duration-100 ease-out"
                        style={{
                          width:
                            idx < activeStorySubIndex
                              ? "100%"
                              : idx === activeStorySubIndex
                              ? `${storyProgress}%`
                              : "0%",
                        }}
                      />
                    </div>
                  ))}
                </div>

                {/* Author context line */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <img
                      src={storyGroups[activeViewerGroupIndex]?.userAvatar}
                      alt={storyGroups[activeViewerGroupIndex]?.username}
                      className="w-9 h-9 rounded-full border border-white/25 bg-slate-800"
                    />
                    <div>
                      <span className="font-bold text-xs text-white">
                        {storyGroups[activeViewerGroupIndex]?.username}
                      </span>
                      <p className="text-[9px] text-white/60 font-mono">
                        {new Date(storyGroups[activeViewerGroupIndex]?.stories[activeStorySubIndex]?.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveViewerGroupIndex(null)}
                    className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* CORE STORY CONTENT BODY */}
              <div className="flex-1 w-full h-full flex items-center justify-center relative bg-black">
                {storyGroups[activeViewerGroupIndex]?.stories[activeStorySubIndex]?.type === "text" ? (
                  <div
                    className={`w-full h-full bg-gradient-to-tr ${
                      storyGroups[activeViewerGroupIndex]?.stories[activeStorySubIndex]?.backgroundColor || "from-slate-900 to-indigo-950"
                    } flex items-center justify-center p-8 text-center text-lg md:text-xl font-bold font-mono text-white leading-relaxed`}
                  >
                    {storyGroups[activeViewerGroupIndex]?.stories[activeStorySubIndex]?.content}
                  </div>
                ) : (
                  <img
                    src={storyGroups[activeViewerGroupIndex]?.stories[activeStorySubIndex]?.content}
                    alt="Active Story"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* BOTTOM FOOTER INPUT COMPLIANCE */}
              <div className="p-4 bg-gradient-to-t from-black/80 to-transparent z-10 flex gap-2 absolute bottom-0 inset-x-0">
                <input
                  type="text"
                  placeholder={`Send direct reply to ${storyGroups[activeViewerGroupIndex]?.username}...`}
                  className="flex-1 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-xs text-white placeholder-white/60 focus:outline-none focus:border-white/40 backdrop-blur-md"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      alert("Message sent directly to inbox!");
                      e.currentTarget.value = "";
                    }
                  }}
                />
              </div>

            </motion.div>

            {/* Right Control Arrow */}
            <button
              onClick={handleNextStory}
              className="absolute right-4 md:right-10 z-10 p-2 rounded-full bg-slate-900/80 border border-slate-800 hover:bg-slate-800 text-slate-300 transition"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
