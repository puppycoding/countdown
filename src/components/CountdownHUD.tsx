import React from 'react';
import { Edit3, PartyPopper } from 'lucide-react';
import { CountdownSnapshot, Language } from '../types/game';
import { t } from '../i18n/translations';

interface CountdownHUDProps {
  lang: Language;
  snapshot: CountdownSnapshot;
  celebrationTitle: string;
  celebrationSubtitle: string;
  onOpenEditSign: () => void;
  onOpenEditCelebration: () => void;
  showCelebrationBanner: boolean;
  onDismissCelebrationBanner: () => void;
  onReopenCelebrationBanner: () => void;
}

export const CountdownHUD: React.FC<CountdownHUDProps> = ({
  lang,
  snapshot,
  celebrationTitle,
  celebrationSubtitle,
  onOpenEditSign,
  onOpenEditCelebration,
  showCelebrationBanner,
  onDismissCelebrationBanner,
  onReopenCelebrationBanner,
}) => {
  const pad2 = (n: number) => String(n).padStart(2, '0');

  return (
    <>
      {/* Compact Top-Center Countdown Pill (flows cleanly below TopBar so it never overlaps on mobile!) */}
      <div className="w-full pointer-events-none flex flex-col items-center mt-1.5 sm:mt-2 px-2">
        {!snapshot.isNewYear2027 ? (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto flex flex-col items-center bg-[#0b1736]/78 backdrop-blur-md border border-amber-200/25 rounded-3xl px-4 py-2 shadow-xl animate-shimmer-glow"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              {[
                { val: pad2(snapshot.days), label: t(lang, 'days') },
                { val: pad2(snapshot.hours), label: t(lang, 'hours') },
                { val: pad2(snapshot.minutes), label: t(lang, 'minutes') },
                { val: pad2(snapshot.seconds), label: t(lang, 'seconds') },
              ].map((item, idx) => (
                <React.Fragment key={item.label}>
                  <div className="flex flex-col items-center min-w-[40px] sm:min-w-[48px]">
                    <span className="text-lg sm:text-2xl font-extrabold tracking-wider text-amber-200 tabular-nums leading-none">
                      {item.val}
                    </span>
                    <span className="text-[10px] text-sky-200/80 font-medium mt-0.5">
                      {item.label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <span className="text-amber-300/60 font-bold text-base -mt-2">:</span>
                  )}
                </React.Fragment>
              ))}

              <button
                type="button"
                onClick={onOpenEditSign}
                title={t(lang, 'editSignTooltip')}
                className="ml-1 px-2.5 py-1.5 rounded-full bg-amber-300/20 hover:bg-amber-300/35 border border-amber-300/35 text-amber-200 text-[11px] font-bold flex items-center gap-1 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ป้ายไม้</span>
              </button>
            </div>

            <div className="text-[10px] text-sky-200/75 mt-1 flex items-center gap-1.5">
              <span>{t(lang, 'countdownCaption')}</span>
              {snapshot.isDevTestMode && (
                <span className="px-1.5 py-0.2 rounded bg-pink-500/30 text-pink-200 font-bold">
                  DEV PREVIEW
                </span>
              )}
            </div>
          </div>
        ) : (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto flex items-center gap-2 bg-gradient-to-r from-amber-400/25 via-pink-400/25 to-purple-500/25 backdrop-blur-md border border-amber-300/50 rounded-full px-4 py-1.5 shadow-xl"
          >
            <button
              type="button"
              onClick={onReopenCelebrationBanner}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-100 hover:text-white transition"
            >
              <PartyPopper className="w-4 h-4 text-amber-300" />
              <span className="max-w-[200px] sm:max-w-[280px] truncate">
                {celebrationTitle} ♥
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenEditSign}
              title={t(lang, 'editSignTooltip')}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-amber-200 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Grand New Year 2027 Celebration Overlay (Customizable by the couple!) */}
      {snapshot.isNewYear2027 && showCelebrationBanner && (
        <div className="fixed inset-x-0 top-28 sm:top-32 z-30 pointer-events-none flex justify-center px-4">
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="relative pointer-events-auto max-w-md w-full rounded-3xl bg-gradient-to-b from-[#1a2859]/92 via-[#1b1f4a]/92 to-[#111936]/92 backdrop-blur-lg border-2 border-amber-300/60 p-6 text-center shadow-2xl animate-pop-in"
          >
            {/* Quick Edit Button directly on the Celebration Card */}
            <button
              type="button"
              onClick={onOpenEditCelebration}
              title={t(lang, 'editCelebrationBtn')}
              className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/10 hover:bg-amber-300/25 border border-white/15 text-amber-200 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>

            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-300/20 border border-amber-300/40 mb-3 animate-float-slow">
              <PartyPopper className="w-6 h-6 text-amber-300" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-wide bg-gradient-to-r from-amber-200 via-yellow-100 to-pink-200 bg-clip-text text-transparent drop-shadow break-words">
              {celebrationTitle}
            </h2>
            <p className="text-base sm:text-lg font-bold text-pink-200 mt-2 break-words">
              “{celebrationSubtitle}”
            </p>
            <button
              type="button"
              onClick={onDismissCelebrationBanner}
              className="mt-5 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-300 to-pink-300 text-slate-950 font-bold text-xs sm:text-sm shadow-lg hover:brightness-105 transition"
            >
              {t(lang, 'closeCelebrationCard')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
