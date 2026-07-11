from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from .models import GameReel, Notification, SocialComment, SocialPost, SocialStory, Friendship, ReelComment
from .permissions import IsAuthenticatedUser
from .serializers import GameReelSerializer, SocialPostSerializer, SocialStorySerializer


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def posts(request):
    if request.method == "GET":
        friend_ids = list(Friendship.objects.filter(user_a=request.user).values_list("user_b_id", flat=True)) + \
                     list(Friendship.objects.filter(user_b=request.user).values_list("user_a_id", flat=True))
        all_posts = SocialPost.objects.filter(
            Q(user_id__in=friend_ids) | Q(user_id=request.user.id)
        ).order_by("-created_at")
        return Response({"posts": SocialPostSerializer(all_posts, many=True).data})

    caption = (request.data.get("caption") or "").strip()
    if not caption:
        return Response({"error": "Caption cannot be empty."}, status=400)

    post = SocialPost.objects.create(
        user=request.user, caption=caption,
        game_tag=request.data.get("gameTag") or "",
        image_url=request.data.get("imageUrl") or "",
        video_url=request.data.get("videoUrl") or "",
        media_type=request.data.get("mediaType") or "image",
    )
    return Response({"post": SocialPostSerializer(post).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def toggle_post_like(request, post_id):
    post = SocialPost.objects.filter(id=post_id).first()
    if not post:
        return Response({"error": "Feed post not found."}, status=404)

    user_id = request.user.id
    likes = post.likes or []
    if user_id in likes:
        likes.remove(user_id)
    else:
        likes.append(user_id)
    post.likes = likes
    post.save(update_fields=["likes"])
    return Response({"likes": post.likes})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def add_comment(request, post_id):
    text = (request.data.get("text") or "").strip()
    if not text:
        return Response({"error": "Comment text cannot be empty."}, status=400)

    post = SocialPost.objects.filter(id=post_id).first()
    if not post:
        return Response({"error": "Feed post not found."}, status=404)

    comment = SocialComment.objects.create(post=post, user=request.user, text=text)
    all_comments = SocialPostSerializer(post).data["comments"]
    from .serializers import SocialCommentSerializer
    return Response({
        "comment": SocialCommentSerializer(comment).data,
        "comments": all_comments,
    }, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def toggle_comment_like(request, post_id, comment_id):
    post = SocialPost.objects.filter(id=post_id).first()
    if not post:
        return Response({"error": "Feed post not found."}, status=404)

    comment = SocialComment.objects.filter(id=comment_id, post=post).first()
    if not comment:
        return Response({"error": "Comment not found."}, status=404)

    user_id = request.user.id
    likes = comment.likes or []
    if user_id in likes:
        likes.remove(user_id)
    else:
        likes.append(user_id)
        if comment.user_id != user_id:
            Notification.objects.create(
                recipient_id=comment.user_id, sender_id=user_id, type="comment_like",
                title="New Like on Comment",
                content=f"@{request.user.username} liked your comment: \"{comment.text[:40]}{'...' if len(comment.text) > 40 else ''}\"",
            )
    comment.likes = likes
    comment.save(update_fields=["likes"])

    from .serializers import SocialCommentSerializer
    all_comments = SocialCommentSerializer(post.comments.all(), many=True).data
    return Response({"likes": comment.likes, "comments": all_comments})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def stories(request):
    if request.method == "GET":
        one_day_ago = timezone.now() - timezone.timedelta(days=1)
        active = SocialStory.objects.filter(created_at__gte=one_day_ago).order_by("created_at")

        grouped = {}
        for story in active:
            grouped.setdefault(story.user_id, {
                "userId": story.user_id, "username": story.user.username,
                "userAvatar": story.user.profile_picture, "stories": [],
            })["stories"].append(SocialStorySerializer(story).data)

        raw = SocialStorySerializer(active, many=True).data
        return Response({"groupedStories": list(grouped.values()), "rawStories": raw})

    content = (request.data.get("content") or "").strip()
    story_type = request.data.get("type")
    if not content:
        return Response({"error": "Story content cannot be empty."}, status=400)
    if story_type not in ("text", "image"):
        return Response({"error": "Story type must be 'text' or 'image'."}, status=400)

    story = SocialStory.objects.create(
        user=request.user, type=story_type, content=content,
        background_color=request.data.get("backgroundColor") or "bg-slate-900 border-brand-cyan/25",
    )
    return Response({"story": SocialStorySerializer(story).data}, status=201)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def reels(request):
    if request.method == "GET":
        all_reels = GameReel.objects.order_by("-created_at")
        return Response({"reels": GameReelSerializer(all_reels, many=True).data})

    title = (request.data.get("title") or "").strip()
    video_url = (request.data.get("videoUrl") or "").strip()
    thumbnail_url = (request.data.get("thumbnailUrl") or "").strip()
    if not title or not video_url:
        return Response({"error": "Title and video URL are required."}, status=400)

    reel = GameReel.objects.create(
        user=request.user, title=title, video_url=video_url,
        thumbnail_url=thumbnail_url,
        views=1, game_tag=request.data.get("gameTag") or "",
    )
    return Response({"reel": GameReelSerializer(reel).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def toggle_reel_like(request, reel_id):
    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    user_id = request.user.id
    likes = reel.likes or []
    if user_id in likes:
        likes.remove(user_id)
    else:
        likes.append(user_id)
    reel.likes = likes
    reel.save(update_fields=["likes"])
    return Response({"likes": reel.likes})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def comment_reel(request, reel_id):
    text = (request.data.get("text") or "").strip()
    if not text:
        return Response({"error": "Comment text cannot be empty."}, status=400)

    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    comment = ReelComment.objects.create(reel=reel, user=request.user, text=text)
    from .serializers import ReelCommentSerializer
    comments = ReelCommentSerializer(reel.comments.all().order_by("created_at"), many=True).data
    return Response({
        "comment": ReelCommentSerializer(comment).data,
        "comments": comments
    }, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def toggle_reel_save(request, reel_id):
    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    user_id = request.user.id
    saves = reel.saves or []
    if user_id in saves:
        saves.remove(user_id)
    else:
        saves.append(user_id)
    reel.saves = saves
    reel.save(update_fields=["saves"])
    return Response({"saves": reel.saves})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def report_reel(request, reel_id):
    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    user_id = request.user.id
    reports = reel.reports or []
    if user_id not in reports:
        reports.append(user_id)
        reel.reports = reports
        reel.save(update_fields=["reports"])
    return Response({"message": "Reel reported successfully.", "reports": reel.reports})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def share_reel(request, reel_id):
    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    reel.shares_count += 1
    reel.save(update_fields=["shares_count"])
    return Response({"sharesCount": reel.shares_count})


@api_view(["DELETE"])
@permission_classes([IsAuthenticatedUser])
def delete_reel(request, reel_id):
    reel = GameReel.objects.filter(id=reel_id).first()
    if not reel:
        return Response({"error": "Reel not found."}, status=404)

    if reel.user_id != request.user.id and request.user.role != "admin":
        return Response({"error": "Unauthorized to delete this reel."}, status=403)

    reel.delete()
    return Response({"message": "Reel deleted successfully."})


import os
import uuid
import shutil
import subprocess
from django.conf import settings
from rest_framework.parsers import MultiPartParser
from rest_framework.decorators import parser_classes

def process_video_reel(raw_path, compressed_path, thumbnail_path):
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        shutil.copy(raw_path, compressed_path)
        with open(thumbnail_path, "wb") as f:
            f.write(b"")
        return False
    try:
        cmd_compress = [
            ffmpeg_bin, "-y", "-i", raw_path,
            "-vcodec", "libx264", "-crf", "28", "-preset", "fast",
            "-vf", "scale='min(720,iw)':-2",
            "-acodec", "aac", "-b:a", "128k",
            compressed_path
        ]
        subprocess.run(cmd_compress, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

        cmd_thumb = [
            ffmpeg_bin, "-y", "-ss", "00:00:01", "-i", raw_path,
            "-vframes", "1", "-q:v", "2", thumbnail_path
        ]
        subprocess.run(cmd_thumb, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        return True
    except Exception as e:
        print("FFmpeg failed:", e)
        shutil.copy(raw_path, compressed_path)
        with open(thumbnail_path, "wb") as f:
            f.write(b"")
        return False


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
@parser_classes([MultiPartParser])
def upload_reel(request):
    file_obj = request.FILES.get("file")
    if not file_obj:
        return Response({"error": "No file was uploaded."}, status=400)

    uploads_dir = settings.MEDIA_ROOT
    os.makedirs(uploads_dir, exist_ok=True)

    ext = os.path.splitext(file_obj.name)[1]
    raw_filename = f"raw-{uuid.uuid4().hex[:8]}{ext}"
    raw_path = os.path.join(uploads_dir, raw_filename)

    with open(raw_path, "wb+") as dest:
        for chunk in file_obj.chunks():
            dest.write(chunk)

    compressed_filename = f"reel-{uuid.uuid4().hex[:8]}.mp4"
    thumbnail_filename = f"thumb-{uuid.uuid4().hex[:8]}.jpg"

    compressed_path = os.path.join(uploads_dir, compressed_filename)
    thumbnail_path = os.path.join(uploads_dir, thumbnail_filename)

    process_video_reel(raw_path, compressed_path, thumbnail_path)

    if os.path.exists(raw_path):
        os.remove(raw_path)

    return Response({
        "videoUrl": f"/uploads/{compressed_filename}",
        "thumbnailUrl": f"/uploads/{thumbnail_filename}"
    })
