import React from 'react';
import type { AccusationStarted, Player } from '@wtk/shared';
import { PlayerSeat } from './PlayerSeat';
import { TurnTimer } from './TurnTimer';
import { getTablero } from '../tableros';

interface OvalTableProps {
  players: Player[];
  turnIndex: number;
  myId: string;
  activeAccusation: AccusationStarted | null;
  turnRemainingMs: number;
  turnDurationMs: number;
  currentPlayerName: string;
}

export const OvalTable: React.FC<OvalTableProps> = ({
  players,
  turnIndex,
  myId,
  activeAccusation,
  turnRemainingMs,
  turnDurationMs,
  currentPlayerName
}) => {
  const total = players.length || 1;

  return (
    <div className="relative w-full aspect-2/1 max-h-105 mx-auto">
      <div
        className="felt-surface absolute inset-[13%] rounded-[50%] shadow-2xl flex flex-col items-center justify-center gap-2"
        style={{
          background: getTablero().surface,
          border: '8px solid var(--color-mahogany-light)',
          boxShadow: 'inset 0 0 60px rgba(0,0,0,0.5), 0 0 0 3px rgba(255,214,10,0.2), 0 8px 32px rgba(0,0,0,0.6)'
        }}
      >
        <TurnTimer remainingMs={turnRemainingMs} totalMs={turnDurationMs} size={72} />
        <span className="font-display text-xs uppercase tracking-widest text-center px-4" style={{ color: 'var(--color-gold-light)' }}>
          Turno de {currentPlayerName}
        </span>
      </div>

      {players.map((player, i) => {
        const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
        const x = 50 + 47 * Math.cos(angle);
        const y = 50 + 45 * Math.sin(angle);
        return (
          <PlayerSeat
            key={player.id}
            player={player}
            isCurrentTurn={i === turnIndex}
            isMe={player.id === myId}
            accusation={activeAccusation?.accuserId === player.id ? activeAccusation : null}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        );
      })}
    </div>
  );
};
