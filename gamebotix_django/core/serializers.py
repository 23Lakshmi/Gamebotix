from rest_framework import serializers

from .models import (
    AIHistory, ChatRoom, GameReel, GameRoom, MatchHistory, Message,
    Notification, SocialComment, SocialPost, SocialStory, User,
    BlockedUser, FriendRequest, Friendship, ReelComment,
)


class UserPublicSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source="full_name")
    profilePicture = serializers.CharField(source="profile_picture")

    class Meta:
        model = User
        fields = ["id", "fullName", "username", "email", "profilePicture",
                  "role", "score", "wins", "losses", "status"]


class UserAdminSerializer(serializers.ModelSerializer):
    fullName = serializers.CharField(source="full_name")
    profilePicture = serializers.CharField(source="profile_picture")
    isBanned = serializers.BooleanField(source="is_banned")
    createdAt = serializers.DateTimeField(source="created_at")
    lastLogin = serializers.DateTimeField(source="last_login_at")

    class Meta:
        model = User
        fields = ["id", "fullName", "username", "email", "profilePicture",
                  "role", "score", "wins", "losses", "status", "isBanned",
                  "createdAt", "lastLogin"]


class MessageSerializer(serializers.ModelSerializer):
    roomId = serializers.CharField(source="room_id")
    senderId = serializers.CharField(source="sender_id")
    isRead = serializers.BooleanField(source="is_read")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = Message
        fields = ["id", "roomId", "senderId", "text", "isRead", "createdAt"]


class NotificationSerializer(serializers.ModelSerializer):
    recipientId = serializers.CharField(source="recipient_id")
    senderId = serializers.CharField(source="sender_id")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = Notification
        fields = ["id", "recipientId", "senderId", "type", "title", "content", "status", "createdAt"]


class MatchHistorySerializer(serializers.ModelSerializer):
    gameType = serializers.CharField(source="game_type")
    playerIds = serializers.JSONField(source="player_ids")
    playerNames = serializers.JSONField(source="player_names")
    winnerId = serializers.CharField(source="winner_id")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = MatchHistory
        fields = ["id", "gameType", "playerIds", "playerNames", "winnerId", "scores", "createdAt"]


class GameRoomSerializer(serializers.ModelSerializer):
    gameType = serializers.CharField(source="game_type")
    hostId = serializers.CharField(source="host_id")
    hostName = serializers.SerializerMethodField()
    guestId = serializers.SerializerMethodField()
    guestName = serializers.SerializerMethodField()
    turn = serializers.CharField(source="turn_user_id")
    winnerId = serializers.CharField(source="winner_id")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = GameRoom
        fields = ["id", "gameType", "hostId", "hostName", "guestId", "guestName",
                  "status", "state", "turn", "winnerId", "createdAt", "updatedAt"]

    def get_hostName(self, obj):
        return obj.host.username if obj.host_id else None

    def get_guestId(self, obj):
        return obj.guest_id

    def get_guestName(self, obj):
        return obj.guest.username if obj.guest_id else None


class SocialCommentSerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source="user_id")
    username = serializers.SerializerMethodField()
    userAvatar = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = SocialComment
        fields = ["id", "userId", "username", "userAvatar", "text", "createdAt", "likes"]

    def get_username(self, obj):
        return obj.user.username

    def get_userAvatar(self, obj):
        return obj.user.profile_picture


class SocialPostSerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source="user_id")
    username = serializers.SerializerMethodField()
    userAvatar = serializers.SerializerMethodField()
    gameTag = serializers.CharField(source="game_tag")
    imageUrl = serializers.CharField(source="image_url")
    videoUrl = serializers.CharField(source="video_url")
    mediaType = serializers.CharField(source="media_type")
    comments = SocialCommentSerializer(many=True, read_only=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = SocialPost
        fields = ["id", "userId", "username", "userAvatar", "caption", "gameTag",
                  "imageUrl", "videoUrl", "mediaType", "likes", "comments", "createdAt"]

    def get_username(self, obj):
        return obj.user.username

    def get_userAvatar(self, obj):
        return obj.user.profile_picture


class SocialStorySerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source="user_id")
    username = serializers.SerializerMethodField()
    userAvatar = serializers.SerializerMethodField()
    backgroundColor = serializers.CharField(source="background_color")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = SocialStory
        fields = ["id", "userId", "username", "userAvatar", "type", "content", "backgroundColor", "createdAt"]

    def get_username(self, obj):
        return obj.user.username

    def get_userAvatar(self, obj):
        return obj.user.profile_picture


class ReelCommentSerializer(serializers.ModelSerializer):
    reelId = serializers.CharField(source="reel_id")
    userId = serializers.CharField(source="user_id")
    username = serializers.SerializerMethodField()
    userAvatar = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = ReelComment
        fields = ["id", "reelId", "userId", "username", "userAvatar", "text", "createdAt"]

    def get_username(self, obj):
        return obj.user.username

    def get_userAvatar(self, obj):
        return obj.user.profile_picture


class GameReelSerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source="user_id")
    username = serializers.SerializerMethodField()
    userAvatar = serializers.SerializerMethodField()
    videoUrl = serializers.CharField(source="video_url")
    thumbnailUrl = serializers.CharField(source="thumbnail_url", required=False, allow_blank=True)
    gameTag = serializers.CharField(source="game_tag")
    sharesCount = serializers.IntegerField(source="shares_count", required=False)
    comments = ReelCommentSerializer(many=True, read_only=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = GameReel
        fields = ["id", "userId", "username", "userAvatar", "videoUrl", "thumbnailUrl", "title",
                  "likes", "saves", "reports", "sharesCount", "comments", "views", "createdAt", "gameTag"]

    def get_username(self, obj):
        return obj.user.username

    def get_userAvatar(self, obj):
        return obj.user.profile_picture


class FriendshipSerializer(serializers.ModelSerializer):
    userA = UserPublicSerializer(source="user_a")
    userB = UserPublicSerializer(source="user_b")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = Friendship
        fields = ["id", "userA", "userB", "createdAt"]


class FriendRequestSerializer(serializers.ModelSerializer):
    sender = UserPublicSerializer()
    receiver = UserPublicSerializer()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = FriendRequest
        fields = ["id", "sender", "receiver", "status", "createdAt"]


class BlockedUserSerializer(serializers.ModelSerializer):
    blocker = UserPublicSerializer()
    blocked = UserPublicSerializer()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = BlockedUser
        fields = ["id", "blocker", "blocked", "createdAt"]


class AIHistorySerializer(serializers.ModelSerializer):
    userId = serializers.CharField(source="user_id")
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = AIHistory
        fields = ["id", "userId", "message", "response", "createdAt"]
