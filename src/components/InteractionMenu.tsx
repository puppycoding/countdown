import React from 'react';
import { X } from 'lucide-react';
import { EmoteType, Language } from '../types/game';
import { t } from '../i18n/translations';

interface InteractionMenuProps {
  lang: Language;
  partnerWaitingHug: boolean;
  onSelectEmote: (emote: EmoteType) => void;
  onTakePhoto: () => void;
  onClose: () => void;
}

export const InteractionMenu: React.FC<InteractionMenuProps> = ({
  lang,
  partnerWaitingHug,
  onSelectEmote,
  onTakePhoto,
  onClose,
}) => {
  const actions: {
    id: string;
    label: string;
    highlight?: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'wave',
      label: t(lang, 'emoteWave'),
      onClick: () => onSelectEmote('wave'),
    },
    {
      id: 'dance',
      label: t(lang, 'emoteDance'),
      onClick: () => onSelectEmote('dance'),
    },
    {
      id: 'hug',
      label: t(lang, 'emoteHug'),
      highlight: partnerWaitingHug,
      onClick: () => onSelectEmote('hug_waiting'),
    },
    {
      id: 'hold_hands',
      label: t(lang, 'emoteHoldHands'),
      onClick: () => onSelectEmote('hold_hands'),
    },
    {
      id: 'kiss',
      label: t(lang, 'emoteKiss'),
      onClick: () => onSelectEmote('kiss'),
    },
    {
      id: 'jump',
      label: t(lang, 'emoteJump'),
      onClick: () => onSelectEmote('jump'),
    },
    {
      id: 'sit',
      label: t(lang, 'emoteSit'),
      onClick: () => onSelectEmote('sit'),
    },
    {
      id: 'sleep',
      label: t(lang, 'emoteSleep'),
      onClick: () => onSelectEmote('sleep'),
    },
    {
      id: 'photo',
      label: t(lang, 'emotePhoto'),
      onClick: onTakePhoto,
    },
  ];

  return (
    <div className="fixed bottom-22 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-md rounded-3xl bg-[#101e42]/92 backdrop-blur-xl border border-sky-200/25 p-4 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-amber-200">
          {t(lang, 'interactionsTitle')}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-sky-200 hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {actions.map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={() => {
              act.onClick();
              onClose();
            }}
            className={`px-2.5 py-2.5 rounded-2xl text-xs font-bold text-center transition active:scale-95 border ${
              act.highlight
                ? 'bg-gradient-to-r from-pink-400 to-amber-300 text-slate-950 border-amber-200 animate-pulse'
                : 'bg-sky-400/12 hover:bg-amber-300/25 text-sky-50 border-sky-200/15 hover:border-amber-200/40'
            }`}
          >
            {act.label}
          </button>
        ))}
      </div>
    </div>
  );
};
