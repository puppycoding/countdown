import React from 'react';
import { Language } from '../types/game';
import { t } from '../i18n/translations';

interface MobileControlsProps {
  lang: Language;
}

/**
 * Clean, distraction-free hint on large desktop screens only.
 * On mobile phones and iPads, movement controls are completely hidden —
 * players simply tap or touch-drag anywhere on the snow!
 */
export const MobileControls: React.FC<MobileControlsProps> = ({ lang }) => {
  return (
    <div className="hidden lg:block fixed bottom-20 left-5 z-10 pointer-events-none text-[11px] text-sky-200/55 bg-slate-950/35 backdrop-blur-sm px-3 py-1 rounded-full border border-white/5">
      ❄️ {t(lang, 'moveHintDesktop')}
    </div>
  );
};
