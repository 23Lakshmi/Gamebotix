import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

// Initialize GoogleGenAI lazily with recommended standard aistudio-build header
function getGeminiClient(): GoogleGenAI | null {
  if (aiClient) return aiClient;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }

  try {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    return aiClient;
  } catch (e) {
    console.error("Failed to initialize GoogleGenAI client:", e);
    return null;
  }
}

// Highly comprehensive Rule-Based AI knowledge base
const RULE_BASED_KNOWLEDGE = [
  {
    keywords: ["tic tac toe", "tictactoe", "three in a row"],
    answer: "🎮 **Tic Tac Toe Rules:**\n- The game is played on a 3x3 grid.\n- Two players take turns placing their marks ('X' and 'O') in empty squares.\n- The first player to get 3 of their marks in a row (horizontally, vertically, or diagonally) wins.\n- If all 9 squares are full and no player has 3 in a row, the game is a draw.\n- *Tip:* Center square control is key!",
  },
  {
    keywords: ["rock paper scissors", "rps", "rock-paper-scissors"],
    answer: "✊🖐️✌️ **Rock Paper Scissors Rules:**\n- Both players choose one of Rock, Paper, or Scissors simultaneously.\n- **Rock** beats Scissors (smashes it).\n- **Scissors** beat Paper (cuts it).\n- **Paper** beats Rock (covers it).\n- Identical choices result in a tie/draw.",
  },
  {
    keywords: ["memory", "card match", "memory card"],
    answer: "🃏 **Memory Card Game Rules:**\n- Click cards to flip them and reveal their underlying symbol.\n- Select two cards consecutively. If they match, they remain face up; if not, they flip back down.\n- Find all matching pairs in the fewest moves or time possible!",
  },
  {
    keywords: ["snake", "classic snake"],
    answer: "🐍 **Snake Game Rules:**\n- Control the snake using Arrow Keys or WASD.\n- Eat food particles (represented by glowing gems) to grow in length and increase your score.\n- Avoid crashing into the screen walls or your own tail!\n- Speed increases slightly as you score more points.",
  },
  {
    keywords: ["quiz", "trivia", "questions"],
    answer: "🧠 **Quiz Game Rules:**\n- Answer general gaming and tech trivia questions within the limit.\n- Each correct answer awards points.\n- Check your scores on the leaderboards after completion!",
  },
  {
    keywords: ["number guessing", "guess the number", "guessing game"],
    answer: "🔢 **Number Guessing Game Rules:**\n- The AI selects a secret random number between 1 and 100.\n- Enter your guess. The system will tell you if your guess is too high or too low.\n- Earn points for finding the secret number in the minimum number of attempts!",
  },
  {
    keywords: ["faq", "frequently asked", "how to play", "platform help"],
    answer: "❓ **GameBotix FAQ & Help:**\n- **How do I join multiplayer?** Go to the Multiplayer screen, create a game room, and invite an online friend, or join an active room!\n- **How are rankings calculated?** You receive points (+50) for every win. Losses subtract a portion of points. Run-times in single player games also award achievements!\n- **Is there an Admin panel?** Yes, if your user role is set to Admin, you will see a specialized Admin Dashboard in the sidebar to moderate players.",
  },
  {
    keywords: ["banned", "moderation", "admin helper", "troubleshoot"],
    answer: "🔧 **Troubleshooting & Support:**\n- If real-time chats or lobbies seem slow, simply refresh the page. Your progress is saved safely in the backend database.\n- For account or password assistance, use the **Change Password** feature in your Profile settings.",
  },
];

// Local conversational responses if Gemini isn't loaded
const CONVERSATIONAL_FALLBACKS = [
  "That sounds super exciting! As your GameBotix AI Companion, I recommend playing a quick round of Tic Tac Toe or testing your speed in Snake!",
  "What a great gaming discussion! If you're looking for recommendations, our Quiz Game is a hit for tech trivia lovers.",
  "I'm keeping track of your performance on GameBotix. To reach the top of the leaderboards, try building a winning streak in multiplayer Rock Paper Scissors!",
  "Always here to talk gaming! GameBotix is designed with premium dark interfaces. Let me know if you want game rules or troubleshooting assistance.",
  "That's interesting! If you want to challenge yourself, the Memory Card match game improves cognitive recall quickly.",
];

export async function askGameBotixAI(userId: string, userMessage: string): Promise<string> {
  const normalizedMsg = userMessage.toLowerCase().trim();

  // 1. Check Rule-Based AI First (Strict compliance with guidelines)
  for (const item of RULE_BASED_KNOWLEDGE) {
    if (item.keywords.some((kw) => normalizedMsg.includes(kw))) {
      return `🤖 **[GameBotix Knowledge Assistant]**\n\n${item.answer}`;
    }
  }

  // 2. Try Conversational AI using Gemini SDK
  const client = getGeminiClient();
  if (client) {
    try {
      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userMessage,
        config: {
          systemInstruction:
            "You are GameBotix, an advanced, friendly gaming companion AI assistant. " +
            "Help players choose games, explain rules clearly, suggest strategies, and provide gaming trivia. " +
            "Respond in a polished, witty gamer tone with formatting. Keep answers concise.",
        },
      });

      if (response.text) {
        return response.text;
      }
    } catch (e) {
      console.error("Gemini API error, falling back to contextual local responder", e);
    }
  }

  // 3. Robust Contextual Local Conversational fallback
  if (normalizedMsg.includes("recommend") || normalizedMsg.includes("suggest") || normalizedMsg.includes("choose")) {
    return "🤖 **[GameBotix ChatBot]**\n\nBased on your profile, I highly recommend checking out **Snake** for fast-paced arcade action, or launching a **Multiplayer Tic Tac Toe** room to challenge global players!";
  }
  if (normalizedMsg.includes("hello") || normalizedMsg.includes("hi") || normalizedMsg.includes("hey")) {
    return "🤖 **[GameBotix ChatBot]**\n\nHello fellow gamer! Welcome to GameBotix. I am your intelligent AI companion. Ask me about game rules, FAQs, or for custom suggestions!";
  }

  const randomIdx = Math.floor(Math.random() * CONVERSATIONAL_FALLBACKS.length);
  return `🤖 **[GameBotix ChatBot]**\n\n${CONVERSATIONAL_FALLBACKS[randomIdx]}`;
}
