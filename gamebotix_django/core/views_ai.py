from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .ai_service import ask_gamebotix_ai
from .models import AIHistory
from .permissions import IsAuthenticatedUser
from .serializers import AIHistorySerializer


@api_view(["POST"])
@permission_classes([IsAuthenticatedUser])
def ask(request):
    message = (request.data.get("message") or "").strip()
    if not message:
        return Response({"error": "Message cannot be empty."}, status=400)

    try:
        ai_response = ask_gamebotix_ai(request.user.id, message)
    except Exception as e:
        return Response({"error": f"Failed to process AI request. {e}"}, status=500)

    log = AIHistory.objects.create(user=request.user, message=message, response=ai_response)
    return Response({"response": ai_response, "log": AIHistorySerializer(log).data})


@api_view(["GET"])
@permission_classes([IsAuthenticatedUser])
def logs(request):
    entries = AIHistory.objects.filter(user=request.user).order_by("created_at")
    return Response({"logs": AIHistorySerializer(entries, many=True).data})
