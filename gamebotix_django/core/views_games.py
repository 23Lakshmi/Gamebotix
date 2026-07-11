from datetime import timedelta

from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import MatchHistory, Notification, User
from .permissions import IsAuthenticatedUser
from .serializers import MatchHistorySerializer


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def record_match(request):
    game_type = request.data.get("gameType")
    score = request.data.get("score")
    result = request.data.get("result")

    if not game_type or score is None or not result:
        return Response({"error": "gameType, score, and result are required."}, status=400)

    user = request.user

    if result == "win":
        user.wins += 1
        user.score += score or 50
    elif result == "loss":
        user.losses += 1
        user.score = max(0, user.score - round((score or 10) / 2))
    else:
        user.score += round((score or 20) / 2)
    user.save(update_fields=["wins", "losses", "score"])

    winner_id = user.id if result == "win" else ("AI" if result == "loss" else "draw")
    MatchHistory.objects.create(
        game_type=game_type, player_ids=[user.id], player_names=[user.username],
        winner_id=winner_id, scores={user.username: score},
    )

    total_games = user.wins + user.losses
    achievements = []
    if total_games == 1:
        achievements.append("First Step (Play your first game!)")
    if user.wins == 1:
        achievements.append("First Victory (Win your first game!)")
    if user.wins == 5:
        achievements.append("Unstoppable (Win 5 matches!)")
    if user.score >= 1000:
        achievements.append("Elite Player (Reach 1000 rating points!)")

    for ach in achievements:
        already_notified = Notification.objects.filter(
            recipient=user, type="achievement", content__icontains=ach
        ).exists()
        if not already_notified:
            Notification.objects.create(
                recipient=user, sender_id="system", type="achievement",
                title="Achievement Unlocked! \U0001F3C6",
                content=f"You unlocked the achievement: {ach}",
            )

    return Response({
        "message": "Match recorded successfully!",
        "newScore": user.score, "wins": user.wins, "losses": user.losses,
        "achievementsUnlocked": achievements,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def match_history(request):
    # Filtered in Python (rather than a JSON-contains query) for reliable
    # cross-database behavior with the player_ids JSON list field.
    all_matches = MatchHistory.objects.order_by("-created_at")
    history = [m for m in all_matches if request.user.id in (m.player_ids or [])]
    return Response({"history": MatchHistorySerializer(history, many=True).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def leaderboard(request):
    timeframe = request.query_params.get("timeframe", "global").lower()
    users = User.objects.filter(is_banned=False).exclude(username="botix_cpu")

    if timeframe == "global":
        ranking = [
            {
                "id": u.id, "username": u.username, "fullName": u.full_name,
                "profilePicture": u.profile_picture, "wins": u.wins,
                "losses": u.losses, "score": u.score,
            }
            for u in users.order_by("-score")
        ]
    else:
        days_limit = 7 if timeframe == "weekly" else 30
        date_limit = timezone.now() - timedelta(days=days_limit)
        period_matches = MatchHistory.objects.filter(created_at__gte=date_limit)

        stats = {}
        for m in period_matches:
            for idx, pid in enumerate(m.player_ids):
                if pid in ("user-cpu", "AI"):
                    continue
                pname = m.player_names[idx] if idx < len(m.player_names) else ""
                pscore = m.scores.get(pname, 0)
                entry = stats.setdefault(pid, {"wins": 0, "score": 0})
                entry["score"] += pscore
                if m.winner_id == pid:
                    entry["wins"] += 1

        ranking = []
        for u in users:
            s = stats.get(u.id, {"wins": 0, "score": 0})
            ranking.append({
                "id": u.id, "username": u.username, "fullName": u.full_name,
                "profilePicture": u.profile_picture, "wins": s["wins"],
                "losses": u.losses, "score": s["score"] if s["score"] > 0 else u.score,
            })
        ranking.sort(key=lambda r: r["score"], reverse=True)

    return Response({"leaderboard": ranking})
