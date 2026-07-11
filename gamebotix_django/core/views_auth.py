from django.contrib.auth.hashers import check_password, make_password
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import User
from .permissions import IsAuthenticatedUser

ADMIN_SECRET_KEY = "GameBotixAdmin2026!"


@api_view(["POST"])
@permission_classes([AllowAny])
def signup(request):
    data = request.data
    full_name = data.get("fullName")
    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not all([full_name, username, email, password]):
        return Response({"error": "All fields (fullName, username, email, password) are required."}, status=400)

    username_exists = User.objects.filter(username__iexact=username).exists()
    email_exists = User.objects.filter(email__iexact=email).exists()

    if username_exists and email_exists:
        return Response({"error": "Both username and email are already taken."}, status=400)
    if username_exists:
        return Response({"error": "Username is already taken."}, status=400)
    if email_exists:
        return Response({"error": "Email address is already taken."}, status=400)

    user = User.objects.create(
        full_name=full_name,
        username=username,
        email=email,
        password_hash=make_password(password),
        profile_picture=f"https://api.dicebear.com/7.x/avataaars/svg?seed={username}",
        role="user",
        score=100,
        status="online",
    )

    return Response({
        "message": "Registration successful!",
        "token": user.id,
        "user": user.public_dict(),
    }, status=201)


def _authenticate_credentials(identifier, password):
    user = User.objects.filter(username__iexact=identifier).first() or User.objects.filter(email__iexact=identifier).first()
    if not user or not check_password(password, user.password_hash):
        return None
    return user


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    username = request.data.get("username")
    password = request.data.get("password")
    if not username or not password:
        return Response({"error": "Username and password are required."}, status=400)

    user = _authenticate_credentials(username, password)
    if not user:
        return Response({"error": "Invalid username/email or password."}, status=401)
    if user.role == "admin":
        return Response({"error": "Access denied. Administrators must authenticate via the secure Admin Portal."}, status=403)
    if user.is_banned:
        return Response({"error": "This account has been banned."}, status=403)

    user.status = "online"
    user.last_login_at = timezone.now()
    user.save(update_fields=["status", "last_login_at"])

    return Response({"message": "Login successful!", "token": user.id, "user": user.public_dict()})


@api_view(["POST"])
@permission_classes([AllowAny])
def admin_login(request):
    username = request.data.get("username")
    password = request.data.get("password")
    admin_key = request.data.get("adminKey")

    if not all([username, password, admin_key]):
        return Response({"error": "Username, password, and Admin Secret Key are required."}, status=400)
    if admin_key != ADMIN_SECRET_KEY:
        return Response({"error": "Invalid Admin Secret Key. Access denied."}, status=401)

    user = _authenticate_credentials(username, password)
    if not user:
        return Response({"error": "Invalid admin username/email or password."}, status=401)
    if user.role != "admin":
        return Response({"error": "This account does not have administrator privileges."}, status=403)
    if user.is_banned:
        return Response({"error": "This account has been banned."}, status=403)

    user.status = "online"
    user.last_login_at = timezone.now()
    user.save(update_fields=["status", "last_login_at"])

    return Response({"message": "Admin portal authentication successful!", "token": user.id, "user": user.public_dict()})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def logout(request):
    user = request.user
    user.status = "offline"
    user.save(update_fields=["status"])
    return Response({"message": "Logout successful."})


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password(request):
    email = request.data.get("email")
    if not email:
        return Response({"error": "Email is required."}, status=400)

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        return Response({"error": "No user found with that email address."}, status=404)

    import random
    reset_code = str(random.randint(100000, 999999))
    return Response({"message": "Password reset link sent!", "debugCode": reset_code})


@api_view(["POST"])
@permission_classes([AllowAny])
def reset_password(request):
    email = request.data.get("email")
    new_password = request.data.get("newPassword")
    if not email or not new_password:
        return Response({"error": "Email and new password are required."}, status=400)

    user = User.objects.filter(email__iexact=email).first()
    if not user:
        return Response({"error": "User not found."}, status=404)

    user.password_hash = make_password(new_password)
    user.save(update_fields=["password_hash"])
    return Response({"message": "Password reset successful! You can now log in."})


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def change_password(request):
    old_password = request.data.get("oldPassword")
    new_password = request.data.get("newPassword")
    if not old_password or not new_password:
        return Response({"error": "Current password and new password are required."}, status=400)

    user = request.user
    if not check_password(old_password, user.password_hash):
        return Response({"error": "Incorrect current password."}, status=400)

    user.password_hash = make_password(new_password)
    user.save(update_fields=["password_hash"])
    return Response({"message": "Password updated successfully!"})


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def me(request):
    return Response({"user": request.user.public_dict()})


@api_view(["PUT"])
@permission_classes([IsAuthenticatedUser])
def update_profile(request):
    user = request.user
    full_name = request.data.get("fullName")
    email = request.data.get("email")
    profile_picture = request.data.get("profilePicture")

    if full_name:
        user.full_name = full_name

    if email and email.lower() != user.email.lower():
        if User.objects.exclude(id=user.id).filter(email__iexact=email).exists():
            return Response({"error": "Email address is already taken by another account."}, status=400)
        user.email = email

    if profile_picture:
        user.profile_picture = profile_picture

    user.save()
    return Response({"message": "Profile updated successfully!", "user": user.public_dict()})
