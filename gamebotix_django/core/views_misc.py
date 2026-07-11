import os
import time
import uuid

from django.conf import settings
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok", "message": "GameBotix Django backend is running smoothly!"})


@api_view(["POST"])
@permission_classes([AllowAny])
@parser_classes([MultiPartParser])
def upload(request):
    file_obj = request.FILES.get("file")
    if not file_obj:
        return Response({"error": "No file was uploaded."}, status=400)

    uploads_dir = os.path.join(settings.MEDIA_ROOT)
    os.makedirs(uploads_dir, exist_ok=True)

    ext = os.path.splitext(file_obj.name)[1]
    filename = f"file-{int(time.time() * 1000)}-{uuid.uuid4().hex[:8]}{ext}"
    filepath = os.path.join(uploads_dir, filename)

    with open(filepath, "wb+") as dest:
        for chunk in file_obj.chunks():
            dest.write(chunk)

    return Response({"url": f"/uploads/{filename}"})
