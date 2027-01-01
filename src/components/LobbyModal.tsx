import React, { useState } from 'react';
import { Copy, Check, Snowflake, Database, Globe, Users, ArrowRight } from 'lucide-react';
import { CharacterType, Language, TransportMode } from '../types/game';
import { t } from '../i18n/translations';

interface LobbyModalProps {
  lang: Language;
  onToggleLang: () => void;
  initialInviteCode: string;
  transportMode: TransportMode;
  onOpenSupabaseSetup: () => void;
  onJoinOrCreate: (params: {
    mode: 'create' | 'join';
    roomCode: string;
    displayName: string;
    character: CharacterType;
  }) => Promise<void>;
}

export const PlushAvatarSVG: React.FC<{ character: CharacterType; size?: number }> = ({
  character,
  size = 64,
}) => {
  if (character === 'bunny') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <circle cx="40" cy="44" r="32" fill="#1e293b" fillOpacity="0.35" />
        {/* Long bunny ears */}
        <rect x="24" y="8" width="11" height="28" rx="5.5" transform="rotate(-8 24 8)" fill="#f8fafc" />
        <rect x="26.8" y="12" width="5.5" height="20" rx="2.75" transform="rotate(-8 26.8 12)" fill="#f9a8d4" />
        <rect x="45" y="7" width="11" height="28" rx="5.5" transform="rotate(8 45 7)" fill="#f8fafc" />
        <rect x="47.5" y="11" width="5.5" height="20" rx="2.75" transform="rotate(8 47.5 11)" fill="#f9a8d4" />
        {/* Plush head */}
        <ellipse cx="40" cy="47" rx="22" ry="19" fill="#ffffff" />
        {/* Blush */}
        <circle cx="26" cy="50" r="3.8" fill="#fb7185" fillOpacity="0.55" />
        <circle cx="54" cy="50" r="3.8" fill="#fb7185" fillOpacity="0.55" />
        {/* Eyes */}
        <circle cx="32" cy="45" r="3.1" fill="#1e1b2e" />
        <circle cx="33" cy="43.8" r="1.1" fill="#ffffff" />
        <circle cx="48" cy="45" r="3.1" fill="#1e1b2e" />
        <circle cx="49" cy="43.8" r="1.1" fill="#ffffff" />
        {/* Cute nose */}
        <ellipse cx="40" cy="48.5" rx="2.4" ry="1.7" fill="#f472b6" />
        {/* Pink cozy scarf */}
        <rect x="23" y="61" width="34" height="9" rx="4.5" fill="#f472b6" />
        <rect x="45" y="64" width="8" height="12" rx="4" fill="#ec4899" />
      </svg>
    );
  }

  if (character === 'cat') {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <circle cx="40" cy="44" r="32" fill="#1e293b" fillOpacity="0.35" />
        {/* Pointed cat ears */}
        <path d="M20 38L23 16L37 30Z" fill="#1e2029" />
        <path d="M23 34L25 21L33 29Z" fill="#fda4af" />
        <path d="M60 38L57 16L43 30Z" fill="#1e2029" />
        <path d="M57 34L55 21L47 29Z" fill="#fda4af" />
        {/* Plush head */}
        <ellipse cx="40" cy="47" rx="22" ry="19" fill="#1e2029" />
        {/* Blush */}
        <circle cx="26" cy="51" r="3.5" fill="#fb7185" fillOpacity="0.45" />
        <circle cx="54" cy="51" r="3.5" fill="#fb7185" fillOpacity="0.45" />
        {/* Bright yellow eyes */}
        <circle cx="32" cy="45" r="3.8" fill="#facc15" />
        <ellipse cx="32" cy="45" rx="1.5" ry="2.8" fill="#111827" />
        <circle cx="33.2" cy="43.6" r="1.1" fill="#ffffff" />
        <circle cx="48" cy="45" r="3.8" fill="#facc15" />
        <ellipse cx="48" cy="45" rx="1.5" ry="2.8" fill="#111827" />
        <circle cx="49.2" cy="43.6" r="1.1" fill="#ffffff" />
        {/* Nose & Whiskers */}
        <ellipse cx="40" cy="49" rx="2.2" ry="1.6" fill="#f472b6" />
        <path d="M15 46H22M14 50H22M58 46H65M58 50H66" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
        {/* Warm amber scarf */}
        <rect x="23" y="61" width="34" height="9" rx="4.5" fill="#f59e0b" />
        <rect x="45" y="64" width="8" height="12" rx="4" fill="#d97706" />
      </svg>
    );
  }

  // Cute Pink Piggy
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="44" r="32" fill="#1e293b" fillOpacity="0.35" />
      {/* Floppy pink piggy ears */}
      <path d="M18 37L19 18L34 29Z" fill="#f472b6" />
      <path d="M21 34L22 22L31 29Z" fill="#ec4899" />
      <path d="M62 37L61 18L46 29Z" fill="#f472b6" />
      <path d="M59 34L58 22L49 29Z" fill="#ec4899" />
      {/* Chubby pastel-pink plush head */}
      <ellipse cx="40" cy="47" rx="23" ry="19.5" fill="#fbcfe8" />
      {/* Rosy blush cheeks */}
      <circle cx="24.5" cy="51" r="4" fill="#fb7185" fillOpacity="0.55" />
      <circle cx="55.5" cy="51" r="4" fill="#fb7185" fillOpacity="0.55" />
      {/* Sparkly eyes */}
      <circle cx="31" cy="43.5" r="3.1" fill="#1e1b2e" />
      <circle cx="32" cy="42.3" r="1.1" fill="#ffffff" />
      <circle cx="49" cy="43.5" r="3.1" fill="#1e1b2e" />
      <circle cx="50" cy="42.3" r="1.1" fill="#ffffff" />
      {/* Cute oval piggy snout + 2 nostrils */}
      <ellipse cx="40" cy="50.5" rx="7.8" ry="5.6" fill="#f472b6" />
      <ellipse cx="37.3" cy="50.5" rx="1.5" ry="2.1" fill="#831843" />
      <ellipse cx="42.7" cy="50.5" rx="1.5" ry="2.1" fill="#831843" />
      {/* Cozy sky-blue winter scarf */}
      <rect x="23" y="61" width="34" height="9" rx="4.5" fill="#38bdf8" />
      <rect x="45" y="64" width="8" height="12" rx="4" fill="#0284c7" />
    </svg>
  );
};

export const LobbyModal: React.FC<LobbyModalProps> = ({
  lang,
  onToggleLang,
  initialInviteCode,
  transportMode,
  onOpenSupabaseSetup,
  onJoinOrCreate,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>(initialInviteCode ? 'join' : 'create');
  const [character, setCharacter] = useState<CharacterType>(initialInviteCode ? 'cat' : 'bunny');
  const [displayName, setDisplayName] = useState('');
  const [roomCode, setRoomCode] = useState(initialInviteCode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!displayName.trim()) {
      setError(t(lang, 'errorNameRequired'));
      return;
    }
    if (tab === 'join' && !roomCode.trim()) {
      setError(t(lang, 'errorCodeRequired'));
      return;
    }

    setSubmitting(true);
    try {
      await onJoinOrCreate({
        mode: tab,
        roomCode: roomCode.trim().toUpperCase(),
        displayName: displayName.trim(),
        character,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('ROOM_FULL')) {
        setError(t(lang, 'errorRoomFull'));
      } else if (msg.includes('ROOM_NOT_FOUND')) {
        setError(t(lang, 'errorRoomNotFound'));
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#060c1f]/65 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#132247]/95 to-[#0b152e]/95 border border-sky-200/20 shadow-2xl p-5 sm:p-7 animate-pop-in my-auto">
        {/* Language button */}
        <button
          type="button"
          onClick={onToggleLang}
          className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-400/15 hover:bg-sky-400/25 border border-sky-200/20 text-xs font-semibold text-sky-100 transition"
        >
          <Globe className="w-3.5 h-3.5 text-amber-300" />
          {lang === 'th' ? 'TH / EN' : 'EN / TH'}
        </button>

        {/* Title Header */}
        <div className="text-center mb-5 pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-xs font-semibold mb-2">
            <Snowflake className="w-3.5 h-3.5" />
            <span>2026 → 2027 New Year’s Eve</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-amber-200 via-pink-200 to-sky-200 bg-clip-text text-transparent">
            {t(lang, 'appTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-sky-200/80 mt-1">
            {t(lang, 'appSubtitle')}
          </p>
        </div>

        {/* Honest Backend Transport Status Banner */}
        <div
          className={`mb-4 rounded-2xl px-3.5 py-2.5 border text-xs flex items-center justify-between gap-2 ${
            transportMode === 'supabase'
              ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-100'
              : 'bg-amber-500/15 border-amber-300/30 text-amber-100'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Database className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="leading-snug">
              {transportMode === 'supabase'
                ? t(lang, 'supabaseLiveBadge')
                : t(lang, 'localPreviewBadge')}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSupabaseSetup}
            className="shrink-0 px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition"
          >
            {transportMode === 'supabase' ? '⚙️' : 'Setup'}
          </button>
        </div>

        {initialInviteCode && (
          <div className="mb-4 rounded-2xl bg-pink-500/15 border border-pink-300/30 px-3.5 py-2 text-xs text-pink-100 flex items-center justify-between">
            <span>💌 {t(lang, 'inviteDetected')}</span>
            <span className="font-bold text-amber-200 ml-2">#{initialInviteCode}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Character Picker (3 adorable plush options: Bunny, Cat, Piggy!) */}
          <div>
            <label className="block text-xs font-semibold text-sky-200 mb-2">
              {t(lang, 'chooseCharacter')}
            </label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(['bunny', 'cat', 'pig'] as CharacterType[]).map((c) => {
                const selected = character === c;
                const charName =
                  c === 'bunny'
                    ? t(lang, 'bunnyName')
                    : c === 'cat'
                    ? t(lang, 'catName')
                    : t(lang, 'pigName');
                const charDesc =
                  c === 'bunny'
                    ? t(lang, 'bunnyDesc')
                    : c === 'cat'
                    ? t(lang, 'catDesc')
                    : t(lang, 'pigDesc');

                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCharacter(c)}
                    className={`group relative rounded-2xl p-2.5 sm:p-3 text-left border transition-all ${
                      selected
                        ? 'bg-gradient-to-br from-sky-400/25 via-indigo-500/20 to-pink-400/20 border-amber-300 shadow-lg shadow-amber-400/10 scale-[1.01]'
                        : 'bg-slate-900/50 border-white/10 hover:border-sky-300/40'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center">
                      <div className="mb-1 transition-transform group-hover:scale-105">
                        <PlushAvatarSVG character={c} size={60} />
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-white leading-snug">
                        {charName}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-sky-200/75 mt-0.5 leading-tight">
                        {charDesc}
                      </div>
                    </div>
                    {selected && (
                      <span className="absolute top-2 right-2 w-4.5 h-4.5 rounded-full bg-amber-300 text-slate-950 flex items-center justify-center text-[10px] font-bold">
                        ♥
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold text-sky-200 mb-1.5">
              {t(lang, 'displayNameLabel')}
            </label>
            <input
              type="text"
              maxLength={24}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t(lang, 'displayNamePlaceholder')}
              className="w-full rounded-2xl bg-slate-950/65 border border-sky-200/25 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300 transition"
            />
          </div>

          {/* Create vs Join Mode Switch */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950/60 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setTab('create');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                tab === 'create'
                  ? 'bg-amber-300 text-slate-950 shadow'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              ❄️ {t(lang, 'createRoomTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('join');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                tab === 'join'
                  ? 'bg-sky-300 text-slate-950 shadow'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 inline mr-1" />
              {t(lang, 'joinRoomTab')}
            </button>
          </div>

          {tab === 'join' && (
            <div>
              <label className="block text-xs font-semibold text-sky-200 mb-1.5">
                {t(lang, 'roomCodeInputLabel')}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={10}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder={t(lang, 'roomCodePlaceholder')}
                  className="flex-1 rounded-2xl bg-slate-950/65 border border-sky-200/25 px-4 py-2.5 text-sm font-bold tracking-widest uppercase text-amber-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-300"
                />
                {roomCode && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(roomCode);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="px-3 rounded-2xl bg-white/10 hover:bg-white/20 text-sky-100 transition"
                    title="Copy code"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-rose-500/20 border border-rose-400/40 px-3.5 py-2.5 text-xs text-rose-100">
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl font-bold text-sm text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300 hover:brightness-105 active:scale-[0.99] shadow-lg shadow-amber-400/20 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>
              {submitting
                ? t(lang, 'statusConnecting')
                : tab === 'create'
                ? t(lang, 'createRoomBtn')
                : t(lang, 'joinRoomBtn')}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
