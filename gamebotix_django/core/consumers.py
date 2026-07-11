import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from core.models import User, Friendship

class UpdateConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or not self.user.is_authenticated:
            await self.close()
            return

        self.group_name = f"user_{self.user.id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Update user status to online
        await self.update_user_status(self.user.id, "online")

        # Broadcast status to friends
        await self.broadcast_status_to_friends("online")

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
            # Update user status to offline
            await self.update_user_status(self.user.id, "offline")
            # Broadcast status to friends
            await self.broadcast_status_to_friends("offline")

    @database_sync_to_async
    def update_user_status(self, user_id, status):
        try:
            user = User.objects.get(id=user_id)
            user.status = status
            if status == "offline":
                user.currently_playing = ""
            user.last_login_at = timezone.now()
            user.save(update_fields=["status", "currently_playing", "last_login_at"])
        except User.DoesNotExist:
            pass

    @database_sync_to_async
    def get_friend_ids(self, user_id):
        friends_a = list(Friendship.objects.filter(user_a_id=user_id).values_list("user_b_id", flat=True))
        friends_b = list(Friendship.objects.filter(user_b_id=user_id).values_list("user_a_id", flat=True))
        return list(set(friends_a + friends_b))

    @database_sync_to_async
    def get_user_public_dict(self, user_id):
        try:
            u = User.objects.get(id=user_id)
            d = u.public_dict()
            d["currentlyPlaying"] = u.currently_playing
            d["lastSeen"] = u.last_login_at.isoformat() if u.last_login_at else None
            return d
        except User.DoesNotExist:
            return {}

    async def broadcast_status_to_friends(self, status):
        friend_ids = await self.get_friend_ids(self.user.id)
        user_data = await self.get_user_public_dict(self.user.id)

        payload = {
            "type": "friend_status",
            "userId": self.user.id,
            "status": status,
            "user": user_data
        }

        for friend_id in friend_ids:
            await self.channel_layer.group_send(
                f"user_{friend_id}",
                {
                    "type": "user.update",
                    "data": payload
                }
            )

    async def user_update(self, event):
        """
        Generic WebSocket event dispatcher. Receives messages from Channels Group
        and pushes them as JSON payloads to the WebSocket client.
        """
        await self.send_json(event["data"])
