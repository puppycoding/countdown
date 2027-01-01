import React, { useState } from 'react';
import {
  Flame,
  Fish,
  Gift,
  MessageSquareHeart,
  Camera,
  X,
  Download,
} from 'lucide-react';
import {
  FishCatchEvent,
  FishingPhase,
  getCharacterEmoji,
  GiftDeliveryEvent,
  Language,
  MarshmallowStage,
  PlayerState,
} from '../types/game';
import { t } from '../i18n/translations';
import {
  GIFT_CATALOG,
  getMarshmallowHexColor,
  PRESET_MESSAGES_EN,
  PRESET_MESSAGES_TH,
} from '../activities/activityData';
import { useTypingIndicator } from './useTypingIndicator';

// ============================================================================
// 1. FLOATING ACTIVITY MENU
// ============================================================================
export const ActivitiesMenuPanel: React.FC<{
  lang: Language;
  onSitCampfire: () => void;
  onStartMarshmallow: () => void;
  onStartFishing: () => void;
  onOpenGift: () => void;
  onOpenBubble: () => void;
  onTakePhoto: () => void;
  onClose: () => void;
}> = ({
  lang,
  onSitCampfire,
  onStartMarshmallow,
  onStartFishing,
  onOpenGift,
  onOpenBubble,
  onTakePhoto,
  onClose,
}) => {
  const items = [
    {
      id: 'campfire',
      icon: <Flame className="w-5 h-5 text-orange-300" />,
      title: t(lang, 'actCampfireTitle'),
      desc: t(lang, 'actCampfireDesc'),
      bg: 'from-orange-500/20 to-amber-500/10 border-orange-300/25',
      action: onSitCampfire,
    },
    {
      id: 'marshmallow',
      icon: <span className="text-lg">🍡</span>,
      title: t(lang, 'actMarshmallowTitle'),
      desc: t(lang, 'actMarshmallowDesc'),
      bg: 'from-amber-400/20 to-yellow-500/10 border-amber-300/25',
      action: onStartMarshmallow,
    },
    {
      id: 'fishing',
      icon: <Fish className="w-5 h-5 text-sky-300" />,
      title: t(lang, 'actFishingTitle'),
      desc: t(lang, 'actFishingDesc'),
      bg: 'from-sky-400/20 to-cyan-500/10 border-sky-300/25',
      action: onStartFishing,
    },
    {
      id: 'gift',
      icon: <Gift className="w-5 h-5 text-pink-300" />,
      title: t(lang, 'actGiftTitle'),
      desc: t(lang, 'actGiftDesc'),
      bg: 'from-pink-400/20 to-purple-500/10 border-pink-300/25',
      action: onOpenGift,
    },
    {
      id: 'bubble',
      icon: <MessageSquareHeart className="w-5 h-5 text-rose-300" />,
      title: t(lang, 'actBubbleTitle'),
      desc: t(lang, 'actBubbleDesc'),
      bg: 'from-rose-400/20 to-pink-500/10 border-rose-300/25',
      action: onOpenBubble,
    },
    {
      id: 'photo',
      icon: <Camera className="w-5 h-5 text-indigo-200" />,
      title: t(lang, 'actPhotoTitle'),
      desc: t(lang, 'actPhotoDesc'),
      bg: 'from-indigo-400/20 to-sky-500/10 border-indigo-300/25',
      action: onTakePhoto,
    },
  ];

  return (
    <div className="fixed bottom-22 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-lg rounded-3xl bg-[#0f1d40]/92 backdrop-blur-xl border border-sky-200/25 p-4 sm:p-5 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-3.5">
        <h3 className="text-sm sm:text-base font-bold text-amber-200">
          {t(lang, 'activitiesTitle')}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-sky-200 hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto cozy-scroll pr-1">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            onClick={() => {
              it.action();
              if (it.id !== 'gift' && it.id !== 'bubble') {
                onClose();
              }
            }}
            className={`flex items-start gap-3 p-3 rounded-2xl bg-gradient-to-br ${it.bg} border hover:brightness-115 text-left transition active:scale-[0.98]`}
          >
            <div className="w-9 h-9 rounded-xl bg-slate-950/45 flex items-center justify-center shrink-0 mt-0.5">
              {it.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-white">
                {it.title}
              </div>
              <div className="text-[11px] text-sky-100/75 leading-snug mt-0.5">
                {it.desc}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 2. COOPERATIVE MARSHMALLOW ROASTING HUD WIDGET
// ============================================================================
export const MarshmallowWidget: React.FC<{
  lang: Language;
  selfPlayer: PlayerState;
  partnerPlayer: PlayerState | null;
  onPickStick: () => void;
  onToggleRoasting: (roasting: boolean) => void;
  onEatMarshmallow: () => void;
  onStopActivity: () => void;
}> = ({
  lang,
  selfPlayer,
  partnerPlayer,
  onPickStick,
  onToggleRoasting,
  onEatMarshmallow,
  onStopActivity,
}) => {
  const stageLabel = (stage: MarshmallowStage) => {
    switch (stage) {
      case 'none':
        return t(lang, 'stageNone');
      case 'raw':
        return t(lang, 'stageRaw');
      case 'warming':
        return t(lang, 'stageWarming');
      case 'golden':
        return t(lang, 'stageGolden');
      case 'toasty':
        return t(lang, 'stageToasty');
      case 'burnt':
        return t(lang, 'stageBurnt');
    }
  };

  const colorHex = getMarshmallowHexColor(selfPlayer.marshmallowStage);

  return (
    <div className="fixed bottom-22 sm:bottom-24 left-3 sm:left-6 z-20 w-[92vw] sm:w-82 rounded-3xl bg-[#161c38]/90 backdrop-blur-xl border border-amber-300/35 p-4 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs sm:text-sm font-extrabold text-amber-200">
          {t(lang, 'marshmallowTitle')}
        </span>
        <button
          type="button"
          onClick={onStopActivity}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-sky-200 transition"
        >
          {t(lang, 'stopActivityBtn')}
        </button>
      </div>

      {selfPlayer.marshmallowStage === 'none' ? (
        <button
          type="button"
          onClick={onPickStick}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-300 text-slate-950 font-bold text-xs sm:text-sm shadow hover:brightness-105 transition"
        >
          {t(lang, 'pickStickBtn')}
        </button>
      ) : (
        <div className="space-y-3">
          {/* Visual Marshmallow Color Preview & Stage */}
          <div className="flex items-center gap-3 bg-slate-950/55 rounded-2xl p-2.5 border border-white/10">
            <div
              style={{ backgroundColor: colorHex }}
              className="w-9 h-11 rounded-xl border-2 border-amber-200/40 shadow-inner shrink-0 transition-colors duration-300"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate">
                {stageLabel(selfPlayer.marshmallowStage)}
              </div>
              {/* Progress Bar with Golden Sweet-Spot indicator (58% - 82%) */}
              <div className="relative h-2.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-amber-300/25 border-x border-amber-300/60"
                  style={{ left: '58%', width: '24%' }}
                  title="Golden Sweet Spot!"
                />
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-orange-600 transition-all duration-150"
                  style={{ width: `${Math.min(100, selfPlayer.marshmallowProgress)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Partner synchronized status if partner is also roasting! */}
          {partnerPlayer?.isOnline && partnerPlayer.activity === 'marshmallow' && (
            <div className="text-[11px] text-pink-200 bg-pink-500/10 border border-pink-300/20 rounded-xl px-3 py-1.5 flex items-center justify-between">
              <span>
                {getCharacterEmoji(partnerPlayer.character)} {partnerPlayer.displayName}:
              </span>
              <span className="font-bold">{stageLabel(partnerPlayer.marshmallowStage)}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleRoasting(!selfPlayer.isRoasting)}
              className={`py-2.5 px-3 rounded-2xl font-bold text-xs transition active:scale-95 ${
                selfPlayer.isRoasting
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 animate-pulse'
                  : 'bg-amber-300 text-slate-950 hover:bg-amber-200'
              }`}
            >
              {selfPlayer.isRoasting
                ? t(lang, 'pullBackBtn')
                : t(lang, 'holdRoastBtn')}
            </button>

            <button
              type="button"
              onClick={onEatMarshmallow}
              className="py-2.5 px-3 rounded-2xl font-bold text-xs bg-pink-300 hover:bg-pink-200 text-slate-950 transition active:scale-95"
            >
              {t(lang, 'eatMarshmallowBtn')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. COOPERATIVE ICE FISHING WIDGET & SHARED CATCH SHOWCASE
// ============================================================================
export const FishingWidget: React.FC<{
  lang: Language;
  phase: FishingPhase;
  onCastLine: () => void;
  onReelIn: () => void;
  onStopActivity: () => void;
}> = ({ lang, phase, onCastLine, onReelIn, onStopActivity }) => {
  return (
    <div className="fixed bottom-22 sm:bottom-24 left-3 sm:left-6 z-20 w-[92vw] sm:w-80 rounded-3xl bg-[#0d2142]/92 backdrop-blur-xl border border-sky-300/35 p-4 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs sm:text-sm font-extrabold text-sky-200">
          {t(lang, 'fishingTitle')}
        </span>
        <button
          type="button"
          onClick={onStopActivity}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-sky-200 transition"
        >
          {t(lang, 'stopActivityBtn')}
        </button>
      </div>

      {phase === 'idle' || phase === 'caught' ? (
        <button
          type="button"
          onClick={onCastLine}
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-sky-300 to-cyan-200 text-slate-950 font-bold text-xs sm:text-sm shadow hover:brightness-105 transition"
        >
          {t(lang, 'castLineBtn')}
        </button>
      ) : phase === 'casting' || phase === 'waiting' ? (
        <div className="rounded-2xl bg-slate-950/50 border border-sky-200/15 p-3 text-center">
          <div className="text-2xl animate-float-slow mb-1">🎣</div>
          <p className="text-xs text-sky-100">{t(lang, 'waitingFishText')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs font-bold text-amber-200 text-center animate-pulse">
            {t(lang, 'fishBitingText')}
          </div>
          <button
            type="button"
            onClick={onReelIn}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-300 via-pink-300 to-amber-300 text-slate-950 font-extrabold text-sm shadow-lg animate-bounce"
          >
            {t(lang, 'reelInBtn')}
          </button>
        </div>
      )}
    </div>
  );
};

export const FishCatchShowcaseModal: React.FC<{
  lang: Language;
  catchEvent: FishCatchEvent;
  onClose: () => void;
}> = ({ lang, catchEvent, onClose }) => {
  const { fish } = catchEvent;
  const rarityBadge =
    fish.rarity === 'legendary'
      ? 'bg-amber-300 text-slate-950'
      : fish.rarity === 'rare'
      ? 'bg-pink-400/30 text-pink-100 border border-pink-300/40'
      : 'bg-sky-400/25 text-sky-100';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-[#132952] to-[#0b1733] border-2 border-sky-300/45 p-6 text-center shadow-2xl animate-pop-in">
        <div className="text-xs font-bold text-amber-200 mb-1">
          {getCharacterEmoji(catchEvent.catcherCharacter)}{' '}
          {catchEvent.catcherName} • {t(lang, 'fishCaughtBanner')}
        </div>

        <div className="my-3 text-6xl animate-float-slow drop-shadow-lg">
          {fish.emoji}
        </div>

        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2 ${rarityBadge}`}
        >
          {fish.rarity}
        </span>

        <h4 className="text-lg font-extrabold text-white">
          {lang === 'th' ? fish.nameTh : fish.nameEn}
        </h4>
        <p className="text-xs text-sky-200/85 mt-1.5 leading-relaxed">
          {lang === 'th' ? fish.descTh : fish.descEn}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs transition"
        >
          ♥ {t(lang, 'closeBtn')}
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 4. GIFT EXCHANGE PICKER & ANIMATED UNWRAPPING OVERLAY
// ============================================================================
export const GiftSenderModal: React.FC<{
  lang: Language;
  onSendGift: (giftId: string, note: string) => void;
  onClose: () => void;
}> = ({ lang, onSendGift, onClose }) => {
  const [selectedId, setSelectedId] = useState(GIFT_CATALOG[0].id);
  const selectedGift = GIFT_CATALOG.find((g) => g.id === selectedId) ?? GIFT_CATALOG[0];
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalNote =
      note.trim() ||
      (lang === 'th' ? selectedGift.defaultNoteTh : selectedGift.defaultNoteEn);
    onSendGift(selectedGift.id, finalNote);
    onClose();
  };

  return (
    <div className="fixed bottom-22 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-md rounded-3xl bg-[#111e42]/95 backdrop-blur-xl border border-pink-300/30 p-4 sm:p-5 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm sm:text-base font-bold text-pink-200">
          {t(lang, 'giftModalTitle')}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-sky-200 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-3 gap-2">
          {GIFT_CATALOG.map((g) => {
            const active = g.id === selectedId;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedId(g.id)}
                className={`p-2.5 rounded-2xl border text-center transition ${
                  active
                    ? 'bg-pink-400/25 border-amber-300 scale-[1.02] shadow'
                    : 'bg-slate-950/45 border-white/10 hover:border-pink-300/40'
                }`}
              >
                <div className="text-2xl mb-1">{g.emoji}</div>
                <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                  {lang === 'th' ? g.nameTh : g.nameEn}
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-semibold text-sky-200 mb-1">
            {t(lang, 'giftNoteLabel')}
          </label>
          <input
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              lang === 'th'
                ? selectedGift.defaultNoteTh
                : selectedGift.defaultNoteEn
            }
            className="w-full rounded-2xl bg-slate-950/65 border border-sky-200/25 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-pink-300 via-amber-200 to-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow hover:brightness-105 transition"
        >
          {t(lang, 'sendGiftBtn')}
        </button>
      </form>
    </div>
  );
};

export const GiftUnwrapModal: React.FC<{
  lang: Language;
  delivery: GiftDeliveryEvent;
  onClose: () => void;
}> = ({ lang, delivery, onClose }) => {
  const [opened, setOpened] = useState(false);
  const gift = GIFT_CATALOG.find((g) => g.id === delivery.giftId) ?? GIFT_CATALOG[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1e214d] to-[#101736] border-2 border-pink-300/50 p-6 text-center shadow-2xl animate-pop-in">
        <div className="text-xs font-bold text-pink-200 mb-2">
          {getCharacterEmoji(delivery.fromCharacter)} {delivery.fromName}{' '}
          {t(lang, 'giftReceivedFrom')}
        </div>

        {!opened ? (
          <div className="py-4">
            <button
              type="button"
              onClick={() => setOpened(true)}
              className="mx-auto w-28 h-28 rounded-3xl flex items-center justify-center text-6xl shadow-xl border-2 border-amber-200/50 animate-bounce cursor-pointer transition hover:scale-105"
              style={{ backgroundColor: gift.boxColor }}
            >
              🎁
            </button>
            <button
              type="button"
              onClick={() => setOpened(true)}
              className="mt-5 w-full py-2.5 rounded-full bg-gradient-to-r from-amber-300 to-pink-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow"
            >
              {t(lang, 'openGiftBtn')}
            </button>
          </div>
        ) : (
          <div className="py-2 animate-pop-in">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-amber-300/20 border border-amber-300/40 text-6xl mb-3 animate-float-slow">
              {gift.emoji}
            </div>
            <h4 className="text-lg font-extrabold text-amber-200">
              {lang === 'th' ? gift.nameTh : gift.nameEn}
            </h4>
            <div className="mt-3 rounded-2xl bg-white/10 border border-pink-200/25 p-3.5 text-sm text-white font-medium">
              “{delivery.note}”
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full py-2.5 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs transition"
            >
              ♥ {t(lang, 'closeBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. FLOATING SPEECH BUBBLE MESSAGE WRITER
// ============================================================================
export const SpeechBubbleModal: React.FC<{
  lang: Language;
  onSendBubble: (text: string) => void;
  onTypingChange?: (typing: boolean) => void;
  onClose: () => void;
}> = ({ lang, onSendBubble, onTypingChange, onClose }) => {
  const [text, setText] = useState('');
  useTypingIndicator(text, onTypingChange);
  const presets = lang === 'th' ? PRESET_MESSAGES_TH : PRESET_MESSAGES_EN;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendBubble(text.trim());
    onClose();
  };

  return (
    <div className="fixed bottom-22 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-md rounded-3xl bg-[#101e42]/95 backdrop-blur-xl border border-sky-200/30 p-4 sm:p-5 shadow-2xl animate-pop-in">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm sm:text-base font-bold text-amber-200">
          {t(lang, 'bubbleModalTitle')}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-sky-200 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Romantic Preset Pills */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {presets.map((msg) => (
          <button
            key={msg}
            type="button"
            onClick={() => {
              onSendBubble(msg);
              onClose();
            }}
            className="px-3 py-1.5 rounded-full bg-sky-400/15 hover:bg-amber-300/25 border border-sky-200/20 text-xs text-sky-100 transition active:scale-95"
          >
            {msg}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          maxLength={120}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(lang, 'bubblePlaceholder')}
          className="flex-1 rounded-2xl bg-slate-950/65 border border-sky-200/25 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs shrink-0 transition"
        >
          {t(lang, 'sendBubbleBtn')}
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// 6. COUPLE POLAROID PHOTO RESULT MODAL
// ============================================================================
export const PolaroidResultModal: React.FC<{
  lang: Language;
  dataUrl: string;
  onClose: () => void;
}> = ({ lang, dataUrl, onClose }) => {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `our-little-countdown-2027-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl bg-[#101e42] border border-amber-200/35 p-4 sm:p-5 shadow-2xl animate-pop-in">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm sm:text-base font-bold text-amber-200 flex items-center gap-1.5">
            <Camera className="w-4 h-4" />
            <span>{t(lang, 'photoModalTitle')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-sky-200 hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden bg-white p-2 shadow-xl">
          <img
            src={dataUrl}
            alt="Our Little Countdown Polaroid"
            className="w-full h-auto rounded-lg"
          />
        </div>

        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow hover:brightness-105 transition"
          >
            <Download className="w-4 h-4" />
            <span>{t(lang, 'downloadPhotoBtn')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition"
          >
            {t(lang, 'closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
