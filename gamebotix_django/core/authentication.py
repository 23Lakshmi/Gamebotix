from rest_framework import authentication, exceptions

from .models import User


class TokenAsUserIdAuthentication(authentication.BaseAuthentication):
    """
    Mirrors the original Node prototype: the Bearer token *is* the user's id.
    (Kept intentionally simple for parity with the source project; swap in
    SimpleJWT or DRF TokenAuthentication for production use.)
    """

    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split(" ", 1)[1]
        try:
            user = User.objects.get(id=token)
        except User.DoesNotExist:
            raise exceptions.AuthenticationFailed("Invalid or expired token.")

        if user.is_banned:
            raise exceptions.PermissionDenied("Your account has been banned by an administrator.")

        return (user, token)
