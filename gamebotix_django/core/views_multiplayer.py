from django.utils import timezone
from django.db import models
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import GameRoom, MatchHistory, Notification, User, Friendship, BlockedUser
from .permissions import IsAuthenticatedUser
from .serializers import GameRoomSerializer, NotificationSerializer

WINNING_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
]


def broadcast_user_playing(user_id, game_type):
    from .views_friends import send_ws_update
    try:
        user = User.objects.get(id=user_id)
        user.currently_playing = game_type
        user.save(update_fields=["currently_playing"])
        
        friends_a = list(Friendship.objects.filter(user_a_id=user_id).values_list("user_b_id", flat=True))
        friends_b = list(Friendship.objects.filter(user_b_id=user_id).values_list("user_a_id", flat=True))
        friend_ids = list(set(friends_a + friends_b))

        user_data = user.public_dict()
        user_data["currentlyPlaying"] = game_type

        payload = {
            "type": "friend_status",
            "userId": user_id,
            "status": user.status,
            "user": user_data
        }

        for friend_id in friend_ids:
            send_ws_update(friend_id, payload)
    except User.DoesNotExist:
        pass


def _clear_user_playing(user_id):
    broadcast_user_playing(user_id, "")


def _record_match(game_type, player_ids, player_names, winner_id):
    MatchHistory.objects.create(
        game_type=game_type, player_ids=player_ids, player_names=player_names,
        winner_id=winner_id, scores={},
    )
    for pid in player_ids:
        user = User.objects.filter(id=pid).first()
        if not user:
            continue
        if winner_id == "draw":
            user.score += 25
        elif winner_id == pid:
            user.wins += 1
            user.score += 100
        else:
            user.losses += 1
            user.score = max(0, user.score - 25)
        user.save(update_fields=["wins", "losses", "score"])


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedUser])
def rooms(request):
    if request.method == "GET":
        waiting = GameRoom.objects.filter(status__in=["waiting", "playing"])
        return Response({"rooms": GameRoomSerializer(waiting, many=True).data})

    game_type = request.data.get("gameType")
    if game_type not in ("tictactoe", "rps"):
        return Response({"error": "Invalid gameType. Must be 'tictactoe' or 'rps'."}, status=400)

    # Clean up stale rooms this user hosted
    GameRoom.objects.filter(host=request.user).exclude(status="finished").delete()

    initial_state = (
        {"board": [""] * 9, "movesCount": 0}
        if game_type == "tictactoe"
        else {"hostChoice": None, "guestChoice": None}
    )

    room = GameRoom.objects.create(
        game_type=game_type, host=request.user, status="waiting",
        state=initial_state, turn_user_id=request.user.id,
    )
    return Response({"room": GameRoomSerializer(room).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def join_room(request, room_id):
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)
    if room.host_id == request.user.id:
        return Response({"error": "You are the host of this room."}, status=400)
    if room.status != "waiting":
        return Response({"error": "This game room is already full or finished."}, status=400)

    room.guest = request.user
    # Keep status as 'waiting' for the lobby phase!
    room.updated_at = timezone.now()
    room.save(update_fields=["guest", "updated_at"])

    game_name = "Tic Tac Toe" if room.game_type == "tictactoe" else "Rock Paper Scissors"

    # Notify the host that a challenger joined the lobby
    notif = Notification.objects.create(
        recipient_id=room.host_id, sender_id=request.user.id, type="game_invite",
        title="⚔️ Challenger Joined Lobby!",
        content=f"room_id:{room.id}|game_type:{room.game_type}|message:{request.user.username} joined your {game_name} lobby! Prepare for battle!",
    )

    # Mark any pending invite notification for the guest as read (they accepted it)
    Notification.objects.filter(
        recipient=request.user, type="game_invite", status="unread",
        content__contains=f"room_id:{room.id}"
    ).update(status="read")

    # Broadcast updated room state to host via WS
    from .views_friends import send_ws_update
    update_data = {
        "type": "game_lobby_update",
        "room": GameRoomSerializer(room).data,
        "notification": NotificationSerializer(notif).data
    }
    send_ws_update(room.host_id, update_data)
    send_ws_update(room.guest_id, update_data)

    return Response({"room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def toggle_ready(request, room_id):
    """Toggle guest's ready status in the lobby."""
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)

    if request.user.id != room.guest_id:
        return Response({"error": "Only the guest challenger can toggle ready status."}, status=400)

    state = room.state or {}
    guest_ready = state.get("guest_ready", False)
    state["guest_ready"] = not guest_ready
    room.state = state
    room.save(update_fields=["state"])

    # Broadcast updated room state via WebSockets
    from .views_friends import send_ws_update
    update_data = {
        "type": "game_lobby_update",
        "room": GameRoomSerializer(room).data
    }
    send_ws_update(room.host_id, update_data)
    send_ws_update(room.guest_id, update_data)

    return Response({"room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def start_game(request, room_id):
    """Start the game from the lobby (host-only controls)."""
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)

    if request.user.id != room.host_id:
        return Response({"error": "Only the host can start the match."}, status=400)

    if not room.guest_id:
        return Response({"error": "Cannot start match without a challenger."}, status=400)

    state = room.state or {}
    if not state.get("guest_ready", False):
        return Response({"error": "Challenger is not ready yet."}, status=400)

    # Change status to playing
    room.status = "playing"
    room.updated_at = timezone.now()
    room.save(update_fields=["status", "updated_at"])

    # Update currently playing for both users
    broadcast_user_playing(room.host_id, room.game_type)
    broadcast_user_playing(room.guest_id, room.game_type)

    # Broadcast match start to both
    from .views_friends import send_ws_update
    update_data = {
        "type": "game_lobby_update",
        "room": GameRoomSerializer(room).data
    }
    send_ws_update(room.host_id, update_data)
    send_ws_update(room.guest_id, update_data)

    return Response({"room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def decline_invite(request, room_id):
    """Politely decline a game invite."""
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)

    # Cancel the game room
    room.status = "finished"
    room.save(update_fields=["status"])

    # Create notification for host
    notif = Notification.objects.create(
        recipient_id=room.host_id,
        sender_id=request.user.id,
        type="game_invite",
        title="Challenge Declined 😔",
        content=f"@{request.user.username} politely declined your challenge."
    )

    # Notify host via WebSocket
    from .views_friends import send_ws_update
    send_ws_update(room.host_id, {
        "type": "game_invite_declined",
        "room_id": room_id,
        "message": f"@{request.user.username} declined your invitation.",
        "notification": NotificationSerializer(notif).data
    })

    return Response({"message": "Declined successfully."})


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def room_detail(request, room_id):
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)
    return Response({"room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def make_move(request, room_id):
    move = request.data.get("move")
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)
    if room.status != "playing":
        return Response({"error": "Game is not active."}, status=400)

    user_id = request.user.id
    is_host = user_id == room.host_id
    is_guest = user_id == room.guest_id
    if not is_host and not is_guest:
        return Response({"error": "You are not a participant in this room."}, status=403)

    if room.game_type == "tictactoe":
        if room.turn_user_id != user_id:
            return Response({"error": "It is not your turn yet."}, status=400)
        try:
            index = int(move)
        except (TypeError, ValueError):
            return Response({"error": "Invalid board index."}, status=400)
        if index < 0 or index > 8:
            return Response({"error": "Invalid board index."}, status=400)
        if room.state["board"][index] != "":
            return Response({"error": "Cell already taken."}, status=400)

        room.state["board"][index] = "X" if is_host else "O"
        room.state["movesCount"] += 1

        board = room.state["board"]
        has_won = any(board[a] and board[a] == board[b] == board[c] for a, b, c in WINNING_COMBOS)

        if has_won:
            room.status = "finished"
            room.winner_id = user_id
            _record_match("tictactoe", [room.host_id, room.guest_id], [room.host.username, room.guest.username], user_id)
        elif room.state["movesCount"] >= 9:
            room.status = "finished"
            room.winner_id = "draw"
            _record_match("tictactoe", [room.host_id, room.guest_id], [room.host.username, room.guest.username], "draw")
        else:
            room.turn_user_id = room.guest_id if is_host else room.host_id

    if room.game_type == "rps":
        choice = move
        if choice not in ("rock", "paper", "scissors"):
            return Response({"error": "Invalid selection. Choose Rock, Paper, or Scissors."}, status=400)

        if is_host:
            room.state["hostChoice"] = choice
        else:
            room.state["guestChoice"] = choice

        if room.state.get("hostChoice") and room.state.get("guestChoice"):
            hc, gc = room.state["hostChoice"], room.state["guestChoice"]
            if hc == gc:
                winner = "draw"
            elif (hc, gc) in [("rock", "scissors"), ("scissors", "paper"), ("paper", "rock")]:
                winner = room.host_id
            else:
                winner = room.guest_id

            room.status = "finished"
            room.winner_id = winner
            _record_match("rps", [room.host_id, room.guest_id], [room.host.username, room.guest.username], winner)

    room.updated_at = timezone.now()
    room.save()

    # Broadcast move/game state update via WebSocket to both
    from .views_friends import send_ws_update
    update_data = {
        "type": "game_lobby_update",
        "room": GameRoomSerializer(room).data
    }
    send_ws_update(room.host_id, update_data)
    send_ws_update(room.guest_id, update_data)

    if room.status == "finished":
        _clear_user_playing(room.host_id)
        _clear_user_playing(room.guest_id)

    return Response({"room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def leave_room(request, room_id):
    room = GameRoom.objects.filter(id=room_id).first()
    if not room:
        return Response({"error": "Game room not found."}, status=404)

    user_id = request.user.id
    if room.host_id == user_id:
        room.status = "finished"
        room.winner_id = room.guest_id or "draw"
    elif room.guest_id == user_id:
        room.status = "finished"
        room.winner_id = room.host_id

    room.updated_at = timezone.now()
    room.save()

    # Broadcast updated state via WebSocket
    from .views_friends import send_ws_update
    update_data = {
        "type": "game_lobby_update",
        "room": GameRoomSerializer(room).data
    }
    send_ws_update(room.host_id, update_data)
    if room.guest_id:
        send_ws_update(room.guest_id, update_data)

    _clear_user_playing(room.host_id)
    if room.guest_id:
        _clear_user_playing(room.guest_id)

    return Response({"message": "Left game room.", "room": GameRoomSerializer(room).data})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def invite_player(request):
    target_user_id = request.data.get("recipientId")
    game_type = request.data.get("gameType")
    if not target_user_id or game_type not in ("tictactoe", "rps"):
        return Response({"error": "recipientId and valid gameType are required."}, status=400)

    target_user = User.objects.filter(id=target_user_id).first()
    if not target_user:
        return Response({"error": "Recipient user not found."}, status=404)

    # Check if target user is offline
    if target_user.status == "offline":
        return Response({"error": f"@{target_user.username} is currently offline."}, status=400)

    # Check if blocked
    if BlockedUser.objects.filter(
        models.Q(blocker=request.user, blocked=target_user) | models.Q(blocker=target_user, blocked=request.user)
    ).exists():
        return Response({"error": "Cannot invite a blocked user or a user who has blocked you."}, status=400)

    # Check if target is already in a match
    already_playing = GameRoom.objects.filter(
        (models.Q(host=target_user) | models.Q(guest=target_user)) & models.Q(status="playing")
    ).exists()
    if already_playing:
        return Response({"error": f"@{target_user.username} is currently playing a match."}, status=400)

    # Check duplicate active room
    active_room_exists = GameRoom.objects.filter(
        host=request.user,
        guest=target_user,
        status__in=["waiting", "playing"]
    ).exists()
    if active_room_exists:
        return Response({"error": f"You already have an active match or lobby with @{target_user.username}."}, status=400)

    # Clean up old unread game invites from this host to this guest
    Notification.objects.filter(
        recipient=target_user,
        sender=request.user,
        type="game_invite",
        status="unread"
    ).update(status="read")


    # Clean up stale rooms this user hosted
    GameRoom.objects.filter(host=request.user).exclude(status="finished").delete()

    initial_state = (
        {"board": [""] * 9, "movesCount": 0}
        if game_type == "tictactoe"
        else {"hostChoice": None, "guestChoice": None}
    )

    room = GameRoom.objects.create(
        game_type=game_type, host=request.user, status="waiting",
        state=initial_state, turn_user_id=request.user.id,
    )

    game_name = "Tic Tac Toe" if game_type == "tictactoe" else "Rock Paper Scissors"
    notif = Notification.objects.create(
        recipient=target_user,
        sender_id=request.user.id,
        type="game_invite",
        title="Game Invitation! 🕹️",
        content=f"room_id:{room.id}|game_type:{game_type}|message:{request.user.username} invited you to play {game_name}!",
    )

    # Dispatch WebSocket notification to recipient
    from .views_friends import send_ws_update
    send_ws_update(target_user.id, {
        "type": "game_invite_received",
        "room": GameRoomSerializer(room).data,
        "notification": NotificationSerializer(notif).data
    })

    return Response({
        "room": GameRoomSerializer(room).data,
        "message": "Invitation sent successfully."
    }, status=201)
