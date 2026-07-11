from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import AIHistory, MatchHistory, Notification
from .permissions import IsAuthenticatedUser
from .serializers import AIHistorySerializer, MatchHistorySerializer, NotificationSerializer


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def summary(request):
    user = request.user
    notifications = Notification.objects.filter(recipient=user).order_by("-created_at")

    all_matches = MatchHistory.objects.order_by("-created_at")
    recent_matches = [m for m in all_matches if user.id in (m.player_ids or [])][:5]

    ai_logs = AIHistory.objects.filter(user=user).order_by("-created_at")[:3]

    achievements = [
        {"title": n.title, "description": n.content, "createdAt": n.created_at.isoformat()}
        for n in notifications if n.type == "achievement"
    ]

    return Response({
        "user": user.public_dict(),
        "notifications": NotificationSerializer(notifications, many=True).data,
        "recentMatches": MatchHistorySerializer(recent_matches, many=True).data,
        "aiLogs": AIHistorySerializer(ai_logs, many=True).data,
        "achievements": achievements,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def notifications_list(request):
    """Lightweight endpoint — returns only notifications (no full summary) for fast polling."""
    notifications = Notification.objects.filter(recipient=request.user).order_by("-created_at")[:50]
    return Response({"notifications": NotificationSerializer(notifications, many=True).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def mark_notifications_read(request):
    Notification.objects.filter(recipient=request.user).update(status="read")
    return Response({"message": "Notifications marked as read."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def mark_single_notification_read(request, notification_id):
    """Mark a single notification as read (used when dismissing or declining an invite)."""
    notif = Notification.objects.filter(id=notification_id, recipient=request.user).first()
    if not notif:
        return Response({"error": "Notification not found."}, status=404)
    notif.status = "read"
    notif.save(update_fields=["status"])
    return Response({"message": "Notification marked as read."})
