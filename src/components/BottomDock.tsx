import React from 'react';
import {
  Snowflake,
  Gift,
  MessageSquareHeart,
  Flame,
  Smile,
  MessageCircle,
} from 'lucide-react';
import { Language } from '../types/game';
import { t } from '../i18n/translations';

export type ActivePanelType =
  | 'none'
  | 'activities'
  | 'gift'
  | 'bubble'
  | 'interactions'
  | 'chat';

interface BottomDockProps {
  lang: Language;
  activePanel: ActivePanelType;
  unreadChatCount: number;
  isAtCampfire: boolean;
  onTogglePanel: (panel: ActivePanelType) => void;
  onQuickCampfire: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  lang,
  activePanel,
  unreadChatCount,
  isAtCampfire,
  onTogglePanel,
  onQuickCampfire,
}) => {
  const buttons: {
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    accent: 'yellow' | 'blue';
    badge?: number;
    onClick: () => void;
  }[] = [
    {
      id: 'activities',
      label: t(lang, 'dockActivities'),
      icon: <Snowflake className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: activePanel === 'activities',
      accent: 'yellow',
      onClick: () =>
        onTogglePanel(activePanel === 'activities' ? 'none' : 'activities'),
    },
    {
      id: 'campfire',
      label: t(lang, 'dockCampfire'),
      icon: <Flame className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: isAtCampfire,
      accent: 'yellow',
      onClick: onQuickCampfire,
    },
    {
      id: 'interact',
      label: t(lang, 'dockInteract'),
      icon: <Smile className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: activePanel === 'interactions',
      accent: 'blue',
      onClick: () =>
        onTogglePanel(activePanel === 'interactions' ? 'none' : 'interactions'),
    },
    {
      id: 'gift',
      label: t(lang, 'dockGift'),
      icon: <Gift className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: activePanel === 'gift',
      accent: 'yellow',
      onClick: () => onTogglePanel(activePanel === 'gift' ? 'none' : 'gift'),
    },
    {
      id: 'message',
      label: t(lang, 'dockMessage'),
      icon: <MessageSquareHeart className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: activePanel === 'bubble',
      accent: 'blue',
      onClick: () =>
        onTogglePanel(activePanel === 'bubble' ? 'none' : 'bubble'),
    },
    {
      id: 'chat',
      label: t(lang, 'dockChat'),
      icon: <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
      active: activePanel === 'chat',
      accent: 'blue',
      badge: unreadChatCount,
      onClick: () => onTogglePanel(activePanel === 'chat' ? 'none' : 'chat'),
    },
  ];

  return (
    <nav className="fixed bottom-2.5 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[calc(100vw-16px)] max-w-[420px] sm:w-auto sm:max-w-[96vw]">
      <div className="grid grid-cols-6 sm:flex items-center gap-1 sm:gap-2.5 px-1.5 sm:px-2.5 py-1.5 sm:py-2 rounded-3xl sm:rounded-full bg-[#0d1b3a]/85 backdrop-blur-xl border border-sky-200/25 shadow-2xl">
        {buttons.map((btn) => {
          const baseColor = btn.active
            ? btn.accent === 'yellow'
              ? 'bg-amber-300 text-slate-950 shadow-md shadow-amber-300/30'
              : 'bg-sky-300 text-slate-950 shadow-md shadow-sky-300/30'
            : btn.accent === 'yellow'
            ? 'bg-amber-300/15 hover:bg-amber-300/30 text-amber-100 border border-amber-200/20'
            : 'bg-sky-400/15 hover:bg-sky-400/30 text-sky-100 border border-sky-200/20';

          return (
            <button
              key={btn.id}
              type="button"
              onClick={btn.onClick}
              className={`relative min-w-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-4 py-1.5 sm:py-2 rounded-2xl sm:rounded-full text-[9.5px] sm:text-xs font-bold transition-all active:scale-95 ${baseColor}`}
            >
              {btn.icon}
              <span className="w-full sm:w-auto text-center truncate sm:whitespace-nowrap leading-tight">
                {btn.label}
              </span>
              {btn.badge !== undefined && btn.badge > 0 && (
                <span className="absolute -top-1 right-0.5 sm:-right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow animate-bounce">
                  {btn.badge > 9 ? '9+' : btn.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
