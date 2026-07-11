import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import { GameReel, ReelComment } from "../types.js";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Flag,
  Trash2,
  Volume2,
  VolumeX,
  Upload,
  Plus,
  ChevronUp,
  ChevronDown,
  X,
  Send,
  Loader2,
} from "lucide-react";

const AVATAR_PLACEHOLDER = (seed: string) =>
  `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;

export const Reels: React.FC = () => {
  const { user } = useAuth();

  const [reels, setReels] = useState<GameReel[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadGameTag, setUploadGameTag] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const touchStartY = useRef<number | null>(null);

  const fetchReels = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest("/social/reels");
      setReels(data.reels || []);
    } catch (e) {}
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  // Autoplay/pause logic on index change
  useEffect(() => {
    videoRefs.current.forEach((vid, i) => {
      if (!vid) return;
      if (i === activeIndex) {
        vid.currentTime = 0;
        vid.play().catch(() => {});
      } else {
        vid.pause();
        vid.currentTime = 0;
      }
    });
  }, [activeIndex, reels]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "j") navigateNext();
      if (e.key === "ArrowUp" || e.key === "k") navigatePrev();
      if (e.key === "m") setMuted((prev) => !prev);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [activeIndex, reels.length]);

  const navigateNext = () => setActiveIndex((prev) => Math.min(prev + 1, reels.length - 1));
  const navigatePrev = () => setActiveIndex((prev) => Math.max(prev - 1, 0));

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const delta = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(delta) > 50) {
      delta > 0 ? navigateNext() : navigatePrev();
    }
    touchStartY.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY > 0) navigateNext();
    else if (e.deltaY < 0) navigatePrev();
  };

  // ── ACTIONS ──────────────────────────────────────────────────────────────
  const handleLike = async (reelId: string) => {
    if (actionLoading) return;
    setActionLoading(`like-${reelId}`);
    try {
      const data = await apiRequest(`/social/reels/${reelId}/like`, { method: "POST" });
      setReels((prev) => prev.map((r) => (r.id === reelId ? { ...r, likes: data.likes } : r)));
    } catch (e) {}
    setActionLoading(null);
  };

  const handleSave = async (reelId: string) => {
    if (actionLoading) return;
    setActionLoading(`save-${reelId}`);
    try {
      const data = await apiRequest(`/social/reels/${reelId}/save`, { method: "POST" });
      setReels((prev) => prev.map((r) => (r.id === reelId ? { ...r, saves: data.saves } : r)));
    } catch (e) {}
    setActionLoading(null);
  };

  const handleShare = async (reelId: string) => {
    if (actionLoading) return;
    setActionLoading(`share-${reelId}`);
    try {
      const data = await apiRequest(`/social/reels/${reelId}/share`, { method: "POST" });
      setReels((prev) => prev.map((r) => (r.id === reelId ? { ...r, sharesCount: data.sharesCount } : r)));
      if (navigator.share) {
        await navigator.share({ title: reels.find((r) => r.id === reelId)?.title || "GameBotix Reel", url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch (e) {}
    setActionLoading(null);
  };

  const handleReport = async (reelId: string) => {
    if (!confirm("Report this reel as inappropriate?")) return;
    setActionLoading(`report-${reelId}`);
    try {
      await apiRequest(`/social/reels/${reelId}/report`, { method: "POST" });
      alert("Reel reported. Thank you for keeping the community safe.");
    } catch (e) {}
    setActionLoading(null);
  };

  const handleDelete = async (reelId: string) => {
    if (!confirm("Delete this reel? This cannot be undone.")) return;
    setActionLoading(`delete-${reelId}`);
    try {
      await apiRequest(`/social/reels/${reelId}/delete`, { method: "DELETE" });
      setReels((prev) => prev.filter((r) => r.id !== reelId));
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } catch (e: any) {
      alert(e?.message || "Could not delete reel.");
    }
    setActionLoading(null);
  };

  const handleComment = async (reelId: string) => {
    if (!commentText.trim()) return;
    setCommentLoading(true);
    try {
      const data = await apiRequest(`/social/reels/${reelId}/comment`, {
        method: "POST",
        body: { text: commentText.trim() },
      });
      setReels((prev) => prev.map((r) => (r.id === reelId ? { ...r, comments: data.comments } : r)));
      setCommentText("");
    } catch (e) {}
    setCommentLoading(false);
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadTitle.trim()) {
      alert("Please provide a title and select a video file.");
      return;
    }
    setUploadProgress(true);
    try {
      // Step 1: Upload the raw file for compression
      const formData = new FormData();
      formData.append("file", uploadFile);
      const uploadData = await fetch("/api/social/reels/upload", {
        method: "POST",
        headers: { Authorization: user?.id || "" },
        body: formData,
      }).then((r) => r.json());

      if (!uploadData.videoUrl) throw new Error("Upload failed: no video URL returned.");

      // Step 2: Create the reel record
      await apiRequest("/social/reels", {
        method: "POST",
        body: {
          title: uploadTitle.trim(),
          videoUrl: uploadData.videoUrl,
          thumbnailUrl: uploadData.thumbnailUrl || "",
          gameTag: uploadGameTag.trim(),
        },
      });

      setShowUpload(false);
      setUploadTitle("");
      setUploadGameTag("");
      setUploadFile(null);
      await fetchReels();
      setActiveIndex(0);
    } catch (e: any) {
      alert(e?.message || "Upload failed. Please try again.");
    }
    setUploadProgress(false);
  };

  if (loading) {
    return (
      <div className="h-[calc(100vh-100px)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      </div>
    );
  }

  const activeReel = reels[activeIndex];

  return (
    <div className="relative max-w-sm mx-auto">
      {/* Upload Fab */}
      <button
        onClick={() => setShowUpload(true)}
        className="fixed top-20 right-4 md:right-8 z-30 w-10 h-10 rounded-full bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25 transition"
        title="Upload Reel"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-lg text-slate-100">Upload Reel</h3>
              <button onClick={() => setShowUpload(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Reel title..."
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50"
            />
            <input
              type="text"
              placeholder="Game tag (optional)..."
              value={uploadGameTag}
              onChange={(e) => setUploadGameTag(e.target.value)}
              className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50"
            />
            <label className="flex flex-col items-center justify-center h-28 border-2 border-dashed border-slate-700 hover:border-cyan-500/40 rounded-xl cursor-pointer bg-slate-800/30 hover:bg-slate-800/60 transition">
              <Upload className="w-6 h-6 text-slate-500 mb-2" />
              <span className="text-xs text-slate-500">
                {uploadFile ? uploadFile.name : "Click or drag to upload video"}
              </span>
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              />
            </label>
            <div className="flex gap-3">
              <button
                onClick={handleUpload}
                disabled={uploadProgress}
                className="flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition"
              >
                {uploadProgress ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Post Reel</>}
              </button>
              <button onClick={() => setShowUpload(false)} className="px-4 py-3 bg-slate-800 text-slate-400 font-bold text-sm rounded-xl transition hover:bg-slate-700">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No Reels */}
      {reels.length === 0 && (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-150px)] space-y-4">
          <p className="text-slate-500 font-mono text-sm">No reels yet. Be the first to upload!</p>
          <button
            onClick={() => setShowUpload(true)}
            className="px-5 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Upload Reel
          </button>
        </div>
      )}

      {/* Reels Viewer */}
      {reels.length > 0 && activeReel && (
        <div
          className="relative h-[calc(100vh-110px)] overflow-hidden rounded-2xl"
          ref={containerRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
        >
          {/* Video */}
          <video
            key={activeReel.id}
            ref={(el) => (videoRefs.current[activeIndex] = el)}
            src={activeReel.videoUrl}
            loop
            muted={muted}
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
            poster={activeReel.thumbnailUrl || undefined}
          />

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

          {/* Top Controls */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
            <div className="text-xs font-mono text-white/70">
              {activeIndex + 1} / {reels.length}
            </div>
            <button
              onClick={() => setMuted((prev) => !prev)}
              className="p-2 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          {/* Progress bar dots */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-1 z-10">
            {reels.slice(Math.max(0, activeIndex - 3), activeIndex + 4).map((_, i) => {
              const realIdx = Math.max(0, activeIndex - 3) + i;
              return (
                <span
                  key={realIdx}
                  className={`h-1 rounded-full transition-all ${realIdx === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/40"}`}
                />
              );
            })}
          </div>

          {/* Reel Info - Bottom */}
          <div className="absolute bottom-6 left-4 right-16 z-10">
            {/* Author */}
            <div className="flex items-center gap-2 mb-2">
              <img
                src={activeReel.userAvatar || AVATAR_PLACEHOLDER(activeReel.username)}
                alt={activeReel.username}
                className="w-9 h-9 rounded-full border-2 border-white/30 object-cover"
              />
              <div>
                <p className="font-bold text-sm text-white">{activeReel.username}</p>
                {activeReel.gameTag && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-900/60 border border-cyan-500/30 text-cyan-400">
                    #{activeReel.gameTag}
                  </span>
                )}
              </div>
            </div>
            <p className="text-sm text-white/90 leading-relaxed line-clamp-2">{activeReel.title}</p>
            <p className="text-xs text-white/50 mt-1 font-mono">{activeReel.views.toLocaleString()} views</p>
          </div>

          {/* Action Buttons - Right Side */}
          <div className="absolute bottom-6 right-4 flex flex-col items-center gap-5 z-10">
            {/* Like */}
            <button
              onClick={() => handleLike(activeReel.id)}
              disabled={actionLoading === `like-${activeReel.id}`}
              className="flex flex-col items-center gap-1 group"
            >
              <div className={`w-11 h-11 rounded-full flex items-center justify-center ${activeReel.likes.includes(user?.id || "") ? "bg-red-500/80" : "bg-black/40 backdrop-blur-sm"} transition`}>
                <Heart className={`w-5 h-5 ${activeReel.likes.includes(user?.id || "") ? "text-white fill-white" : "text-white"}`} />
              </div>
              <span className="text-[10px] text-white font-bold">{activeReel.likes.length}</span>
            </button>

            {/* Comment */}
            <button
              onClick={() => setShowComments(true)}
              className="flex flex-col items-center gap-1 group"
            >
              <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] text-white font-bold">{(activeReel.comments || []).length}</span>
            </button>

            {/* Save */}
            <button
              onClick={() => handleSave(activeReel.id)}
              disabled={actionLoading === `save-${activeReel.id}`}
              className="flex flex-col items-center gap-1 group"
            >
              <div className={`w-11 h-11 rounded-full flex items-center justify-center ${activeReel.saves?.includes(user?.id || "") ? "bg-cyan-500/80" : "bg-black/40 backdrop-blur-sm"} transition`}>
                <Bookmark className={`w-5 h-5 ${activeReel.saves?.includes(user?.id || "") ? "text-white fill-white" : "text-white"}`} />
              </div>
              <span className="text-[10px] text-white font-bold">{(activeReel.saves || []).length}</span>
            </button>

            {/* Share */}
            <button
              onClick={() => handleShare(activeReel.id)}
              disabled={actionLoading === `share-${activeReel.id}`}
              className="flex flex-col items-center gap-1"
            >
              <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                <Share2 className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] text-white font-bold">{activeReel.sharesCount || 0}</span>
            </button>

            {/* Report */}
            {activeReel.userId !== user?.id && (
              <button
                onClick={() => handleReport(activeReel.id)}
                disabled={actionLoading === `report-${activeReel.id}`}
                className="flex flex-col items-center gap-1"
              >
                <div className={`w-11 h-11 rounded-full flex items-center justify-center ${activeReel.reports?.includes(user?.id || "") ? "bg-red-800/80" : "bg-black/40 backdrop-blur-sm"} transition`}>
                  <Flag className="w-4 h-4 text-white" />
                </div>
              </button>
            )}

            {/* Delete (own reels) */}
            {activeReel.userId === user?.id && (
              <button
                onClick={() => handleDelete(activeReel.id)}
                disabled={actionLoading === `delete-${activeReel.id}`}
                className="flex flex-col items-center gap-1"
              >
                <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-red-800/60 transition">
                  <Trash2 className="w-4 h-4 text-white" />
                </div>
              </button>
            )}
          </div>

          {/* Up/Down Navigation */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-10">
            <button
              onClick={navigatePrev}
              disabled={activeIndex === 0}
              className="p-2 rounded-full bg-black/30 hover:bg-black/60 text-white disabled:opacity-20 transition"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              onClick={navigateNext}
              disabled={activeIndex === reels.length - 1}
              className="p-2 rounded-full bg-black/30 hover:bg-black/60 text-white disabled:opacity-20 transition"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* ─── COMMENTS DRAWER ─────────────────────────────────────── */}
      {showComments && activeReel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowComments(false)}>
          <div
            className="w-full max-w-sm h-[60vh] bg-slate-900 border border-slate-700 rounded-t-3xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h3 className="font-bold text-sm text-slate-100">Comments ({(activeReel.comments || []).length})</h3>
              <button onClick={() => setShowComments(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Comment list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(activeReel.comments || []).length === 0 && (
                <p className="text-center text-slate-600 text-sm font-mono py-6">No comments yet. Be first!</p>
              )}
              {(activeReel.comments || []).map((c: ReelComment) => (
                <div key={c.id} className="flex gap-3">
                  <img
                    src={c.userAvatar || AVATAR_PLACEHOLDER(c.username)}
                    alt={c.username}
                    className="w-8 h-8 rounded-full object-cover border border-slate-700 flex-shrink-0"
                  />
                  <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-3 py-2 flex-1">
                    <p className="text-[11px] font-bold text-cyan-400 font-mono">@{c.username}</p>
                    <p className="text-sm text-slate-200 mt-0.5">{c.text}</p>
                    <p className="text-[10px] text-slate-600 mt-1 font-mono">
                      {new Date(c.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Comment input */}
            <div className="p-4 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleComment(activeReel.id)}
                className="flex-1 px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50"
              />
              <button
                onClick={() => handleComment(activeReel.id)}
                disabled={commentLoading || !commentText.trim()}
                className="px-3 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white rounded-xl transition"
              >
                {commentLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
