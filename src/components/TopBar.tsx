import React, { useState } from 'react';
import {
  Copy,
  Check,
  Settings,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Music,
  Edit3,
} from 'lucide-react';
import {
  AudioSettings,
  ConnectionState,
  getCharacterEmoji,
  Language,
  PlayerState,
  TransportMode,
} from '../types/game';
import { t } from '../i18n/translations';

interface TopBarProps {
  lang: Language;
  onToggleLang: () => void;
  roomCode: string;
  connectionState: ConnectionState;
  transportMode: TransportMode;
  selfPlayer: PlayerState;
  partnerPlayer: PlayerState | null;
  audioSettings: AudioSettings;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onOpenSettings: () => void;
  onOpenEditName: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  onToggleLang,
  roomCode,
  connectionState,
  transportMode,
  selfPlayer,
  partnerPlayer,
  audioSettings,
  onToggleMusic,
  onToggleSfx,
  onOpenSettings,
  onOpenEditName,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const isConnected = connectionState === 'connected';

  return (
    <header className="w-full pointer-events-none px-2.5 pt-2.5 sm:px-4 sm:pt-4 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
      {/* Left: Room Code + Invite Link + Connection */}
      <div className="pointer-events-auto flex items-center gap-2 bg-[#0d1b3a]/80 backdrop-blur-md border border-sky-200/20 rounded-full px-3 py-1.5 shadow-lg">
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            isConnected
              ? 'bg-emerald-400/20 text-emerald-200'
              : 'bg-amber-400/20 text-amber-200'
          }`}
          title={
            transportMode === 'supabase'
              ? t(lang, 'supabaseLiveBadge')
              : t(lang, 'localPreviewBadge')
          }
        >
          {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
          <span className="hidden sm:inline">
            {isConnected ? t(lang, 'statusConnected') : t(lang, 'statusReconnecting')}
          </span>
          {transportMode === 'local-preview' && (
            <span className="text-[10px] text-amber-300 ml-0.5">(Local)</span>
          )}
        </span>

        <div className="text-xs font-bold text-sky-100">
          <span className="text-sky-300/75 mr-1">{t(lang, 'roomLabel')}:</span>
          <span className="tracking-wider text-amber-200">{roomCode}</span>
        </div>

        <button
          type="button"
          onClick={handleCopyInvite}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 text-[11px] font-bold transition active:scale-95"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? '♥' : t(lang, 'copyInviteBtn')}</span>
        </button>
      </div>

      {/* Center/Right: Both Players + Quick Controls */}
      <div className="pointer-events-auto flex items-center gap-2 ml-auto">
        {/* Couple Roster Pill */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex items-center gap-2 bg-[#0d1b3a]/80 backdrop-blur-md border border-sky-200/20 rounded-full px-3 py-1.5 shadow-lg text-xs"
        >
          {/* Self (clickable to rename!) */}
          <button
            type="button"
            onClick={onOpenEditName}
            title={t(lang, 'editNameTooltip')}
            className="group flex items-center gap-1.5 hover:bg-white/10 rounded-full px-1.5 py-0.5 -mx-1.5 -my-0.5 transition"
          >
            <span>{getCharacterEmoji(selfPlayer.character)}</span>
            <span className="font-bold text-white group-hover:text-amber-200 max-w-[82px] sm:max-w-[120px] truncate transition">
              {selfPlayer.displayName}
            </span>
            <Edit3 className="w-3 h-3 text-sky-300/70 group-hover:text-amber-200 transition" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </button>

          <span className="text-pink-300 text-xs">♥</span>

          {/* Partner */}
          {partnerPlayer ? (
            <div className="flex items-center gap-1.5">
              <span>{getCharacterEmoji(partnerPlayer.character)}</span>
              <span
                className={`font-bold max-w-[82px] sm:max-w-[120px] truncate ${
                  partnerPlayer.isOnline ? 'text-amber-100' : 'text-slate-400'
                }`}
              >
                {partnerPlayer.displayName}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  partnerPlayer.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
                title={
                  partnerPlayer.isOnline
                    ? t(lang, 'partnerOnline')
                    : t(lang, 'partnerOffline')
                }
              />
            </div>
          ) : (
            <span className="text-sky-200/70 text-[11px] italic max-w-[115px] sm:max-w-none truncate">
              {t(lang, 'waitingPartner')}
            </span>
          )}
        </div>

        {/* Audio & Settings Buttons */}
        <div className="flex items-center gap-1.5 bg-[#0d1b3a]/80 backdrop-blur-md border border-sky-200/20 rounded-full p-1 shadow-lg">
          <button
            type="button"
            onClick={onToggleMusic}
            title={t(lang, 'musicLabel')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              audioSettings.musicEnabled
                ? 'bg-amber-300 text-slate-950'
                : 'text-sky-200 hover:bg-white/10'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            title={t(lang, 'sfxLabel')}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              audioSettings.sfxEnabled
                ? 'bg-sky-400/25 text-sky-100'
                : 'text-slate-400 hover:bg-white/10'
            }`}
          >
            {audioSettings.sfxEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="px-2 h-8 rounded-full text-[11px] font-bold text-amber-200 hover:bg-white/10 transition"
          >
            {lang.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title={t(lang, 'settingsTitle')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-sky-100 hover:bg-white/15 transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
