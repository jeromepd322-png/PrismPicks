import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Send, X } from 'lucide-react';
import { MEDIA_CATALOG } from '../data/catalog';
import { generateRexyResponse } from '../engine/rexyAssistant';
import { MediaItem, MediaStatsRecord } from '../types/media';

interface ChatMessage {
  id: string;
  sender: 'rexy' | 'user';
  text: string;
  matchedItemId?: string;
}

interface RexyChatbotProps {
  statsMap: Record<string, MediaStatsRecord>;
  onOpenItem: (item: MediaItem) => void;
}

/**
 * Custom small T-Rex mascot illustration for Rexy in Blue, Yellow, and White.
 */
const RexyTRexSvg: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Yellow back dorsal spikes */}
    <path d="M22 14L17 10L20 18Z" fill="#FBBC04" />
    <path d="M18 22L12 19L16 27Z" fill="#FBBC04" />
    <path d="M15 31L9 29L14 36Z" fill="#FBBC04" />
    {/* Tail & Body */}
    <path
      d="M10 43C15 43 18 39 20 34C21 26 24 14 34 11C42 9 52 12 54 19C55 24 51 27 45 27H40C38 27 37 29 38 31C41 35 41 42 36 47L38 54H31L29 48H24L22 54H16L18 47C13 47 9 45 10 43Z"
      fill="#1A73E8"
      stroke="#0B57D0"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* White belly highlight */}
    <path
      d="M34 29C37 33 37 40 32 45H25C25 39 27 33 34 29Z"
      fill="#FFFFFF"
      fillOpacity="0.92"
    />
    {/* Cute tiny T-Rex arm */}
    <path
      d="M38 33H44L43 36"
      stroke="#FBBC04"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Friendly eye & smile */}
    <circle cx="42" cy="17" r="3.2" fill="#FFFFFF" />
    <circle cx="43" cy="17" r="1.6" fill="#0F172A" />
    <path d="M44 23C47 23 50 22 52 20.5" stroke="#FBBC04" strokeWidth="2" strokeLinecap="round" />
    {/* Tiny tooth */}
    <path d="M48 22.5L49 25L50.5 22" fill="#FFFFFF" />
  </svg>
);

const STARTER_PROMPTS = [
  'RRR release date & next part',
  'Where to watch Impetigore?',
  'Related movies & songs for Interstellar',
  'Who acts in 3 Idiots?',
  'Show Hindi or Indonesian Netflix movies',
];

export const RexyChatbot: React.FC<RexyChatbotProps> = ({ statsMap, onOpenItem }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'rexy-welcome',
      sender: 'rexy',
      text: "Rawr! I'm Rexy, your offline T-Rex guide (no API key needed!). Ask me about any movie or song's streaming avenue, release date, next part/sequel, actors, related picks, or app features.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const reply = generateRexyResponse(trimmed, statsMap);
    const rexyMsg: ChatMessage = {
      id: `rexy-${Date.now() + 1}`,
      sender: 'rexy',
      text: reply.text,
      matchedItemId: reply.matchedItemId,
    };

    setMessages((prev) => [...prev, userMsg, rexyMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Rexy Offline AI Chatbot"
          className="w-[calc(100vw-2rem)] sm:w-96 rounded-2xl border border-[#BFDBFE] bg-white shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
        >
          {/* Rexy Chat Header */}
          <div className="flex items-center justify-between gap-3 bg-[#1A73E8] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                <RexyTRexSvg className="w-8 h-8" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold leading-tight truncate">
                  Rexy · Small T-Rex Guide
                </h2>
                <p className="text-[11px] text-[#FEF7E0] truncate">
                  Text-only Offline AI · No API key needed
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Rexy chat"
              className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFF] min-h-[240px]"
          >
            {messages.map((msg) => {
              const matchedItem = msg.matchedItemId
                ? MEDIA_CATALOG.find((m) => m.id === msg.matchedItemId)
                : undefined;

              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      msg.sender === 'user'
                        ? 'bg-[#1A73E8] text-white rounded-br-sm'
                        : 'bg-white border border-[#BFDBFE] text-[#0F172A] rounded-bl-sm shadow-xs'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {matchedItem && msg.sender === 'rexy' && (
                      <button
                        type="button"
                        onClick={() => onOpenItem(matchedItem)}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#FEF7E0] border border-[#FBBC04] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] hover:bg-[#FDE68A] transition-colors cursor-pointer"
                      >
                        <span>Open {matchedItem.title}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Starter Prompt Buttons */}
          <div className="border-t border-[#E2E8F0] bg-white px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1A73E8] hover:bg-[#DBEAFE] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Text Input */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#E2E8F0] bg-white p-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Rexy about release date, avenue, sequel..."
              aria-label="Ask Rexy a question"
              className="flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFF] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1A73E8] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message to Rexy"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FBBC04] text-[#0F172A] hover:bg-[#F9AB00] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Rexy T-Rex Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Minimize Rexy chatbot' : 'Chat with Rexy offline T-Rex assistant'}
        className="group flex items-center gap-2.5 rounded-2xl border-2 border-[#FBBC04] bg-white px-3.5 py-2 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF]">
          <RexyTRexSvg className="w-8 h-8" />
        </div>
        <div className="text-left pr-1">
          <div className="font-display text-xs font-bold text-[#0F172A]">Ask Rexy</div>
          <div className="text-[10px] font-semibold text-[#1A73E8]">Offline T-Rex AI</div>
        </div>
      </button>
    </div>
  );
};
