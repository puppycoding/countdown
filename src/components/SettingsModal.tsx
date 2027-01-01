import React, { useState } from 'react';
import {
  X,
  Database,
  PartyPopper,
  LogOut,
  Volume2,
  Music,
  Globe,
  RotateCcw,
  Edit3,
} from 'lucide-react';
import { AudioSettings, Language, TransportMode } from '../types/game';
import { t } from '../i18n/translations';
import {
  clearRuntimeSupabaseConfig,
  getSupabaseConfigInfo,
  saveRuntimeSupabaseConfig,
} from '../supabase/supabaseClient';

interface SettingsModalProps {
  lang: Language;
  onToggleLang: () => void;
  audioSettings: AudioSettings;
  onUpdateAudio: (partial: Partial<AudioSettings>) => void;
  isDevPreviewActive: boolean;
  onStartDevPreview: () => void;
  onStopDevPreview: () => void;
  transportMode: TransportMode;
  onOpenSupabaseGuide: () => void;
  inRoom: boolean;
  onOpenEditName: () => void;
  onOpenEditCelebration: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  lang,
  onToggleLang,
  audioSettings,
  onUpdateAudio,
  isDevPreviewActive,
  onStartDevPreview,
  onStopDevPreview,
  transportMode,
  onOpenSupabaseGuide,
  inRoom,
  onOpenEditName,
  onOpenEditCelebration,
  onLeaveRoom,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-[#101e42] border border-sky-200/25 p-5 sm:p-6 shadow-2xl animate-pop-in max-h-[88vh] overflow-y-auto cozy-scroll">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-amber-200">
            {t(lang, 'settingsTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-sky-200 hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Language */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-950/45 p-3.5 border border-white/10">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
              <Globe className="w-4 h-4 text-sky-300" />
              <span>{t(lang, 'languageLabel')}</span>
            </div>
            <button
              type="button"
              onClick={onToggleLang}
              className="px-3.5 py-1.5 rounded-xl bg-amber-300 text-slate-950 font-bold text-xs"
            >
              {lang === 'th' ? 'ไทย (สลับเป็น EN)' : 'English (Switch to ไทย)'}
            </button>
          </div>

          {/* Sound & Music Controls */}
          <div className="rounded-2xl bg-slate-950/45 p-3.5 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                <Music className="w-4 h-4 text-amber-300" />
                <span>{t(lang, 'musicLabel')}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateAudio({ musicEnabled: !audioSettings.musicEnabled })
                }
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  audioSettings.musicEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {audioSettings.musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-sky-200/75 mb-1">
                <span>{t(lang, 'musicVolLabel')}</span>
                <span>{Math.round(audioSettings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioSettings.musicVolume}
                onChange={(e) =>
                  onUpdateAudio({ musicVolume: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-300"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                <Volume2 className="w-4 h-4 text-sky-300" />
                <span>{t(lang, 'sfxLabel')}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateAudio({ sfxEnabled: !audioSettings.sfxEnabled })
                }
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  audioSettings.sfxEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {audioSettings.sfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-sky-200/75 mb-1">
                <span>{t(lang, 'sfxVolLabel')}</span>
                <span>{Math.round(audioSettings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioSettings.sfxVolume}
                onChange={(e) =>
                  onUpdateAudio({ sfxVolume: parseFloat(e.target.value) })
                }
                className="w-full accent-sky-300"
              />
            </div>
          </div>

          {/* In-Room Quick Customization Buttons */}
          {inRoom && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditName();
                }}
                className="w-full py-2.5 px-3.5 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-300/35 text-sky-100 font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <Edit3 className="w-4 h-4 text-amber-300" />
                <span>{t(lang, 'editNameBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditCelebration();
                }}
                className="w-full py-2.5 px-3.5 rounded-2xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-300/35 text-pink-100 font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <Edit3 className="w-4 h-4 text-amber-300" />
                <span>{t(lang, 'editCelebrationBtn')}</span>
              </button>
            </div>
          )}

          {/* Supabase Backend Setup */}
          <div className="rounded-2xl bg-slate-950/45 p-3.5 border border-white/10 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-200">
              <Database className="w-4 h-4 text-amber-300" />
              <span>
                {transportMode === 'supabase'
                  ? t(lang, 'supabaseLiveBadge')
                  : t(lang, 'localPreviewBadge')}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenSupabaseGuide}
              className="w-full py-2 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/30 text-xs font-bold text-sky-100 transition"
            >
              {t(lang, 'setupSupabaseBtn')}
            </button>
          </div>

          {/* Developer-only Test Mode for New Year 2027 Transition */}
          <div className="rounded-2xl bg-gradient-to-br from-purple-900/35 to-pink-900/25 p-3.5 border border-pink-300/25 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-pink-200">
              <PartyPopper className="w-4 h-4 text-amber-300" />
              <span>{t(lang, 'devModeSection')}</span>
            </div>
            <p className="text-[11px] text-sky-100/80 leading-relaxed">
              {t(lang, 'devModeDesc')}
            </p>
            {!isDevPreviewActive ? (
              <button
                type="button"
                onClick={() => {
                  onStartDevPreview();
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-pink-300 text-slate-950 font-extrabold text-xs shadow hover:brightness-105 transition"
              >
                {t(lang, 'startDevPreviewBtn')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onStopDevPreview();
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t(lang, 'resetDevPreviewBtn')}</span>
              </button>
            )}
          </div>

          {inRoom && (
            <button
              type="button"
              onClick={() => {
                onLeaveRoom();
                onClose();
              }}
              className="w-full py-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>{t(lang, 'leaveRoomBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// SUPABASE CROSS-DEVICE SETUP GUIDE & RUNTIME CREDENTIAL MODAL
// ============================================================================
export const SupabaseSetupModal: React.FC<{
  lang: Language;
  onConfigChanged: () => void;
  onClose: () => void;
}> = ({ lang, onConfigChanged, onClose }) => {
  const info = getSupabaseConfigInfo();
  const [url, setUrl] = useState(info.source === 'runtime' ? info.url : '');
  const [anonKey, setAnonKey] = useState(
    info.source === 'runtime' ? info.anonKey : ''
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) return;
    saveRuntimeSupabaseConfig(url, anonKey);
    onConfigChanged();
    onClose();
  };

  const handleClear = () => {
    clearRuntimeSupabaseConfig();
    onConfigChanged();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl bg-[#0e1b3d] border border-sky-200/30 p-5 sm:p-6 shadow-2xl animate-pop-in max-h-[90vh] overflow-y-auto cozy-scroll">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base sm:text-lg font-bold text-amber-200 flex items-center gap-2">
            <Database className="w-5 h-5" />
            <span>{t(lang, 'supabaseGuideTitle')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-sky-200 hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-sky-200/85 mb-4 leading-relaxed">
          {t(lang, 'supabaseGuideSubtitle')}
        </p>

        <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-3.5 text-xs text-sky-100 space-y-2 mb-4">
          <div className="font-bold text-amber-200">
            {lang === 'th' ? 'ขั้นตอนการตั้งค่า (3 นาที):' : 'Quick 3-Step Setup:'}
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-sky-100/90">
            <li>
              {lang === 'th'
                ? 'สร้างโปรเจกต์ฟรีที่ supabase.com แล้วเปิด SQL Editor รันไฟล์ supabase/migrations/20261231000000_our_little_countdown.sql'
                : 'Create a free project on supabase.com and run supabase/migrations/20261231000000_our_little_countdown.sql in the SQL Editor.'}
            </li>
            <li>
              {lang === 'th'
                ? 'คัดลอก Project URL และ anon public key จากหน้า Project Settings → API'
                : 'Copy your Project URL and anon public key from Project Settings → API.'}
            </li>
            <li>
              {lang === 'th'
                ? 'ใส่ไว้ในไฟล์ .env (VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY) หรือวางด้านล่างเพื่อเชื่อมต่อทันที!'
                : 'Set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env — or paste them below to connect immediately!'}
            </li>
          </ol>
        </div>

        {info.source === 'env' ? (
          <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 p-3.5 text-xs text-emerald-100">
            ✅{' '}
            {lang === 'th'
              ? 'ตรวจพบค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY จากไฟล์ .env เรียบร้อยแล้ว!'
              : 'Configured via .env environment variables!'}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-sky-200 mb-1">
                {t(lang, 'supabaseUrlLabel')}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://xxxxxxxxxxxx.supabase.co"
                className="w-full rounded-2xl bg-slate-950/70 border border-sky-200/25 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-sky-200 mb-1">
                {t(lang, 'supabaseKeyLabel')}
              </label>
              <input
                type="password"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full rounded-2xl bg-slate-950/70 border border-sky-200/25 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-extrabold text-xs transition"
            >
              {t(lang, 'saveSupabaseRuntimeBtn')}
            </button>

            {info.source === 'runtime' && (
              <button
                type="button"
                onClick={handleClear}
                className="w-full py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-xs text-rose-200 font-semibold transition"
              >
                {t(lang, 'clearSupabaseRuntimeBtn')}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
