import React, { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { ChatMessage, getCharacterEmoji, Language } from '../types/game';
import { t } from '../i18n/translations';
import { useTypingIndicator } from './useTypingIndicator';

interface ChatPanelProps {
  lang: Language;
  selfToken: string;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onTypingChange?: (typing: boolean) => void;
  onClose: () => void;
}

const QUICK_EMOJIS = ['♥', '🥰', '❄️', '🎆', '🤗', '🍡', '🐰', '🐱', '🌟'];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  lang,
  selfToken,
  messages,
  onSendMessage,
  onTypingChange,
  onClose,
}) => {
  const [input, setInput] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);
  useTypingIndicator(input, onTypingChange);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput('');
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed bottom-22 sm:bottom-24 right-3 sm:right-6 z-30 w-[92vw] sm:w-88 max-h-[62vh] flex flex-col rounded-3xl bg-[#0e1b3d]/92 backdrop-blur-xl border border-sky-200/25 shadow-2xl animate-pop-in overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/5">
        <span className="text-sm font-bold text-amber-200">
          {t(lang, 'chatTitle')}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-sky-200 hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 cozy-scroll min-h-[190px]">
        {messages.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-center text-xs text-sky-200/60 px-6">
            {t(lang, 'chatEmpty')}
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderToken === selfToken;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1 text-[10px] text-sky-200/70 mb-0.5 px-1">
                  <span>{getCharacterEmoji(m.senderCharacter)}</span>
                  <span className="font-semibold">{m.senderName}</span>
                  <span>•</span>
                  <span>{formatTime(m.createdAt)}</span>
                </div>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm break-words shadow ${
                    m.kind === 'gift'
                      ? 'bg-gradient-to-r from-pink-500/35 to-amber-400/35 border border-amber-300/40 text-amber-100'
                      : isMe
                      ? 'bg-amber-300 text-slate-950 font-medium rounded-br-sm'
                      : 'bg-sky-400/20 border border-sky-200/20 text-white rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Emoji Quick Strip */}
      <div className="px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto border-t border-white/5 bg-slate-950/30">
        {QUICK_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => setInput((prev) => prev + em)}
            className="px-2 py-0.5 rounded-lg hover:bg-white/15 text-sm transition shrink-0"
          >
            {em}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 flex items-center gap-2 border-t border-white/10 bg-slate-950/50"
      >
        <input
          type="text"
          maxLength={240}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t(lang, 'chatPlaceholder')}
          className="flex-1 rounded-full bg-white/10 border border-sky-200/20 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
        />
        <button
          type="submit"
          className="w-9 h-9 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 flex items-center justify-center shrink-0 transition active:scale-95"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
