import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { apiRequest } from "../api.js";
import {
  Gamepad2,
  Trophy,
  ArrowLeft,
  XCircle,
  Play,
  RotateCcw,
  Compass,
  ArrowRight,
  HelpCircle,
  Sparkles,
  User,
  Computer
} from "lucide-react";

export const Games: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Selected game ID: null, "tictactoe", "rps", "memory", "snake", "quiz", "guess"
  const [activeGame, setActiveGame] = useState<string | null>(null);

  useEffect(() => {
    // Read query params (e.g., ?play=snake)
    const params = new URLSearchParams(location.search);
    const playParam = params.get("play");
    if (playParam) {
      setActiveGame(playParam);
    }
  }, [location]);

  const handleSelectGame = (gameId: string) => {
    setActiveGame(gameId);
    navigate(`?play=${gameId}`);
  };

  const handleCloseGame = () => {
    setActiveGame(null);
    navigate("?");
    refreshUser();
  };

  const syncMatchRecord = async (gameType: string, score: number, result: "win" | "loss" | "draw") => {
    try {
      await apiRequest("/games/record", {
        method: "POST",
        body: JSON.stringify({ gameType, score, result }),
      });
    } catch (e) {
      console.error("Failed to sync match rating points:", e);
    }
  };

  // List of all games with descriptions
  const singlePlayerGames = [
    {
      id: "snake",
      name: "Snake Arena",
      desc: "Grow your neon serpent by feeding on glowing core matrix gems. Avoid colliding with border fields or your own body.",
      emoji: "🐍",
      difficulty: "Medium",
      ratingXP: "Up to 150 XP"
    },
    {
      id: "memory",
      name: "Memory Card Pairs",
      desc: "Flip and match custom matrix symbol pairs. Complete in the fewest actions to earn rating multipliers.",
      emoji: "🃏",
      difficulty: "Easy",
      ratingXP: "Up to 100 XP"
    },
    {
      id: "quiz",
      name: "Gaming & Tech Trivia",
      desc: "Test your nerd telemetry on general hardware, coding languages, retro gaming history, and modern franchises.",
      emoji: "🧠",
      difficulty: "Hard",
      ratingXP: "Up to 120 XP"
    },
    {
      id: "guess",
      name: "Number Guessing Pro",
      desc: "Decode an encrypted key value within minimal attempts. Intuitive clues adjust after each input.",
      emoji: "🎯",
      difficulty: "Easy",
      ratingXP: "Up to 80 XP"
    },
    {
      id: "tictactoe",
      name: "Tic Tac Toe (vs CPU)",
      desc: "Test your grid strategies against the tactical GameBotix CPU AI. Claim center square coordinates first!",
      emoji: "❌⭕",
      difficulty: "Easy",
      ratingXP: "50 XP per Win"
    },
    {
      id: "rps",
      name: "Rock Paper Scissors (vs AI)",
      desc: "Classic hand game. Outsmart the simulated player CPU pattern compiler to achieve win streaks.",
      emoji: "✊✌️",
      difficulty: "Easy",
      ratingXP: "50 XP per Win"
    }
  ];

  return (
    <div className="space-y-8">
      {activeGame === null ? (
        <>
          {/* Library Header */}
          <div className="space-y-2 pb-4 border-b border-blue-950/40">
            <h1 className="font-display font-black text-2xl md:text-3xl">Games Library Arena</h1>
            <p className="text-xs text-slate-400">Launch single-player games to sharpen tactics and harvest rating points.</p>
          </div>

          {/* Library Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {singlePlayerGames.map((game) => (
              <div
                key={game.id}
                className="p-6 rounded-2xl bg-slate-900/60 border border-blue-950/40 flex flex-col justify-between h-72 transition hover:border-blue-700/50 hover:bg-slate-900 hover:shadow-xl group"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-3xl filter drop-shadow">{game.emoji}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-400 border border-blue-900/30 text-[10px] font-mono">
                      {game.difficulty}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-100 group-hover:text-blue-400 transition">
                    {game.name}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                    {game.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-blue-950/40">
                  <span className="text-[11px] font-mono font-bold text-slate-500">
                    Harvest: <span className="text-cyan-400">{game.ratingXP}</span>
                  </span>
                  <button
                    onClick={() => handleSelectGame(game.id)}
                    className="px-4 py-2 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 text-blue-400 hover:text-white text-xs font-bold rounded-xl transition flex items-center space-x-1"
                  >
                    <span>Launch</span>
                    <Play className="w-3 h-3 fill-current" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-6">
          {/* Back Controls */}
          <div className="flex items-center justify-between pb-4 border-b border-blue-950/40">
            <button
              onClick={handleCloseGame}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition text-xs flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Exit Games Arena</span>
            </button>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400">
                Play Session Engaged
              </span>
            </div>
          </div>

          {/* Active Game Containers */}
          <div className="p-4 md:p-8 rounded-3xl bg-slate-900 border border-blue-900/25 shadow-2xl">
            {activeGame === "snake" && <SnakeGame onFinish={syncMatchRecord} />}
            {activeGame === "memory" && <MemoryGame onFinish={syncMatchRecord} />}
            {activeGame === "quiz" && <QuizGame onFinish={syncMatchRecord} />}
            {activeGame === "guess" && <GuessingGame onFinish={syncMatchRecord} />}
            {activeGame === "tictactoe" && <TicTacToeGame onFinish={syncMatchRecord} />}
            {activeGame === "rps" && <RPSGame onFinish={syncMatchRecord} />}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==========================================
   1. CLASSIC SNAKE ARENA GAME
   ========================================== */
interface GameProps {
  onFinish: (gameType: string, score: number, result: "win" | "loss" | "draw") => Promise<void>;
}

const SnakeGame: React.FC<GameProps> = ({ onFinish }) => {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snakeRef = useRef<Array<{ x: number; y: number }>>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 }
  ]);
  const directionRef = useRef({ x: 0, y: -1 });
  const foodRef = useRef({ x: 5, y: 5 });
  const gameIntervalRef = useRef<any>(null);

  const GRID_SIZE = 20;
  const CELL_COUNT = 20;

  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear board
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw food grid jewel
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#38bdf8";
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(
      foodRef.current.x * GRID_SIZE + 2,
      foodRef.current.y * GRID_SIZE + 2,
      GRID_SIZE - 4,
      GRID_SIZE - 4
    );

    // Draw snake body with glowing accents
    ctx.shadowColor = "#2563eb";
    ctx.fillStyle = "#3b82f6";
    snakeRef.current.forEach((segment, idx) => {
      // Shading segments for dimension
      ctx.fillStyle = idx === 0 ? "#60a5fa" : "#2563eb";
      ctx.fillRect(
        segment.x * GRID_SIZE + 1,
        segment.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
      );
    });

    // Reset shadow
    ctx.shadowBlur = 0;
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key;
    const currDir = directionRef.current;

    if ((key === "ArrowUp" || key === "w") && currDir.y === 0) {
      directionRef.current = { x: 0, y: -1 };
    } else if ((key === "ArrowDown" || key === "s") && currDir.y === 0) {
      directionRef.current = { x: 0, y: 1 };
    } else if ((key === "ArrowLeft" || key === "a") && currDir.x === 0) {
      directionRef.current = { x: -1, y: 0 };
    } else if ((key === "ArrowRight" || key === "d") && currDir.x === 0) {
      directionRef.current = { x: 1, y: 0 };
    }
  };

  const generateFood = () => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * CELL_COUNT),
        y: Math.floor(Math.random() * CELL_COUNT)
      };
      // Make sure food is not on snake body
      const onSnake = snakeRef.current.some(
        (seg) => seg.x === newFood!.x && seg.y === newFood!.y
      );
      if (!onSnake) break;
    }
    foodRef.current = newFood;
  };

  const runLoop = () => {
    const head = { ...snakeRef.current[0] };
    const dir = directionRef.current;

    // Advance head coordinates
    head.x += dir.x;
    head.y += dir.y;

    // Check border wall collision
    if (head.x < 0 || head.x >= CELL_COUNT || head.y < 0 || head.y >= CELL_COUNT) {
      triggerGameOver();
      return;
    }

    // Check tail bite collision
    const selfBite = snakeRef.current.some((seg) => seg.x === head.x && seg.y === head.y);
    if (selfBite) {
      triggerGameOver();
      return;
    }

    // Append new head
    snakeRef.current.unshift(head);

    // Check if food eaten
    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      setScore((prev) => {
        const next = prev + 10;
        if (next > highScore) setHighScore(next);
        return next;
      });
      generateFood();
    } else {
      // Pop tail segment
      snakeRef.current.pop();
    }

    drawGame();
  };

  const triggerGameOver = () => {
    clearInterval(gameIntervalRef.current);
    setGameOver(true);
    setGameStarted(false);
    // Sync XP points
    onFinish("snake", score, score > 50 ? "win" : "loss");
  };

  const startGame = () => {
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 }
    ];
    directionRef.current = { x: 0, y: -1 };
    generateFood();
    drawGame();

    if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
    gameIntervalRef.current = setInterval(runLoop, 130);
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    drawGame();
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearInterval(gameIntervalRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>🐍</span>
          <span>SNAKE ARENA RETRO</span>
        </h2>
        <p className="text-xs text-slate-400">Control snake using Arrow keys or WASD inputs</p>
      </div>

      <div className="flex justify-center space-x-12 font-mono text-xs text-slate-400 bg-slate-950 px-6 py-2 rounded-xl border border-blue-900/10">
        <p>Score: <span className="text-blue-400 font-bold">{score}</span></p>
        <p>Record: <span className="text-cyan-400 font-bold">{highScore}</span></p>
      </div>

      <div className="relative border border-blue-900/30 rounded-2xl overflow-hidden bg-slate-950 p-2 shadow-inner">
        <canvas
          ref={canvasRef}
          width={GRID_SIZE * CELL_COUNT}
          height={GRID_SIZE * CELL_COUNT}
          className="rounded-lg shadow"
        />

        {!gameStarted && (
          <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center space-y-4 text-center p-6">
            <p className="text-slate-300 text-xs">
              {gameOver ? "🕹️ RETRY COMBAT INDEX" : "INITIALIZE PROPULSION"}
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-500 font-bold text-xs text-white rounded-xl transition flex items-center space-x-1.5 shadow"
            >
              {gameOver ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Session</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Engage Arcade</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==========================================
   2. SHARP COGNITIVE MEMORY CARDS MATCH
   ========================================== */
const MemoryGame: React.FC<GameProps> = ({ onFinish }) => {
  const cardSymbols = ["💎", "🎮", "🕹️", "🎯", "🏆", "🌟", "🔥", "⚡"];
  const [cards, setCards] = useState<Array<{ id: number; symbol: string; isFlipped: boolean; isMatched: boolean }>>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchesCount, setMatchesCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const initializeDeck = () => {
    // Duplicate deck
    const deck = [...cardSymbols, ...cardSymbols]
      .map((sym, idx) => ({
        id: idx,
        symbol: sym,
        isFlipped: false,
        isMatched: false
      }))
      // Simple shuffle algorithm
      .sort(() => Math.random() - 0.5);

    setCards(deck);
    setSelectedIndices([]);
    setMoves(0);
    setMatchesCount(0);
    setGameOver(false);
  };

  useEffect(() => {
    initializeDeck();
  }, []);

  const handleCardClick = (idx: number) => {
    if (cards[idx].isFlipped || cards[idx].isMatched || selectedIndices.length >= 2 || gameOver) {
      return;
    }

    const nextDeck = [...cards];
    nextDeck[idx].isFlipped = true;
    setCards(nextDeck);

    const nextSelections = [...selectedIndices, idx];
    setSelectedIndices(nextSelections);

    if (nextSelections.length === 2) {
      setMoves((prev) => prev + 1);
      const [first, second] = nextSelections;

      if (cards[first].symbol === cards[second].symbol) {
        // Matched!
        setTimeout(() => {
          const matchedDeck = [...cards];
          matchedDeck[first].isMatched = true;
          matchedDeck[second].isMatched = true;
          setCards(matchedDeck);
          setSelectedIndices([]);
          setMatchesCount((prev) => {
            const next = prev + 1;
            if (next === cardSymbols.length) {
              setGameOver(true);
              const totalXP = Math.max(20, 100 - moves);
              onFinish("memory", totalXP, "win");
            }
            return next;
          });
        }, 600);
      } else {
        // Unmatched, flip back
        setTimeout(() => {
          const resetDeck = [...cards];
          resetDeck[first].isFlipped = false;
          resetDeck[second].isFlipped = false;
          setCards(resetDeck);
          setSelectedIndices([]);
        }, 1000);
      }
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>🃏</span>
          <span>MEMORY MATRIX MATCH</span>
        </h2>
        <p className="text-xs text-slate-400">Match symbol sets in the minimum steps possible</p>
      </div>

      <div className="flex justify-center space-x-12 font-mono text-xs text-slate-400 bg-slate-950 px-6 py-2 rounded-xl border border-blue-900/10 w-full max-w-sm">
        <p>Moves Count: <span className="text-blue-400 font-bold">{moves}</span></p>
        <p>Matched Pairs: <span className="text-green-400 font-bold">{matchesCount} / 8</span></p>
      </div>

      <div className="grid grid-cols-4 gap-4 w-full max-w-sm">
        {cards.map((card, idx) => {
          const visible = card.isFlipped || card.isMatched;
          return (
            <button
              key={card.id}
              onClick={() => handleCardClick(idx)}
              className={`h-20 rounded-xl border flex items-center justify-center text-2xl transition-transform duration-300 transform active:scale-95 ${
                visible
                  ? "bg-slate-900 border-blue-500 scale-102"
                  : "bg-blue-950/40 border-blue-900/30 text-transparent"
              }`}
            >
              {visible ? card.symbol : "⭐"}
            </button>
          );
        })}
      </div>

      {gameOver && (
        <div className="text-center p-4 rounded-xl bg-blue-950/40 border border-blue-800/20 max-w-sm w-full space-y-3">
          <p className="text-green-400 font-semibold text-sm font-mono">🏆 MATCH COMPLETION RECOGNIZED</p>
          <p className="text-xs text-slate-400">Earned: +{Math.max(20, 100 - moves)} Rating Points</p>
          <button
            onClick={initializeDeck}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-xl transition"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

/* ==========================================
   3. TECH & GAMING TRIVIA QUIZ
   ========================================== */
const QuizGame: React.FC<GameProps> = ({ onFinish }) => {
  const questions = [
    {
      q: "Which game introduced the iconic block-stacking gameplay known worldwide?",
      options: ["Minecraft", "Tetris", "Pong", "Asteroids"],
      answer: "Tetris"
    },
    {
      q: "What is the primary scripting or coding language of HTML elements in the browser?",
      options: ["Python", "JavaScript", "C++", "Java"],
      answer: "JavaScript"
    },
    {
      q: "Which gaming company launched the classic Game Boy handheld system in 1989?",
      options: ["Sega", "Sony", "Atari", "Nintendo"],
      answer: "Nintendo"
    },
    {
      q: "In computing terms, what does CPU stand for?",
      options: ["Central Process Utility", "Central Processing Unit", "Control Power Unit", "Core Panel Utility"],
      answer: "Central Processing Unit"
    }
  ];

  const [currIdx, setCurrIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [scorePoints, setScorePoints] = useState(0);
  const [finished, setFinished] = useState(false);

  const handleSelect = (option: string) => {
    setSelectedOption(option);
  };

  const handleNext = () => {
    if (selectedOption === questions[currIdx].answer) {
      setScorePoints((prev) => prev + 30);
    }

    if (currIdx < questions.length - 1) {
      setCurrIdx((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
      const points = scorePoints + (selectedOption === questions[currIdx].answer ? 30 : 0);
      onFinish("quiz", points, points > 50 ? "win" : "loss");
    }
  };

  const handleRestart = () => {
    setCurrIdx(0);
    setSelectedOption(null);
    setScorePoints(0);
    setFinished(false);
  };

  return (
    <div className="flex flex-col items-center space-y-6 max-w-md mx-auto w-full">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>🧠</span>
          <span>TECH & TRIVIA QUIZ</span>
        </h2>
        <p className="text-xs text-slate-400">Complete trivia sheets to earn XP ranking boosts</p>
      </div>

      {!finished ? (
        <div className="w-full space-y-6">
          <div className="flex justify-between items-center text-xs font-mono text-slate-400">
            <span>QUESTION {currIdx + 1} OF {questions.length}</span>
            <span>XP: {scorePoints} points</span>
          </div>

          <p className="text-slate-100 font-medium text-sm leading-relaxed min-h-12">
            {questions[currIdx].q}
          </p>

          <div className="flex flex-col space-y-3">
            {questions[currIdx].options.map((opt) => {
              const active = selectedOption === opt;
              return (
                <button
                  key={opt}
                  onClick={() => handleSelect(opt)}
                  className={`w-full text-left p-3.5 rounded-xl border text-xs font-medium transition ${
                    active
                      ? "bg-blue-600/20 border-blue-500 text-blue-300 font-bold"
                      : "bg-slate-950/60 border-blue-950 hover:bg-slate-900 text-slate-300"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleNext}
            disabled={!selectedOption}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition"
          >
            <span>{currIdx === questions.length - 1 ? "Complete Sheet" : "Next Segment"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="text-center p-6 rounded-2xl bg-blue-950/20 border border-blue-800/20 space-y-4 w-full">
          <Sparkles className="w-10 h-10 text-yellow-500 mx-auto animate-spin" />
          <p className="font-display font-bold text-lg text-slate-100">TELEMETRY COMPLETE</p>
          <p className="text-xs text-slate-400">
            Registered: <span className="text-blue-400 font-mono font-bold">{scorePoints} / 120 XP</span> points
          </p>
          <button
            onClick={handleRestart}
            className="px-6 py-2 bg-slate-900 border border-blue-900/30 text-xs font-mono font-bold hover:bg-slate-800 rounded-xl transition"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

/* ==========================================
   4. NUMBER GUESSING TARGET LOCATOR
   ========================================== */
const GuessingGame: React.FC<GameProps> = ({ onFinish }) => {
  const [targetNum, setTargetNum] = useState(0);
  const [guessVal, setGuessVal] = useState("");
  const [clue, setClue] = useState("Enter your first guess coordinates...");
  const [history, setHistory] = useState<number[]>([]);
  const [isSuccess, setIsSuccess] = useState(false);

  const initGame = () => {
    setTargetNum(Math.floor(Math.random() * 100) + 1);
    setGuessVal("");
    setClue("Enter your first guess coordinates (1-100)...");
    setHistory([]);
    setIsSuccess(false);
  };

  useEffect(() => {
    initGame();
  }, []);

  const handleGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(guessVal);
    if (isNaN(val) || val < 1 || val > 100) {
      setClue("Target outside frequency. Pick a value between 1 and 100!");
      return;
    }

    const nextHist = [...history, val];
    setHistory(nextHist);
    setGuessVal("");

    if (val === targetNum) {
      setIsSuccess(true);
      setClue("⭐ MATCH SECURED! Target coordinates aligned!");
      const totalXP = Math.max(10, 80 - nextHist.length * 8);
      onFinish("guess", totalXP, "win");
    } else if (val < targetNum) {
      setClue("🛰️ FEEDBACK: Target coordinate is HIGHER.");
    } else {
      setClue("🛰️ FEEDBACK: Target coordinate is LOWER.");
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6 max-w-md mx-auto w-full">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>🎯</span>
          <span>TARGET LOCATOR PRO</span>
        </h2>
        <p className="text-xs text-slate-400">Decode secret encrypted number from 1 to 100</p>
      </div>

      <div className="w-full space-y-5 p-5 rounded-2xl bg-slate-950 border border-blue-900/15">
        <div className="p-3.5 bg-blue-950/40 border border-blue-800/25 rounded-xl text-center">
          <p className="text-xs font-mono text-cyan-400">{clue}</p>
        </div>

        {!isSuccess ? (
          <form onSubmit={handleGuess} className="flex space-x-3">
            <input
              type="text"
              pattern="[0-9]*"
              value={guessVal}
              onChange={(e) => setGuessVal(e.target.value)}
              placeholder="e.g. 50"
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-blue-950 rounded-xl text-sm text-slate-200 text-center font-mono focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 font-bold text-xs text-white rounded-xl transition"
            >
              Ping
            </button>
          </form>
        ) : (
          <div className="text-center space-y-3">
            <p className="text-xs text-slate-400">Matched in {history.length} ping iterations.</p>
            <button
              onClick={initGame}
              className="px-5 py-2 bg-green-600 hover:bg-green-500 text-xs text-white rounded-xl transition font-mono font-bold"
            >
              Regenerate Encryption Target
            </button>
          </div>
        )}

        {history.length > 0 && (
          <div className="pt-2 border-t border-blue-950/40">
            <p className="text-[10px] font-semibold font-mono uppercase tracking-wider text-slate-500 mb-1.5">PING HISTORY HISTORY</p>
            <div className="flex flex-wrap gap-2">
              {history.map((h, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md bg-slate-900 text-slate-400 border border-blue-950/30 text-xs font-mono font-semibold"
                >
                  #{i + 1}: {h}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==========================================
   5. TIC TAC TOE VS CPU AI
   ========================================== */
const TicTacToeGame: React.FC<GameProps> = ({ onFinish }) => {
  const [board, setBoard] = useState<string[]>(Array(9).fill(""));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [winner, setWinner] = useState<string | null>(null); // "X", "O", "draw"

  const winningCombos = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  const checkWinner = (tempBoard: string[]): string | null => {
    for (const combo of winningCombos) {
      const [a, b, c] = combo;
      if (tempBoard[a] && tempBoard[a] === tempBoard[b] && tempBoard[a] === tempBoard[c]) {
        return tempBoard[a];
      }
    }
    if (tempBoard.every((cell) => cell !== "")) {
      return "draw";
    }
    return null;
  };

  const handleCellClick = (idx: number) => {
    if (board[idx] !== "" || winner || !isPlayerTurn) return;

    const nextBoard = [...board];
    nextBoard[idx] = "X"; // Player is X
    setBoard(nextBoard);

    const winStatus = checkWinner(nextBoard);
    if (winStatus) {
      handleGameEnd(winStatus);
    } else {
      setIsPlayerTurn(false);
    }
  };

  // CPU AI trigger
  useEffect(() => {
    if (!isPlayerTurn && !winner) {
      const timeout = setTimeout(() => {
        // Find empty spots
        const emptyIndices = board
          .map((cell, idx) => (cell === "" ? idx : null))
          .filter((v) => v !== null) as number[];

        if (emptyIndices.length > 0) {
          // AI picks simple random coordinate
          const randIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
          const nextBoard = [...board];
          nextBoard[randIdx] = "O"; // CPU is O
          setBoard(nextBoard);

          const winStatus = checkWinner(nextBoard);
          if (winStatus) {
            handleGameEnd(winStatus);
          } else {
            setIsPlayerTurn(true);
          }
        }
      }, 700);
      return () => clearTimeout(timeout);
    }
  }, [isPlayerTurn, board, winner]);

  const handleGameEnd = (result: string) => {
    setWinner(result);
    if (result === "X") {
      onFinish("tictactoe", 50, "win");
    } else if (result === "O") {
      onFinish("tictactoe", 10, "loss");
    } else {
      onFinish("tictactoe", 20, "draw");
    }
  };

  const restartGame = () => {
    setBoard(Array(9).fill(""));
    setWinner(null);
    setIsPlayerTurn(true);
  };

  return (
    <div className="flex flex-col items-center space-y-6 max-w-xs mx-auto">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>❌⭕</span>
          <span>TIC TAC TOE (AI)</span>
        </h2>
        <p className="text-xs text-slate-400">Claim center square coordinates first</p>
      </div>

      <div className="flex justify-between items-center w-full font-mono text-xs text-slate-400 px-4 py-2 bg-slate-950 rounded-xl border border-blue-900/10">
        <div className="flex items-center space-x-2">
          <User className="w-3.5 h-3.5 text-blue-400" />
          <span>Player (X)</span>
        </div>
        <div className="flex items-center space-x-2">
          <Computer className="w-3.5 h-3.5 text-red-400" />
          <span>CPU (O)</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 w-full bg-slate-950 p-2.5 rounded-2xl border border-blue-900/15">
        {board.map((cell, idx) => (
          <button
            key={idx}
            onClick={() => handleCellClick(idx)}
            className="h-20 rounded-xl bg-slate-900 border border-blue-950/60 flex items-center justify-center text-3xl font-display font-bold transition hover:bg-blue-950/25"
          >
            <span className={cell === "X" ? "text-blue-400" : cell === "O" ? "text-red-400" : "text-transparent"}>
              {cell || "-"}
            </span>
          </button>
        ))}
      </div>

      {winner && (
        <div className="text-center space-y-3 w-full">
          <p className="text-sm font-semibold font-mono">
            {winner === "X" && "🏆 VICTORY: You outsmarted CPU!"}
            {winner === "O" && "💀 DEFEAT: CPU claimed board."}
            {winner === "draw" && "🤝 DRAW: Balanced coordinates."}
          </p>
          <button
            onClick={restartGame}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-xl transition"
          >
            Restart Game
          </button>
        </div>
      )}
    </div>
  );
};

/* ==========================================
   6. ROCK PAPER SCISSORS VS AI
   ========================================== */
const RPSGame: React.FC<GameProps> = ({ onFinish }) => {
  const choices = [
    { name: "rock", emoji: "✊", beats: "scissors" },
    { name: "paper", emoji: "🖐️", beats: "rock" },
    { name: "scissors", emoji: "✌️", beats: "paper" }
  ];

  const [playerChoice, setPlayerChoice] = useState<any>(null);
  const [cpuChoice, setCpuChoice] = useState<any>(null);
  const [resultMsg, setResultMsg] = useState("");
  const [wins, setWins] = useState(0);

  const handleSelect = (choice: any) => {
    setPlayerChoice(choice);
    // CPU pick
    const randChoice = choices[Math.floor(Math.random() * choices.length)];
    setCpuChoice(randChoice);

    if (choice.name === randChoice.name) {
      setResultMsg("🤝 It is a draw tied matches!");
      onFinish("rps", 15, "draw");
    } else if (choice.beats === randChoice.name) {
      setResultMsg("🏆 You outplayed the compiler!");
      setWins((prev) => prev + 1);
      onFinish("rps", 50, "win");
    } else {
      setResultMsg("💀 CPU logic predicted your hand.");
      onFinish("rps", 10, "loss");
    }
  };

  const restart = () => {
    setPlayerChoice(null);
    setCpuChoice(null);
    setResultMsg("");
  };

  return (
    <div className="flex flex-col items-center space-y-6 max-w-sm mx-auto">
      <div className="text-center space-y-1">
        <h2 className="font-display font-bold text-xl text-slate-100 flex items-center justify-center space-x-2">
          <span>✊🖐️✌️</span>
          <span>ROCK PAPER SCISSORS</span>
        </h2>
        <p className="text-xs text-slate-400">Select one to challenge CPU compilations</p>
      </div>

      {!playerChoice ? (
        <div className="grid grid-cols-3 gap-4 w-full">
          {choices.map((c) => (
            <button
              key={c.name}
              onClick={() => handleSelect(c)}
              className="h-28 rounded-2xl bg-slate-950 hover:bg-slate-900 border border-blue-900/20 hover:border-blue-500/50 flex flex-col items-center justify-center space-y-3 transition transform active:scale-95"
            >
              <span className="text-3xl">{c.emoji}</span>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                {c.name}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="w-full space-y-6">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 rounded-xl bg-slate-950 border border-blue-900/10 space-y-2">
              <span className="text-4xl">{playerChoice.emoji}</span>
              <p className="text-[10px] text-slate-500 font-mono">YOUR CHOICE</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-blue-900/10 space-y-2">
              <span className="text-4xl">{cpuChoice.emoji}</span>
              <p className="text-[10px] text-slate-500 font-mono">CPU SELECTED</p>
            </div>
          </div>

          <div className="p-3 bg-blue-950/40 border border-blue-800/25 rounded-xl text-center">
            <p className="text-xs font-mono text-cyan-400 font-bold">{resultMsg}</p>
          </div>

          <button
            onClick={restart}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition"
          >
            Play Another Hand
          </button>
        </div>
      )}
    </div>
  );
};
