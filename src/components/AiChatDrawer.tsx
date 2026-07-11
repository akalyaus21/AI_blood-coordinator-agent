import React, { useState, useRef, useEffect } from "react";
import { MessageSquareCode, Send, X, Bot, Sparkles, User, BrainCircuit } from "lucide-react";
import { ChatMessage } from "../types";

interface AiChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  role: "admin" | "hospital" | "donor";
  userId: string;
}

export default function AiChatDrawer({ isOpen, onClose, role, userId }: AiChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggested Prompts based on user role
  const suggestions = {
    hospital: [
      "Need O+ blood urgently. Find nearby donors.",
      "How many donors are available right now?",
      "Schedule donation drive for next week."
    ],
    donor: [
      "Any nearby urgent requests?",
      "When am I eligible to donate again?",
      "How does compatibility matching work?"
    ],
    admin: [
      "Summarize current emergency blood queues.",
      "Show hospital performance statistics.",
      "Which blood groups are running low?"
    ]
  };

  // Pre-populate with greeting
  useEffect(() => {
    if (messages.length === 0) {
      let welcomeText = "";
      if (role === "hospital") {
        welcomeText = "Greetings, Doctor. I am the AI Blood Donation Coordinator. Ask me to scan for compatible blood groups, schedule a donation drive, or retrieve real-time matching statistics across Tamil Nadu.";
      } else if (role === "donor") {
        welcomeText = "Hello, Volunteer! I'm here to help check your donation eligibility date, find nearby emergency drives, or guide you on how your O/A/B/AB blood type can save lives.";
      } else {
        welcomeText = "System Console Online. Ready to generate operational reports, review network performance, or analyze the Tamil Nadu donor-recipient matching registry.";
      }

      setMessages([
        {
          id: "welcome",
          sender: "ai",
          text: welcomeText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [role, messages.length]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      // Package message history
      const historyPayload = [...messages, userMsg].map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          userId,
          messages: historyPayload
        })
      });

      const data = await response.json();
      
      setMessages(prev => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          sender: "ai",
          text: data.text || "I am processing the data. Please check connection.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          sender: "ai",
          text: "I am having difficulty communicating with my coordinator core. Local database reports healthy state. Please try again.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 glass-panel border-l border-slate-200/80 dark:border-zinc-800/80 shadow-2xl z-50 flex flex-col animate-slide-in transition-colors duration-300">
      {/* Header */}
      <div className="p-4 border-b border-slate-200/50 dark:border-zinc-800/50 flex items-center justify-between bg-red-600 text-white rounded-tl-2xl">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-red-100 animate-pulse" />
          <div>
            <h3 className="font-display font-bold text-sm tracking-wide">AI Assistant Coordinator</h3>
            <span className="text-[10px] text-red-200 uppercase font-mono">Gemini 3.5 Core Connected</span>
          </div>
        </div>
        <button
          id="chat-close-btn"
          onClick={onClose}
          className="p-1.5 hover:bg-red-700/80 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-zinc-950/30">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-2.5 ${m.sender === "user" ? "flex-row-reverse" : ""}`}>
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              m.sender === "user" 
                ? "bg-slate-200 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200" 
                : "bg-red-600 text-white"
            }`}>
              {m.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble */}
            <div className="max-w-[75%] space-y-1">
              <div className={`p-3 rounded-2xl text-sm leading-relaxed ${
                m.sender === "user"
                  ? "bg-red-600 text-white shadow-md shadow-red-500/10 rounded-tr-none"
                  : "bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 border border-slate-200/50 dark:border-zinc-800/50 shadow-sm rounded-tl-none"
              }`}>
                {m.text}
              </div>
              <span className={`text-[10px] text-slate-400 font-mono block ${m.sender === "user" ? "text-right" : ""}`}>
                {m.timestamp}
              </span>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 animate-bounce" />
            </div>
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-3 rounded-2xl rounded-tl-none text-xs text-slate-400 font-mono flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-red-500 animate-spin" />
              <span>Coordinator reasoning in progress...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Prompts */}
      <div className="p-3 bg-slate-50/80 dark:bg-zinc-900/40 border-t border-slate-200/50 dark:border-zinc-800/50">
        <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-red-500" />
          <span>Quick Ask Suggestion</span>
        </p>
        <div className="flex flex-col gap-1.5">
          {suggestions[role].map((prompt, index) => (
            <button
              key={index}
              onClick={() => handleSend(prompt)}
              className="text-left text-xs p-2 bg-white dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/20 border border-slate-200/80 dark:border-zinc-800/80 rounded-xl text-slate-700 dark:text-zinc-300 font-medium hover:border-red-300 dark:hover:border-red-900 transition-all shadow-sm truncate"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Chat input form */}
      <div className="p-3 bg-white dark:bg-zinc-900 border-t border-slate-200/80 dark:border-zinc-800/80 rounded-br-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex gap-2"
        >
          <input
            id="chat-input"
            type="text"
            placeholder="Type coordinator query..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            className="flex-1 px-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 dark:text-white"
          />
          <button
            id="chat-send-btn"
            type="submit"
            disabled={!input.trim() || sending}
            className="p-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl shadow-md shadow-red-500/10 transition-all active:scale-95 flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
