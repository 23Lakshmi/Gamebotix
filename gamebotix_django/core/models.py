import uuid

from django.db import models


def gen_id(prefix: str) -> str:
    """Generate a short unique id similar to the original `${prefix}-${Date.now()}` scheme."""
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


def gen_user_id():
    return gen_id("user")


def gen_room_id():
    return gen_id("room")


def gen_msg_id():
    return gen_id("msg")


def gen_notif_id():
    return gen_id("notif")


def gen_match_id():
    return gen_id("match")


def gen_gameroom_id():
    return gen_id("g-room")


def gen_ai_id():
    return gen_id("ai")


def gen_post_id():
    return gen_id("post")


def gen_comment_id():
    return gen_id("comment")


def gen_story_id():
    return gen_id("story")


def gen_reel_id():
    return gen_id("reel")


def gen_friendship_id():
    return gen_id("friend")


def gen_friend_req_id():
    return gen_id("frnd_req")


def gen_block_id():
    return gen_id("block")


class User(models.Model):
    ROLE_CHOICES = [("user", "user"), ("admin", "admin")]
    STATUS_CHOICES = [("online", "online"), ("offline", "offline")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_user_id, editable=False)
    full_name = models.CharField(max_length=150)
    username = models.CharField(max_length=100, unique=True)
    email = models.EmailField(unique=True)
    password_hash = models.CharField(max_length=255)  # hashed with Django's make_password
    profile_picture = models.URLField(max_length=500, blank=True, default="")
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="user")
    score = models.IntegerField(default=100)
    wins = models.IntegerField(default=0)
    losses = models.IntegerField(default=0)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="offline")
    currently_playing = models.CharField(max_length=100, blank=True, default="")
    last_login_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_banned = models.BooleanField(default=False)

    @property
    def is_authenticated(self):
        # Always True for a real User instance; lets permission checks work
        # without wiring up Django's full auth user model.
        return True

    def public_dict(self):
        return {
            "id": self.id,
            "fullName": self.full_name,
            "username": self.username,
            "email": self.email,
            "profilePicture": self.profile_picture,
            "role": self.role,
            "score": self.score,
            "wins": self.wins,
            "losses": self.losses,
            "status": self.status,
            "currentlyPlaying": self.currently_playing,
            "lastSeen": self.last_login_at.isoformat() if self.last_login_at else None,
        }

    def __str__(self):
        return self.username


class ChatRoom(models.Model):
    TYPE_CHOICES = [("direct", "direct"), ("group", "group")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_room_id, editable=False)
    type = models.CharField(max_length=10, choices=TYPE_CHOICES, default="direct")
    users = models.ManyToManyField(User, related_name="chat_rooms")
    last_message = models.CharField(max_length=500, blank=True, default="No messages yet")
    updated_at = models.DateTimeField(auto_now=True)


class Message(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_msg_id, editable=False)
    room = models.ForeignKey(ChatRoom, related_name="messages", on_delete=models.CASCADE)
    sender = models.ForeignKey(User, related_name="sent_messages", on_delete=models.CASCADE)
    text = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    TYPE_CHOICES = [
        ("friend_request", "friend_request"),
        ("message", "message"),
        ("game_invite", "game_invite"),
        ("achievement", "achievement"),
        ("comment_like", "comment_like"),
    ]
    STATUS_CHOICES = [("unread", "unread"), ("read", "read")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_notif_id, editable=False)
    recipient = models.ForeignKey(User, related_name="notifications", on_delete=models.CASCADE)
    sender_id = models.CharField(max_length=64, blank=True, default="system")
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    title = models.CharField(max_length=200)
    content = models.CharField(max_length=500)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="unread")
    created_at = models.DateTimeField(auto_now_add=True)


class MatchHistory(models.Model):
    GAME_CHOICES = [
        ("tictactoe", "tictactoe"), ("rps", "rps"), ("memory", "memory"),
        ("snake", "snake"), ("quiz", "quiz"), ("guess", "guess"),
    ]

    id = models.CharField(primary_key=True, max_length=64, default=gen_match_id, editable=False)
    game_type = models.CharField(max_length=20, choices=GAME_CHOICES)
    player_ids = models.JSONField(default=list)
    player_names = models.JSONField(default=list)
    winner_id = models.CharField(max_length=64)  # "draw", user id, or "AI"
    scores = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class GameRoom(models.Model):
    GAME_CHOICES = [("tictactoe", "tictactoe"), ("rps", "rps")]
    STATUS_CHOICES = [("waiting", "waiting"), ("playing", "playing"), ("finished", "finished")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_gameroom_id, editable=False)
    game_type = models.CharField(max_length=20, choices=GAME_CHOICES)
    host = models.ForeignKey(User, related_name="hosted_rooms", on_delete=models.CASCADE)
    guest = models.ForeignKey(User, related_name="joined_rooms", on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="waiting")
    state = models.JSONField(default=dict)
    turn_user_id = models.CharField(max_length=64, blank=True, default="")
    winner_id = models.CharField(max_length=64, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class AIHistory(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_ai_id, editable=False)
    user = models.ForeignKey(User, related_name="ai_logs", on_delete=models.CASCADE)
    message = models.TextField()
    response = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class SocialPost(models.Model):
    MEDIA_CHOICES = [("image", "image"), ("video", "video")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_post_id, editable=False)
    user = models.ForeignKey(User, related_name="posts", on_delete=models.CASCADE)
    caption = models.TextField()
    game_tag = models.CharField(max_length=50, blank=True, default="")
    image_url = models.URLField(max_length=1000, blank=True, default="")
    video_url = models.URLField(max_length=1000, blank=True, default="")
    media_type = models.CharField(max_length=10, choices=MEDIA_CHOICES, default="image")
    likes = models.JSONField(default=list)  # list of user ids
    created_at = models.DateTimeField(auto_now_add=True)


class SocialComment(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_comment_id, editable=False)
    post = models.ForeignKey(SocialPost, related_name="comments", on_delete=models.CASCADE)
    user = models.ForeignKey(User, related_name="comments", on_delete=models.CASCADE)
    text = models.TextField()
    likes = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)


class SocialStory(models.Model):
    TYPE_CHOICES = [("text", "text"), ("image", "image")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_story_id, editable=False)
    user = models.ForeignKey(User, related_name="stories", on_delete=models.CASCADE)
    type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    content = models.TextField()
    background_color = models.CharField(max_length=100, blank=True, default="bg-slate-900 border-brand-cyan/25")
    created_at = models.DateTimeField(auto_now_add=True)


class GameReel(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_reel_id, editable=False)
    user = models.ForeignKey(User, related_name="reels", on_delete=models.CASCADE)
    video_url = models.URLField(max_length=1000)
    thumbnail_url = models.URLField(max_length=1000, blank=True, default="")
    title = models.CharField(max_length=300)
    likes = models.JSONField(default=list)
    saves = models.JSONField(default=list)
    reports = models.JSONField(default=list)
    shares_count = models.IntegerField(default=0)
    views = models.IntegerField(default=1)
    game_tag = models.CharField(max_length=50, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class Friendship(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_friendship_id, editable=False)
    user_a = models.ForeignKey(User, related_name="friendships_created", on_delete=models.CASCADE)
    user_b = models.ForeignKey(User, related_name="friendships_received", on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user_a', 'user_b')


class FriendRequest(models.Model):
    STATUS_CHOICES = [("pending", "pending"), ("ignored", "ignored")]

    id = models.CharField(primary_key=True, max_length=64, default=gen_friend_req_id, editable=False)
    sender = models.ForeignKey(User, related_name="sent_friend_requests", on_delete=models.CASCADE)
    receiver = models.ForeignKey(User, related_name="received_friend_requests", on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('sender', 'receiver')


class BlockedUser(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_block_id, editable=False)
    blocker = models.ForeignKey(User, related_name="blocking_users", on_delete=models.CASCADE)
    blocked = models.ForeignKey(User, related_name="blocked_users", on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('blocker', 'blocked')


class ReelComment(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=gen_comment_id, editable=False)
    reel = models.ForeignKey(GameReel, related_name="comments", on_delete=models.CASCADE)
    user = models.ForeignKey(User, related_name="reel_comments", on_delete=models.CASCADE)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

