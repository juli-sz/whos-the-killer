import React, { useState } from 'react';
import type { Card, CardType } from '@wtk/shared';
import type { Mark } from '@wtk/shared';
import { GameCard } from './GameCard';

interface SelectionSlotsProps {
  deck: Card[];
  myCards: { name: string; type: string }[];
  notebookMarks: Record<string, Mark>;
  selection: { suspect: string; weapon: string; place: string };
  setSelection: React.Dispatch<React.SetStateAction<{ suspect: string; weapon: string; place: string }>>;
  onConfirm: () => void;
  isMyTurn: boolean;
  /** Dentro de una sala el lugar es esa sala y no se puede cambiar. */
  placeLocked: boolean;
  /** En la sala de acusación la elección es definitiva. */
  isFinal: boolean;
}

const SLOTS: { type: CardType; key: 'suspect' | 'weapon' | 'place'; label: string; icon: string }[] = [
  { type: 'suspect', key: 'suspect', label: 'Sospechoso', icon: '🕵️' },
  { type: 'weapon', key: 'weapon', label: 'Arma', icon: '🔪' },
  { type: 'place', key: 'place', label: 'Lugar', icon: '📍' }
];

export const SelectionSlots: React.FC<SelectionSlotsProps> = ({
  deck,
  myCards,
  notebookMarks,
  selection,
  setSelection,
  onConfirm,
  isMyTurn,
  placeLocked,
  isFinal
}) => {
  const [openType, setOpenType] = useState<CardType | null>(null);

  if (!isMyTurn) {
    return (
      <div
        className="flex-1 flex items-center justify-center rounded-2xl border-2 border-dashed"
        style={{ borderColor: 'rgba(255,214,10,0.25)', minHeight: 138 }}
      >
        <span className="font-display text-xs uppercase tracking-widest" style={{ color: 'rgba(255,214,10,0.5)' }}>
          Espera tu turno para acusar
        </span>
      </div>
    );
  }

  const allFilled = Boolean(selection.suspect && selection.weapon && selection.place);

  const pickCard = (key: 'suspect' | 'weapon' | 'place', name: string) => {
    setSelection(prev => ({ ...prev, [key]: name }));
    setOpenType(null);
  };

  return (
    <div className="relative flex-1 flex flex-col gap-3">
      <div className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--color-gold-light)' }}>
        {isFinal ? 'Acusación final' : 'Tu teoría'}
      </div>

      <div className="flex gap-3 flex-wrap">
        {SLOTS.map(slot => {
          const chosenName = selection[slot.key];
          const chosenCard = deck.find(c => c.name === chosenName);

          const locked = slot.key === 'place' && placeLocked;

          return (
            <div key={slot.key} className="relative">
              <button
                type="button"
                disabled={locked}
                title={locked ? 'El lugar es la sala donde estás' : undefined}
                onClick={() => setOpenType(openType === slot.type ? null : slot.type)}
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors"
                style={{
                  width: 84,
                  height: 118,
                  borderColor: chosenCard ? 'var(--color-gold)' : 'rgba(255,214,10,0.3)',
                  background: chosenCard ? 'transparent' : 'rgba(0,0,0,0.25)'
                }}
              >
                {chosenCard ? (
                  <GameCard card={chosenCard} size="md" />
                ) : (
                  <>
                    <span style={{ fontSize: 22 }}>{slot.icon}</span>
                    <span className="font-display text-[10px] mt-1 uppercase tracking-widest" style={{ color: 'rgba(255,214,10,0.6)' }}>
                      {slot.label}
                    </span>
                  </>
                )}
              </button>

              {openType === slot.type && !locked && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setOpenType(null)} />
                  <div
                    className="absolute z-30 bottom-full mb-2 left-0 p-3 rounded-xl shadow-2xl grid grid-cols-3 gap-2 max-h-64 overflow-y-auto"
                    style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(255,214,10,0.35)', width: 260 }}
                  >
                    {deck
                      .filter(c => c.type === slot.type && !myCards.some(mc => mc.name === c.name))
                      .map(card => (
                        <GameCard
                          key={card.name}
                          card={card}
                          size="sm"
                          discarded={notebookMarks[card.name] === 'cross'}
                          selected={selection[slot.key] === card.name}
                          onClick={() => pickCard(slot.key, card.name)}
                        />
                      ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!allFilled}
        onClick={onConfirm}
        className="mt-auto self-start px-6 py-2.5 rounded-lg font-display text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        style={{
          background: allFilled ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))' : 'rgba(255,214,10,0.15)',
          color: allFilled ? '#1a1a1a' : 'rgba(255,214,10,0.5)',
          boxShadow: allFilled ? '0 4px 16px rgba(255,214,10,0.4)' : 'none'
        }}
      >
        {isFinal ? '⚖️ Acusar (definitivo)' : '🔎 Preguntar'}
      </button>
    </div>
  );
};
