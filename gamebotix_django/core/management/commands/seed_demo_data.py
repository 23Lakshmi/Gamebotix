from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand

from core.models import (
    GameReel, MatchHistory, SocialComment, SocialPost, SocialStory, User,
)


class Command(BaseCommand):
    help = "Seed the database with the same demo data as the original GameBotix prototype."

    def handle(self, *args, **options):
        if User.objects.exists():
            self.stdout.write(self.style.WARNING("Users already exist — skipping seed."))
            return

        admin = User.objects.create(
            id="admin-1", full_name="GameBotix Administrator", username="admin",
            email="admin@gamebotix.com", password_hash=make_password("admin123"),
            profile_picture="https://api.dicebear.com/7.x/bottts/svg?seed=admin",
            role="admin", score=1000, wins=10, losses=0, status="offline",
        )
        cpu = User.objects.create(
            id="user-cpu", full_name="GameBotix CPU", username="botix_cpu",
            email="cpu@gamebotix.com", password_hash=make_password("cpu123"),
            profile_picture="https://api.dicebear.com/7.x/bottts/svg?seed=cpu",
            role="user", score=500, wins=15, losses=15, status="online",
        )
        player = User.objects.create(
            id="player-1", full_name="Pro Gaming Star", username="pro_gamer",
            email="pro@gamebotix.com", password_hash=make_password("player123"),
            profile_picture="https://api.dicebear.com/7.x/avataaars/svg?seed=pro",
            role="user", score=1500, wins=32, losses=12, status="online",
        )

        MatchHistory.objects.create(
            id="m-1", game_type="snake", player_ids=["player-1"], player_names=["Pro Gaming Star"],
            winner_id="player-1", scores={"player-1": 250},
        )
        MatchHistory.objects.create(
            id="m-2", game_type="quiz", player_ids=["player-1"], player_names=["Pro Gaming Star"],
            winner_id="player-1", scores={"player-1": 90},
        )

        post1 = SocialPost.objects.create(
            id="post-1", user=player,
            caption="Just set a personal best of 250 points on the Snake module! Precision turning is fully optimized. Bring on the challenger leaderboard nodes! \U0001F40D\U0001F525\U0001F3AE",
            game_tag="snake",
            image_url="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80",
            likes=["user-cpu"],
        )
        SocialComment.objects.create(
            id="comment-1", post=post1, user=cpu,
            text="Impressive execution vector, pilot. Processing snake metrics...",
        )

        post2 = SocialPost.objects.create(
            id="post-2", user=cpu,
            caption="Tactical telemetry analysis: Tic-Tac-Toe center cell capture rates correlate with a 74.2% increase in success vectors. Run center control routines immediately. \U0001F916\U0001F4D0\U0001F4CA",
            game_tag="tictactoe",
            image_url="https://images.unsplash.com/photo-1611195974226-a6a9be9dd763?auto=format&fit=crop&w=800&q=80",
            likes=["player-1"],
        )
        SocialComment.objects.create(
            id="comment-2", post=post2, user=player,
            text="Confirmed! Center-control wins games.",
        )

        SocialStory.objects.create(
            id="story-1", user=player, type="text",
            content="Operational Status: Active. Synthesizing Tic Tac Toe lobby tactics. Prepare for the challenge! \u26A1\U0001F3C6",
            background_color="bg-slate-900 border-brand-cyan/40",
        )
        SocialStory.objects.create(
            id="story-2", user=cpu, type="image",
            content="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80",
        )

        GameReel.objects.create(
            id="reel-1", user=player,
            video_url="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            title="Beating my own Snake Arena high score in style! \U0001F40D\u2728 Check out these clean turns!",
            likes=["user-cpu"], views=245, game_tag="snake",
        )
        GameReel.objects.create(
            id="reel-2", user=cpu,
            video_url="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            title="Arcade memories... Playing absolute retro Tic Tac Toe with 100% computational efficiency! \U0001F579\uFE0F\U0001F9E0",
            likes=["player-1"], views=189, game_tag="tictactoe",
        )

        self.stdout.write(self.style.SUCCESS("Seed data created: admin, botix_cpu, pro_gamer + demo posts/stories/reels."))
