"use client";

import { useState, useEffect, useRef } from "react";
import { Message, SYSTEM_PROMPT, INITIAL_MESSAGES } from "@/lib/data";
import ChatBubble from "@/lib/components/ChatBubble";
import TypingIndicator from "@/lib/components/TypingIndicator";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([...INITIAL_MESSAGES]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [puterReady, setPuterReady] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://js.puter.com/v2/";
    script.onload = () => setPuterReady(true);
    script.onerror = () => setPuterReady(false);
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    const userMsg: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const messageHistory = messages
        .concat(userMsg)
        .map((m) => ({ role: m.role, content: m.content }));

      let replyText = "";
      if (puterReady && (window as any).puter?.ai?.chat) {
        const reply = await (window as any).puter.ai.chat(text, {
          system: SYSTEM_PROMPT,
          model: "gpt-3.5-turbo",
        });
        replyText = reply?.message?.content ?? reply?.toString?.() ?? "";
      } else {
        // fallback to llm7 if puter not ready
        const res = await fetch("https://api.llm7.io/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "gpt-3.5-turbo",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              ...messageHistory,
            ],
          }),
        });
        const data = await res.json();
        replyText = data.choices?.[0]?.message?.content ?? "";
      }

      if (!replyText) throw new Error("Empty response");
      const botMsg: Message = { role: "assistant", content: replyText };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const fallbackMsg: Message = {
        role: "assistant",
        content: "Hmm, I'm having trouble connecting right now. Could you try again?",
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([...INITIAL_MESSAGES]);
    setInput("");
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center gap-3 px-5 py-4 border-b border-gray-200 bg-indigo-50">
        <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-lg">
          S
        </div>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-gray-900">StudyMate</h1>
          <p className="text-xs text-gray-500">Your study buddy for college courses</p>
        </div>
        <button
          onClick={clearChat}
          className="text-xs text-gray-500 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-50"
          title="Clear conversation"
        >
          Clear
        </button>
      </header>

      {/* Messages container */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {messages.map((msg, i) => (
          <ChatBubble key={i} message={msg} />
        ))}
        {isLoading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-3">
        <div className="flex gap-2 items-center">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            disabled={isLoading}
            className="flex-1 border border-gray-300 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="flex-shrink-0 bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 text-white rounded-full w-10 h-10 flex items-center justify-center transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
// good enough
