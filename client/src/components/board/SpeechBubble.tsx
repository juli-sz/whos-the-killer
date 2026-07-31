import React from 'react';
import type { AccusationStarted } from '../../../../shared/types';

interface SpeechBubbleProps {
  accusation: AccusationStarted;
}

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({ accusation }) => (
  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 animate-bubble-pop">
    <div className="relative bg-white text-slate-800 text-[11px] font-bold rounded-2xl rounded-bl-none px-3 py-2 shadow-xl border-2 border-amber-300 max-w-[170px] text-center leading-relaxed">
      🕵️ {accusation.suspect}
      <br />
      🔪 {accusation.weapon}
      <br />
      📍 {accusation.place}
      <div className="w-3 h-3 bg-white border-b-2 border-r-2 border-amber-300 rotate-45 absolute left-4 -bottom-1.5" />
    </div>
  </div>
);
