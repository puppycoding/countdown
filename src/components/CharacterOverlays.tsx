import React from 'react';
import { getCharacterEmoji, Language, ScreenProjectedPlayer } from '../types/game';
import { t } from '../i18n/translations';

interface CharacterOverlaysProps {
  lang: Language;
  overlays: ScreenProjectedPlayer[];
  onAcceptPartnerHug: () => void;
}

export const CharacterOverlays: React.FC<CharacterOverlaysProps> = ({
  lang,
  overlays,
  onAcceptPartnerHug,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {overlays.map((ov) => {
        if (!ov.visible) return null;
        return (
          <div
            key={ov.playerToken}
            style={{
              transform: `translate3d(${ov.screenX}px, ${ov.screenY}px, 0) translate(-50%, -100%)`,
            }}
            className="absolute top-0 left-0 flex flex-col items-center gap-1.5 will-change-transform"
          >
            {/* Interactive Synchronized Hug Invitation Button above Partner */}
            {!ov.isSelf && ov.emote === 'hug_waiting' && (
              <button
                type="button"
                onClick={onAcceptPartnerHug}
                className="pointer-events-auto mb-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-pink-400 to-amber-300 text-slate-950 font-extrabold text-xs shadow-lg animate-bounce flex items-center gap-1"
              >
                <span>🤗</span>
                <span>{t(lang, 'emoteHug')}</span>
              </button>
            )}

            {/* Typing indicator above the sender's head (visible to both players) */}
            {ov.isTyping && !ov.speechBubble && (
              <div className="relative rounded-2xl bg-white/90 text-slate-700 px-3 py-1.5 text-xs font-semibold shadow-lg border border-sky-200 animate-pop-in flex items-center gap-1.5">
                <span>{lang === 'th' ? 'กำลังพิมพ์' : 'typing'}</span>
                <span className="flex gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:300ms]" />
                </span>
                <span className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 bg-white/90 rotate-45 border-r border-b border-sky-200" />
              </div>
            )}

            {/* Speech Bubble */}
            {ov.speechBubble && (
              <div className="relative max-w-[230px] rounded-2xl bg-white/95 text-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-xl border border-amber-200 animate-pop-in text-center break-words">
                <span>{ov.speechBubble}</span>
                <span className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-amber-200" />
              </div>
            )}

            {/* Sleepy Zzz / Fishing Bite Alert */}
            {ov.emote === 'sleep' && !ov.speechBubble && (
              <div className="text-xs font-bold text-sky-200 animate-float-slow">
                💤 Zzz...
              </div>
            )}
            {ov.activity === 'fishing' && ov.fishingPhase === 'biting' && (
              <div className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-xs font-extrabold shadow animate-bounce">
                💦 ❗
              </div>
            )}

            {/* Floating Name Tag */}
            <div
              className={`px-2.5 py-0.5 rounded-full backdrop-blur-md border text-[11px] font-bold shadow flex items-center gap-1 ${
                ov.isSelf
                  ? 'bg-sky-950/75 border-amber-300/45 text-amber-100'
                  : 'bg-pink-950/75 border-pink-300/45 text-pink-100'
              }`}
            >
              <span>{getCharacterEmoji(ov.character)}</span>
              <span>{ov.displayName}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
