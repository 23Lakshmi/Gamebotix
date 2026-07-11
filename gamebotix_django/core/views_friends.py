from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import User, Friendship, FriendRequest, BlockedUser, Notification
from .permissions import IsAuthenticatedUser
from .serializers import FriendshipSerializer, FriendRequestSerializer, BlockedUserSerializer, UserPublicSerializer, NotificationSerializer


def send_ws_update(user_id, payload):
    channel_layer = get_channel_layer()
    if channel_layer:
        async_to_sync(channel_layer.group_send)(
            f"user_{user_id}",
            {
                "type": "user.update",
                "data": payload
            }
        )


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def list_friends(request):
    """List all active, mutual friendships for the user."""
    friendships = Friendship.objects.filter(
        Q(user_a=request.user) | Q(user_b=request.user)
    )
    friends = []
    for f in friendships:
        other_user = f.user_b if f.user_a == request.user else f.user_a
        # Exclude if blocked
        if BlockedUser.objects.filter(
            Q(blocker=request.user, blocked=other_user) | Q(blocker=other_user, blocked=request.user)
        ).exists():
            continue
        friends.append({
            "friendshipId": f.id,
            "friend": UserPublicSerializer(other_user).data,
            "createdAt": f.created_at.isoformat()
        })
    return Response({"friends": friends})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def send_friend_request(request):
    """Send a new friend request."""
    recipient_id = request.data.get("recipientId")
    username = request.data.get("username")

    target_user = None
    if recipient_id:
        target_user = User.objects.filter(id=recipient_id).first()
    elif username:
        target_user = User.objects.filter(username=username).first()

    if not target_user:
        return Response({"error": "Target user not found."}, status=404)

    if target_user.id == request.user.id:
        return Response({"error": "You cannot send a friend request to yourself."}, status=400)

    # Check blocks
    if BlockedUser.objects.filter(
        Q(blocker=request.user, blocked=target_user) | Q(blocker=target_user, blocked=request.user)
    ).exists():
        return Response({"error": "Relationship blocked. Cannot send request."}, status=400)

    # Check if already friends
    if Friendship.objects.filter(
        Q(user_a=request.user, user_b=target_user) | Q(user_a=target_user, user_b=request.user)
    ).exists():
        return Response({"error": "You are already friends with this user."}, status=400)

    # Check pending request either direction
    existing = FriendRequest.objects.filter(sender=request.user, receiver=target_user).first()
    if existing:
        return Response({"error": "Friend request already sent."}, status=400)

    reverse_req = FriendRequest.objects.filter(sender=target_user, receiver=request.user).first()
    if reverse_req:
        # Automatically accept and establish friendship if the other user already sent a request
        FriendRequest.objects.filter(id=reverse_req.id).delete()
        friendship = Friendship.objects.create(user_a=target_user, user_b=request.user)
        
        # Send WS updates to both
        send_ws_update(target_user.id, {
            "type": "friend_request_accepted",
            "friend": UserPublicSerializer(request.user).data
        })
        send_ws_update(request.user.id, {
            "type": "friend_request_accepted",
            "friend": UserPublicSerializer(target_user).data
        })

        return Response({
            "message": "Friend request automatically accepted because a request was already pending.",
            "friendship": FriendshipSerializer(friendship).data
        }, status=201)

    # Create new friend request
    freq = FriendRequest.objects.create(sender=request.user, receiver=target_user, status="pending")

    # Create a notification
    notif = Notification.objects.create(
        recipient=target_user,
        sender_id=request.user.id,
        type="friend_request",
        title="Friend Request Sent! 🤝",
        content=f"@{request.user.username} sent you a friend request."
    )

    # Dispatch WebSocket notification
    send_ws_update(target_user.id, {
        "type": "friend_request_received",
        "request": FriendRequestSerializer(freq).data,
        "notification": NotificationSerializer(notif).data
    })

    return Response({
        "message": "Friend request sent successfully.",
        "request": FriendRequestSerializer(freq).data
    }, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def accept_friend_request(request, request_id):
    """Accept a pending friend request."""
    freq = FriendRequest.objects.filter(id=request_id, receiver=request.user).first()
    if not freq:
        return Response({"error": "Friend request not found or unauthorized."}, status=404)

    sender = freq.sender
    # Check blocks
    if BlockedUser.objects.filter(
        Q(blocker=request.user, blocked=sender) | Q(blocker=sender, blocked=request.user)
    ).exists():
        return Response({"error": "Cannot accept request due to block status."}, status=400)

    # Create Friendship
    friendship = Friendship.objects.create(user_a=sender, user_b=request.user)
    
    # Delete request
    freq.delete()

    # Mark friend request notifications as read
    Notification.objects.filter(
        recipient=request.user, sender_id=sender.id, type="friend_request"
    ).update(status="read")

    # Notify sender via WS
    send_ws_update(sender.id, {
        "type": "friend_request_accepted",
        "friend": UserPublicSerializer(request.user).data
    })
    # Notify receiver via WS
    send_ws_update(request.user.id, {
        "type": "friend_request_accepted",
        "friend": UserPublicSerializer(sender).data
    })

    return Response({
        "message": "Friend request accepted.",
        "friendship": FriendshipSerializer(friendship).data
    })


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def reject_friend_request(request, request_id):
    """Reject and delete a friend request."""
    freq = FriendRequest.objects.filter(id=request_id, receiver=request.user).first()
    if not freq:
        return Response({"error": "Friend request not found or unauthorized."}, status=404)

    sender_id = freq.sender_id
    freq.delete()

    # Mark notification as read
    Notification.objects.filter(
        recipient=request.user, sender_id=sender_id, type="friend_request"
    ).update(status="read")

    # Notify sender
    send_ws_update(sender_id, {
        "type": "friend_request_rejected",
        "userId": request.user.id
    })

    return Response({"message": "Friend request rejected."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def ignore_friend_request(request, request_id):
    """Ignore a request (set status to 'ignored')."""
    freq = FriendRequest.objects.filter(id=request_id, receiver=request.user).first()
    if not freq:
        return Response({"error": "Friend request not found or unauthorized."}, status=404)

    freq.status = "ignored"
    freq.save(update_fields=["status"])

    # Mark notification as read
    Notification.objects.filter(
        recipient=request.user, sender_id=freq.sender_id, type="friend_request"
    ).update(status="read")

    return Response({"message": "Friend request ignored."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def cancel_friend_request(request, request_id):
    """Cancel a friend request that you sent."""
    freq = FriendRequest.objects.filter(id=request_id, sender=request.user).first()
    if not freq:
        return Response({"error": "Friend request not found or unauthorized."}, status=404)

    receiver_id = freq.receiver_id
    freq.delete()

    # Delete or mark read the notification
    Notification.objects.filter(
        recipient_id=receiver_id, sender_id=request.user.id, type="friend_request"
    ).delete()

    # Notify receiver
    send_ws_update(receiver_id, {
        "type": "friend_request_cancelled",
        "requestId": request_id
    })

    return Response({"message": "Friend request cancelled successfully."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def remove_friend(request):
    """Remove a friend relationship."""
    friend_id = request.data.get("friendId")
    if not friend_id:
        return Response({"error": "friendId is required."}, status=400)

    friendship = Friendship.objects.filter(
        Q(user_a=request.user, user_b_id=friend_id) | Q(user_a_id=friend_id, user_b=request.user)
    ).first()

    if not friendship:
        return Response({"error": "Friendship does not exist."}, status=404)

    friendship.delete()

    # Notify both sides of removal
    send_ws_update(friend_id, {
        "type": "friend_removed",
        "userId": request.user.id
    })
    send_ws_update(request.user.id, {
        "type": "friend_removed",
        "userId": friend_id
    })

    return Response({"message": "Friend removed successfully."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def block_user(request):
    """Block a user."""
    user_id = request.data.get("userId")
    if not user_id:
        return Response({"error": "userId is required."}, status=400)

    target_user = User.objects.filter(id=user_id).first()
    if not target_user:
        return Response({"error": "User not found."}, status=404)

    if target_user.id == request.user.id:
        return Response({"error": "You cannot block yourself."}, status=400)

    # Check if already blocked
    if BlockedUser.objects.filter(blocker=request.user, blocked=target_user).exists():
        return Response({"message": "User is already blocked."})

    # Create block
    block = BlockedUser.objects.create(blocker=request.user, blocked=target_user)

    # Delete friendship if exists
    Friendship.objects.filter(
        Q(user_a=request.user, user_b=target_user) | Q(user_a=target_user, user_b=request.user)
    ).delete()

    # Delete friend requests if exist
    FriendRequest.objects.filter(
        Q(sender=request.user, receiver=target_user) | Q(sender=target_user, receiver=request.user)
    ).delete()

    # Notify target user (force removal from lists)
    send_ws_update(target_user.id, {
        "type": "user_blocked_by",
        "userId": request.user.id
    })

    return Response({
        "message": "User blocked successfully.",
        "block": BlockedUserSerializer(block).data
    })


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def unblock_user(request):
    """Unblock a user."""
    user_id = request.data.get("userId")
    if not user_id:
        return Response({"error": "userId is required."}, status=400)

    block = BlockedUser.objects.filter(blocker=request.user, blocked_id=user_id).first()
    if not block:
        return Response({"error": "Block relationship not found."}, status=404)

    block.delete()

    return Response({"message": "User unblocked successfully."})


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def list_requests(request):
    """List incoming and outgoing friend requests."""
    incoming = FriendRequest.objects.filter(receiver=request.user).exclude(status="ignored")
    ignored = FriendRequest.objects.filter(receiver=request.user, status="ignored")
    outgoing = FriendRequest.objects.filter(sender=request.user)

    return Response({
        "incoming": FriendRequestSerializer(incoming, many=True).data,
        "ignored": FriendRequestSerializer(ignored, many=True).data,
        "outgoing": FriendRequestSerializer(outgoing, many=True).data,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def list_blocked(request):
    """List users blocked by request.user."""
    blocked = BlockedUser.objects.filter(blocker=request.user)
    return Response({
        "blocked": BlockedUserSerializer(blocked, many=True).data
    })
