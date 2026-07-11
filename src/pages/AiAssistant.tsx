import React, { useState, useEffect, useRef } from "react";
import { apiRequest } from "../api.js";
import { Bot, Send, RefreshCw, Sparkles, User, HelpCircle } from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  createdAt: string;
}

export const AiAssistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const preBakedPrompts = [
    { label: "Rules of Snake Arena", text: "What are the rules of classic Snake Arena?" },
    { label: "Winning RPS Strategy", text: "What is a clever strategy to win Rock Paper Scissors?" },
    { label: "Trivia Practice", text: "Can you quiz me with a random gaming trivia question?" },
    { label: "Platform Overview", text: "What are the main capabilities of GameBotix v2.5?" }
  ];

  // Fetch previous AI chat logs on mount
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await apiRequest("/ai/logs");
        if (data && Array.isArray(data.logs)) {
          const loadedMessages: ChatMessage[] = [];
          data.logs.forEach((log: any) => {
            loadedMessages.push({
              id: `u-${log.id}`,
              sender: "user",
              text: log.message,
              createdAt: log.createdAt
            });
            loadedMessages.push({
              id: `ai-${log.id}`,
              sender: "ai",
              text: log.response,
              createdAt: log.createdAt
            });
          });
          setMessages(loadedMessages);
        }
      } catch (err) {
        console.error("Failed to load AI chat logs:", err);
      }
    };
    fetchLogs();
  }, []);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || submitting) return;

    // Append user message
    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      sender: "user",
      text: textToSend,
      createdAt: new Date().toISOString()
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setSubmitting(true);

    try {
      const data = await apiRequest("/ai/ask", {
        method: "POST",
        body: JSON.stringify({ message: textToSend }),
      });

      // Append AI response
      const aiMsg: ChatMessage = {
        id: "ai-" + Date.now(),
        sender: "ai",
        text: data.response || "No response received.",
        createdAt: new Date().toISOString()
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (e: any) {
      console.error(e);
      const errMsg: ChatMessage = {
        id: "ai-err-" + Date.now(),
        sender: "ai",
        text: `Could not connect to AI: ${e.message || "Request timed out"}`,
        createdAt: new Date().toISOString()
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="h-[80vh] flex flex-col rounded-lg overflow-hidden bg-slate-900 border border-slate-800 shadow-xl">
      {/* AI Assistant header info */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded bg-brand-cyan/10 border border-brand-cyan/20">
            <Bot className="w-5 h-5 text-brand-cyan animate-pulse" />
          </div>
          <div>
            <h3 className="font-mono font-bold text-slate-100 text-xs uppercase tracking-wider">AI Gaming Assistant</h3>
            <p className="text-[9px] text-slate-500 font-mono uppercase tracking-widest">Powered by Google Gemini AI</p>
          </div>
        </div>
        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-950 border border-slate-800">
          <Sparkles className="w-3.5 h-3.5 text-brand-cyan" />
          <span className="text-[9px] font-mono font-bold text-brand-cyan uppercase">AI Chat Help</span>
        </div>
      </div>

      {/* Messages Workspace */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-950/10">
        {messages.length === 0 ? (
          /* Empty / landing suggestions state */
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-6 py-12">
            <Bot className="w-12 h-12 text-slate-800" />
            <div className="space-y-2">
              <h4 className="font-mono font-bold uppercase tracking-wider text-slate-300">Ask the AI Assistant</h4>
              <p className="text-xs text-slate-500 font-mono leading-relaxed">
                Ask questions about game rules, get helpful tips, or play random trivia games!
              </p>
            </div>

            {/* Quick prompts grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {preBakedPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p.text)}
                  className="p-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded text-left text-xs text-slate-400 hover:border-brand-cyan/40 hover:text-brand-cyan transition font-mono uppercase text-[10px]"
                >
                  <p className="font-bold text-slate-200 mb-0.5">{p.label}</p>
                  <p className="text-[9px] opacity-75 truncate">{p.text}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Actual message bubbles list */
          <div className="space-y-4">
            {messages.map((m) => {
              const isMe = m.sender === "user";
              return (
                <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  <div className={`flex items-start space-x-3 max-w-[80%] ${isMe ? "flex-row-reverse space-x-reverse" : "flex-row"}`}>
                    <div className={`p-2 rounded shrink-0 ${isMe ? "bg-brand-cyan/10 text-brand-cyan" : "bg-slate-950 text-slate-400 border border-slate-800"}`}>
                      {isMe ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div
                      className={`p-3.5 rounded-lg text-xs space-y-1 relative transition whitespace-pre-wrap font-mono ${
                        isMe
                          ? "bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20 rounded-br-none"
                          : "bg-slate-900 text-slate-100 border border-slate-800 rounded-bl-none"
                      }`}
                    >
                      <p className="leading-relaxed break-words">{m.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}

            {submitting && (
              <div className="flex justify-start">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded bg-brand-cyan/10 text-brand-cyan">
                    <Bot className="w-4 h-4 animate-bounce" />
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-[11px] text-slate-500 font-mono flex items-center space-x-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-cyan" />
                    <span>AI is typing...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input query form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputText);
        }}
        className="p-4 border-t border-slate-800 bg-slate-900/40 flex items-center space-x-3 font-mono"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="EXECUTE RULES LOOKUP OR TACTICAL STRATEGY QUERY..."
          className="flex-1 px-4 py-2.5 bg-slate-950 text-[11px] border border-slate-800 rounded focus:outline-none focus:border-brand-cyan/60 text-slate-200 placeholder-slate-600 transition uppercase"
        />
        <button
          type="submit"
          disabled={submitting || !inputText.trim()}
          className="p-2.5 bg-brand-cyan hover:bg-brand-cyan/80 text-slate-950 font-bold rounded transition disabled:opacity-40 flex items-center justify-center shrink-0 animate-pulse"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
