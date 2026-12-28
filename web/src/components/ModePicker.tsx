import React, { useEffect, useId, useRef, useState } from 'react';
import type { GameMode } from '@wtk/shared';

// Selector de modo de juego (solo el anfitrión, en el lobby).
// Accesibilidad: diálogo modal con foco inicial, Escape para cerrar, grupo de
// radios con aria-checked y foco de vuelta al botón que lo abrió (lo maneja Lobby).

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]';

const PRIMARY_STYLE = {
  background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))',
  color: '#0b0614'
} as const;

const MODES: { id: GameMode; name: string; icon: string; description: string }[] = [
  {
    id: 'tablero',
    name: 'Tablero',
    icon: '🏠',
    description: 'Mapa de la mansión: tirás dos dados, te movés por pasillos y deducís desde una sala. Usa el mazo Cluedo.'
  },
  {
    id: 'cartas',
    name: 'Cartas',
    icon: '🃏',
    description: 'Sin tablero: deducciones solo con las cartas. Usa el mazo que armes en "Elegir mazo".'
  }
];

interface ModePickerProps {
  current: GameMode;
  onChoose: (mode: GameMode) => void;
  onClose: () => void;
}

export const ModePicker: React.FC<ModePickerProps> = ({ current, onChoose, onClose }) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<GameMode>(current);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = () => {
    onChoose(selected);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex w-full max-w-md flex-col gap-6 rounded-2xl p-6 focus:outline-none"
        style={{ background: 'linear-gradient(180deg, rgba(28,16,48,0.98) 0%, rgba(11,6,20,0.98) 100%)', border: '1px solid rgba(255,214,10,0.3)' }}
      >
        <header className="flex flex-col gap-2">
          <h2 id={titleId} className="font-display text-2xl uppercase tracking-wide" style={{ color: 'var(--color-gold-light)' }}>
            Elegí el modo de juego
          </h2>
          <p className="text-sm" style={{ color: 'rgba(248,245,255,0.75)' }}>Lo decide el anfitrión antes de empezar.</p>
        </header>

        <div role="radiogroup" aria-label="Modo de juego" className="flex flex-col gap-3">
          {MODES.map(m => {
            const isSelected = selected === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(m.id)}
                className={`flex min-h-11 items-start gap-3 rounded-xl p-4 text-left transition-colors ${FOCUS_RING}`}
                style={{
                  background: isSelected ? 'rgba(255,214,10,0.12)' : 'rgba(255,255,255,0.03)',
                  border: `2px solid ${isSelected ? 'var(--color-gold)' : 'rgba(255,214,10,0.2)'}`
                }}
              >
                <span aria-hidden className="text-2xl">{m.icon}</span>
                <span className="flex flex-1 flex-col gap-1">
                  <span className="flex items-center justify-between">
                    <span className="font-display text-base uppercase tracking-wide" style={{ color: 'var(--color-gold-light)' }}>{m.name}</span>
                    {isSelected && <span aria-hidden className="font-bold" style={{ color: 'var(--color-gold)' }}>✓</span>}
                  </span>
                  <span className="text-sm" style={{ color: 'rgba(248,245,255,0.75)' }}>{m.description}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold ${FOCUS_RING}`}
            style={{ background: 'rgba(255,214,10,0.12)', color: 'var(--color-gold-light)', border: '1px solid rgba(255,214,10,0.3)' }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            className={`inline-flex min-h-11 items-center rounded-xl px-6 font-display text-sm uppercase tracking-[0.12em] ${FOCUS_RING}`}
            style={PRIMARY_STYLE}
          >
            Usar este modo
          </button>
        </div>
      </div>
    </div>
  );
};
