from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import ChatRoom, Message, Notification, User
from .permissions import IsAuthenticatedUser
from .serializers import MessageSerializer


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def search_users(request):
    query = request.query_params.get("q", "").lower()
    
    # Exclude blocked relationships
    from .models import BlockedUser
    blocked_by_me = BlockedUser.objects.filter(blocker=request.user).values_list("blocked_id", flat=True)
    blocked_me = BlockedUser.objects.filter(blocked=request.user).values_list("blocker_id", flat=True)
    blocked_ids = set(blocked_by_me) | set(blocked_me)

    users = User.objects.exclude(id=request.user.id).exclude(id__in=blocked_ids).filter(
        Q(username__icontains=query) | Q(full_name__icontains=query)
    )
    results = [
        {
            "id": u.id, "fullName": u.full_name, "username": u.username,
            "profilePicture": u.profile_picture, "status": u.status,
        }
        for u in users
    ]
    return Response({"users": results})


def _room_json(room, current_user_id):
    other_user = room.users.exclude(id=current_user_id).first()
    unread_count = Message.objects.filter(room=room, is_read=False).exclude(sender_id=current_user_id).count()
    recipient = (
        {
            "id": other_user.id, "fullName": other_user.full_name, "username": other_user.username,
            "profilePicture": other_user.profile_picture, "status": other_user.status,
        }
        if other_user
        else {
            "id": "system", "fullName": "System Bot", "username": "system",
            "profilePicture": "https://api.dicebear.com/7.x/bottts/svg?seed=system", "status": "online",
        }
    )
    return {
        "id": room.id, "type": room.type,
        "userIds": [u.id for u in room.users.all()],
        "lastMessage": room.last_message, "updatedAt": room.updated_at.isoformat(),
        "unreadCount": unread_count, "recipient": recipient,
    }


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def rooms(request):
    if request.method == "GET":
        my_rooms = ChatRoom.objects.filter(users=request.user)
        return Response({"rooms": [_room_json(r, request.user.id) for r in my_rooms]})

    target_user_id = request.data.get("targetUserId") or request.data.get("recipientId")
    if not target_user_id:
        return Response({"error": "targetUserId is required."}, status=400)

    target_user = User.objects.filter(id=target_user_id).first()
    if not target_user:
        return Response({"error": "Target user not found."}, status=404)

    # Check block
    from .models import BlockedUser
    if BlockedUser.objects.filter(
        Q(blocker=request.user, blocked=target_user) | Q(blocker=target_user, blocked=request.user)
    ).exists():
        return Response({"error": "Cannot chat with a blocked user or a user who blocked you."}, status=400)

    room = ChatRoom.objects.filter(type="direct", users=request.user).filter(users=target_user).first()
    if not room:
        room = ChatRoom.objects.create(type="direct")
        room.users.set([request.user, target_user])

    return Response({"room": _room_json(room, request.user.id)})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def room_messages(request, room_id):
    room = ChatRoom.objects.filter(id=room_id).first()
    if not room or not room.users.filter(id=request.user.id).exists():
        return Response({"error": "Access denied to this chat room."}, status=403)

    if request.method == "GET":
        msgs = Message.objects.filter(room=room).order_by("created_at")
        msgs.exclude(sender_id=request.user.id).update(is_read=True)
        return Response({"messages": MessageSerializer(msgs, many=True).data})

    text = (request.data.get("text") or "").strip()
    if not text:
        return Response({"error": "Message text cannot be empty."}, status=400)

    msg = Message.objects.create(room=room, sender=request.user, text=text)
    room.last_message = text
    room.updated_at = timezone.now()
    room.save(update_fields=["last_message", "updated_at"])

    other_user = room.users.exclude(id=request.user.id).first()
    if other_user:
        notif = Notification.objects.create(
            recipient=other_user, sender_id=request.user.id, type="message",
            title=f"New message from {request.user.username}", content=text[:50],
        )
        
        # Broadcast message via WebSockets
        from .views_friends import send_ws_update
        from .serializers import NotificationSerializer
        send_ws_update(other_user.id, {
            "type": "chat_message",
            "roomId": room.id,
            "message": MessageSerializer(msg).data,
            "notification": NotificationSerializer(notif).data
        })

    return Response({"message": MessageSerializer(msg).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def mark_room_read(request, room_id):
    room = ChatRoom.objects.filter(id=room_id).first()
    if not room or not room.users.filter(id=request.user.id).exists():
        return Response({"error": "Access denied to this chat room."}, status=403)

    Message.objects.filter(room=room).exclude(sender_id=request.user.id).update(is_read=True)
    return Response({"success": True, "message": "Messages marked as read."})
