import React from 'react';
import type { AccusationStarted, Player } from '../../../../shared/types';
import { Avatar } from '../Avatar';
import { SpeechBubble } from './SpeechBubble';

interface PlayerSeatProps {
  player: Player;
  isCurrentTurn: boolean;
  isMe: boolean;
  style: React.CSSProperties;
  accusation: AccusationStarted | null;
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({ player, isCurrentTurn, isMe, style, accusation }) => {
  const isOffline = !player.connected && !player.isBot;

  return (
    <div className="absolute flex flex-col items-center gap-1.5 -translate-x-1/2 -translate-y-1/2" style={style}>
      {accusation && <SpeechBubble accusation={accusation} />}

      <div
        className={`relative rounded-full transition-all duration-300 ${
          isCurrentTurn ? 'ring-4 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.7)] animate-pulse-glow' : ''
        }`}
      >
        <Avatar
          avatarUrl={player.avatarUrl}
          name={player.name}
          sizeClassName="w-14 h-14 md:w-16 md:h-16"
          className={isOffline ? 'opacity-40 grayscale' : ''}
        />
        {player.isHost && (
          <span className="absolute -top-2 -right-1 text-lg drop-shadow" title="Anfitrión">
            👑
          </span>
        )}
        {isOffline && (
          <span
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-slate-900"
            title="Desconectado"
          />
        )}
      </div>

      <span
        className="font-display text-[11px] font-bold px-2 py-0.5 rounded-full max-w-24 truncate"
        style={
          isMe
            ? { background: 'var(--color-gold)', color: '#1a1a1a' }
            : { background: 'rgba(0,0,0,0.5)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.25)' }
        }
      >
        {player.name}
        {isMe ? ' (Tú)' : ''}
      </span>
    </div>
  );
};
