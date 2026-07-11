from django.urls import path

from . import (
    views_admin, views_ai, views_auth, views_chat, views_dashboard,
    views_games, views_misc, views_multiplayer, views_social, views_friends,
)

urlpatterns = [
    path("health", views_misc.health),
    path("upload", views_misc.upload),

    # /api/auth/*
    path("auth/signup", views_auth.signup),
    path("auth/login", views_auth.login),
    path("auth/admin-login", views_auth.admin_login),
    path("auth/logout", views_auth.logout),
    path("auth/forgot-password", views_auth.forgot_password),
    path("auth/reset-password", views_auth.reset_password),
    path("auth/change-password", views_auth.change_password),
    path("auth/me", views_auth.me),
    path("auth/profile", views_auth.update_profile),

    # /api/chat/*
    path("chat/users", views_chat.search_users),
    path("chat/rooms", views_chat.rooms),
    path("chat/rooms/<str:room_id>/messages", views_chat.room_messages),
    path("chat/rooms/<str:room_id>/read", views_chat.mark_room_read),

    # /api/games/*
    path("games/record", views_games.record_match),
    path("games/history", views_games.match_history),
    path("games/leaderboard", views_games.leaderboard),

    # /api/multiplayer/*
    path("multiplayer/rooms", views_multiplayer.rooms),
    path("multiplayer/invite", views_multiplayer.invite_player),
    path("multiplayer/rooms/<str:room_id>", views_multiplayer.room_detail),
    path("multiplayer/rooms/<str:room_id>/join", views_multiplayer.join_room),
    path("multiplayer/rooms/<str:room_id>/move", views_multiplayer.make_move),
    path("multiplayer/rooms/<str:room_id>/leave", views_multiplayer.leave_room),
    path("multiplayer/rooms/<str:room_id>/ready", views_multiplayer.toggle_ready),
    path("multiplayer/rooms/<str:room_id>/start", views_multiplayer.start_game),
    path("multiplayer/rooms/<str:room_id>/decline", views_multiplayer.decline_invite),


    # /api/ai/*
    path("ai/ask", views_ai.ask),
    path("ai/logs", views_ai.logs),

    # /api/dashboard/*
    path("dashboard/summary", views_dashboard.summary),
    path("dashboard/notifications", views_dashboard.notifications_list),
    path("dashboard/notifications/read", views_dashboard.mark_notifications_read),
    path("dashboard/notifications/<str:notification_id>/read", views_dashboard.mark_single_notification_read),

    # /api/admin/*  (nested under /api/, so it does not clash with Django's own /admin/ site)
    path("admin/analytics", views_admin.analytics),
    path("admin/metrics", views_admin.metrics),
    path("admin/users", views_admin.user_list),
    path("admin/users/<str:user_id>/ban", views_admin.ban_user),
    path("admin/ai-logs", views_admin.ai_logs),
    path("admin/messages/<str:message_id>", views_admin.delete_message),
    path("admin/chats/<str:message_id>", views_admin.delete_message),

    # /api/social/*
    path("social/posts", views_social.posts),
    path("social/posts/<str:post_id>/like", views_social.toggle_post_like),
    path("social/posts/<str:post_id>/comment", views_social.add_comment),
    path("social/posts/<str:post_id>/comments/<str:comment_id>/like", views_social.toggle_comment_like),
    path("social/stories", views_social.stories),
    path("social/reels", views_social.reels),
    path("social/reels/upload", views_social.upload_reel),
    path("social/reels/<str:reel_id>/like", views_social.toggle_reel_like),
    path("social/reels/<str:reel_id>/comment", views_social.comment_reel),
    path("social/reels/<str:reel_id>/save", views_social.toggle_reel_save),
    path("social/reels/<str:reel_id>/report", views_social.report_reel),
    path("social/reels/<str:reel_id>/share", views_social.share_reel),
    path("social/reels/<str:reel_id>/delete", views_social.delete_reel),


    # /api/social/friends/*
    path("social/friends", views_friends.list_friends),
    path("social/friends/request", views_friends.send_friend_request),
    path("social/friends/request/<str:request_id>/accept", views_friends.accept_friend_request),
    path("social/friends/request/<str:request_id>/reject", views_friends.reject_friend_request),
    path("social/friends/request/<str:request_id>/ignore", views_friends.ignore_friend_request),
    path("social/friends/request/<str:request_id>/cancel", views_friends.cancel_friend_request),
    path("social/friends/remove", views_friends.remove_friend),
    path("social/friends/block", views_friends.block_user),
    path("social/friends/unblock", views_friends.unblock_user),
    path("social/friends/requests", views_friends.list_requests),
    path("social/friends/blocked", views_friends.list_blocked),
]
