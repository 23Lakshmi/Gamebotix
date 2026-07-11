from urllib.parse import parse_qs
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from core.models import User

@database_sync_to_async
def get_user_from_token(token):
    try:
        user = User.objects.get(id=token)
        if user.is_banned:
            return AnonymousUser()
        return user
    except User.DoesNotExist:
        return AnonymousUser()

class TokenAuthMiddleware:
    """
    Custom middleware to authenticate WebSocket connections.
    Resolves the Bearer token (which is the user ID) from the query string
    e.g., ws://localhost:8000/ws/updates/?token=user-xxx
    """
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        query_params = parse_qs(query_string)
        token = query_params.get("token", [None])[0]
        if token:
            scope["user"] = await get_user_from_token(token)
        else:
            scope["user"] = AnonymousUser()
        return await self.inner(scope, receive, send)
