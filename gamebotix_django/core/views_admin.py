from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import AIHistory, GameRoom, Message, User
from .permissions import IsAdminUser, IsAuthenticatedUser
from .serializers import UserAdminSerializer


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def analytics(request):
    total_users = User.objects.count()
    online_users = User.objects.filter(status="online").count()
    from .models import MatchHistory
    matches = MatchHistory.objects.all()
    total_matches = matches.count()
    total_ai = AIHistory.objects.count()

    breakdown = {}
    for m in matches:
        breakdown[m.game_type] = breakdown.get(m.game_type, 0) + 1

    return Response({
        "totalUsers": total_users, "onlineUsers": online_users,
        "totalMatches": total_matches, "totalAiInteractions": total_ai,
        "gameBreakdown": breakdown,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def metrics(request):
    from .serializers import AIHistorySerializer, MessageSerializer
    return Response({
        "stats": {
            "totalUsers": User.objects.count(),
            "aiRequests": AIHistory.objects.count(),
            "totalMessages": Message.objects.count(),
            "activeLobbies": GameRoom.objects.count(),
        },
        "users": UserAdminSerializer(User.objects.all(), many=True).data,
        "chatLogs": MessageSerializer(Message.objects.all(), many=True).data,
        "aiHistory": AIHistorySerializer(AIHistory.objects.all(), many=True).data,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def user_list(request):
    return Response({"users": UserAdminSerializer(User.objects.all(), many=True).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def ban_user(request, user_id):
    if user_id == request.user.id:
        return Response({"error": "You cannot ban yourself."}, status=400)

    user = User.objects.filter(id=user_id).first()
    if not user:
        return Response({"error": "User not found."}, status=404)

    ban_value = request.data.get("ban", request.data.get("isBanned"))
    user.is_banned = bool(ban_value)
    if user.is_banned:
        user.status = "offline"
    user.save(update_fields=["is_banned", "status"])

    return Response({
        "message": f"User has been successfully {'banned' if user.is_banned else 'unbanned'}.",
        "user": UserAdminSerializer(user).data,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def ai_logs(request):
    from .serializers import AIHistorySerializer
    logs = AIHistory.objects.select_related("user").all()
    data = []
    for log in logs:
        entry = AIHistorySerializer(log).data
        entry["username"] = log.user.username
        entry["profilePicture"] = log.user.profile_picture
        data.append(entry)
    return Response({"logs": data})


@api_view(["DELETE"])
@permission_classes([IsAuthenticatedUser, IsAdminUser])
def delete_message(request, message_id):
    deleted, _ = Message.objects.filter(id=message_id).delete()
    if not deleted:
        return Response({"error": "Message not found."}, status=404)
    return Response({"message": "Chat message successfully removed for moderation."})
