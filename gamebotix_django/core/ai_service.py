import os

import requests

RULE_BASED_KNOWLEDGE = [
    {
        "keywords": ["tic tac toe", "tictactoe", "three in a row"],
        "answer": (
            "\U0001F3AE **Tic Tac Toe Rules:**\n- Played on a 3x3 grid.\n"
            "- Two players take turns placing 'X' and 'O' in empty squares.\n"
            "- First to get 3 in a row (any direction) wins.\n"
            "- Board full with no winner = draw.\n- Tip: center square control is key!"
        ),
    },
    {
        "keywords": ["rock paper scissors", "rps"],
        "answer": (
            "\u270A\U0001F590\uFE0F\u270C\uFE0F **Rock Paper Scissors:**\n"
            "- Rock beats Scissors, Scissors beats Paper, Paper beats Rock.\n"
            "- Same choice = draw."
        ),
    },
    {
        "keywords": ["memory", "card match"],
        "answer": "\U0001F0CF **Memory Card Game:** Flip two cards at a time to find matching pairs in the fewest moves.",
    },
    {
        "keywords": ["snake"],
        "answer": "\U0001F40D **Snake Game:** Use Arrow Keys/WASD, eat food to grow, avoid walls and your own tail.",
    },
    {
        "keywords": ["quiz", "trivia"],
        "answer": "\U0001F9E0 **Quiz Game:** Answer trivia questions correctly to earn points and climb the leaderboard.",
    },
    {
        "keywords": ["guess", "number guessing"],
        "answer": "\U0001F522 **Number Guessing:** Guess the secret number 1-100; hints tell you higher or lower.",
    },
    {
        "keywords": ["faq", "help", "how to play"],
        "answer": (
            "\u2753 **GameBotix FAQ:** Create or join a multiplayer lobby from the Multiplayer screen. "
            "Wins add +50 rating points; losses subtract a portion. Admin users see an Admin Dashboard."
        ),
    },
]


def _rule_based_reply(message: str) -> str:
    lowered = message.lower()
    for entry in RULE_BASED_KNOWLEDGE:
        if any(kw in lowered for kw in entry["keywords"]):
            return entry["answer"]
    return (
        "I'm GameBotix AI \U0001F916 — ask me about game rules (Tic Tac Toe, Rock Paper Scissors, "
        "Memory, Snake, Quiz, Number Guessing) or how the platform works!"
    )


def ask_gamebotix_ai(user_id: str, message: str) -> str:
    """
    Mirrors the original service: tries a local Ollama model first (matching the
    Gamebotix project's Ollama/Llama-3 stack) and falls back to the rule-based
    knowledge base if Ollama isn't reachable.
    """
    ollama_host = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
    model = os.environ.get("OLLAMA_MODEL", "llama3")
    try:
        resp = requests.post(
            f"{ollama_host}/api/generate",
            json={"model": model, "prompt": message, "stream": False},
            timeout=4,
        )
        if resp.ok:
            data = resp.json()
            if data.get("response"):
                return data["response"]
    except requests.exceptions.RequestException:
        pass

    return _rule_based_reply(message)
