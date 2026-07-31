import React from 'react';
import type { Card, CardType } from '../../../../shared/types';

const THEME: Record<CardType, { icon: string; color: string }> = {
  suspect: { icon: '🕵️', color: '#1e3a5f' },
  weapon: { icon: '🔪', color: '#8a1f1f' },
  place: { icon: '📍', color: '#1e4d35' }
};

const DIMS = {
  sm: { w: 64, h: 92, name: 8, index: 11, watermark: 26 },
  md: { w: 84, h: 118, name: 9.5, index: 13, watermark: 34 },
  lg: { w: 100, h: 138, name: 11, index: 15, watermark: 42 }
};

interface GameCardProps {
  card: Card;
  size?: 'sm' | 'md' | 'lg';
  /** Marcada como descartada/eliminada en la Libreta de Pistas */
  discarded?: boolean;
  selected?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
  className?: string;
}

export const GameCard: React.FC<GameCardProps> = ({ card, size = 'md', discarded = false, selected = false, onClick, style, className = '' }) => {
  const theme = THEME[card.type];
  const dims = DIMS[size];
  const clickable = Boolean(onClick) && !discarded;

  return (
    <div
      className={`game-card ${clickable ? 'is-selectable' : ''} ${selected ? 'is-selected' : ''} ${discarded ? 'is-discarded' : ''} ${className}`}
      style={{ width: dims.w, height: dims.h, ...style }}
      onClick={discarded ? undefined : onClick}
      title={discarded ? `${card.name} (descartado)` : card.name}
    >
      <div className="game-card-face">
        <div className="game-card-index" style={{ color: theme.color, fontSize: dims.index }}>
          {theme.icon}
        </div>

        <span className="game-card-watermark" style={{ color: theme.color, fontSize: dims.watermark }}>
          {theme.icon}
        </span>
        <span className="font-display game-card-name" style={{ color: theme.color, fontSize: dims.name }}>
          {card.name}
        </span>

        <div className="game-card-index game-card-index-bottom" style={{ color: theme.color, fontSize: dims.index }}>
          {theme.icon}
        </div>
      </div>
    </div>
  );
};
