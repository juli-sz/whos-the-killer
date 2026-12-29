import React, { useEffect, useId, useRef, useState } from 'react';
import { TABLEROS, getTableroId, setTableroId } from './tableros';

// Selector de tablero: elige el fondo de la mesa. Se guarda en este navegador
// y se aplica al cerrar, sin pasar por el servidor.
// Accesibilidad: diálogo modal con foco inicial, Escape para cerrar, grupo de
// radios con aria-checked y foco de vuelta al botón que lo abrió (lo maneja Lobby).

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]';

const PRIMARY_STYLE = {
  background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))',
  color: '#0b0614'
} as const;

interface BoardPickerProps {
  onClose: () => void;
}

export const BoardPicker: React.FC<BoardPickerProps> = ({ onClose }) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(getTableroId);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const choose = (id: string) => {
    setSelected(id);
    setTableroId(id);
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
        style={{
          background: 'linear-gradient(180deg, rgba(28,16,48,0.98) 0%, rgba(11,6,20,0.98) 100%)',
          border: '1px solid rgba(255,214,10,0.3)'
        }}
      >
        <header className="flex flex-col gap-2">
          <h2 id={titleId} className="font-display text-2xl uppercase tracking-wide" style={{ color: 'var(--color-gold-light)' }}>
            <span aria-hidden className="mr-2">🏠</span>Elegí tu tablero
          </h2>
          <p className="text-sm" style={{ color: 'rgba(248,245,255,0.75)' }}>Solo cambia el fondo de la mesa en este navegador.</p>
        </header>

        <div role="radiogroup" aria-label="Tipo de tablero" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TABLEROS.map(t => {
            const isSelected = selected === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => choose(t.id)}
                className={`flex min-h-11 flex-col gap-3 rounded-xl p-3 text-left transition-colors ${FOCUS_RING}`}
                style={{
                  background: isSelected ? 'rgba(255,214,10,0.12)' : 'rgba(255,255,255,0.03)',
                  border: `2px solid ${isSelected ? 'var(--color-gold)' : 'rgba(255,214,10,0.2)'}`
                }}
              >
                <span className="h-20 w-full rounded-lg" aria-hidden style={{ background: t.surface, border: '4px solid var(--color-mahogany-light)' }} />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-display text-base uppercase tracking-wide" style={{ color: 'var(--color-gold-light)' }}>{t.name}</span>
                  {isSelected && <span aria-hidden className="font-bold" style={{ color: 'var(--color-gold)' }}>✓</span>}
                </span>
                <span className="text-xs" style={{ color: 'rgba(248,245,255,0.7)' }}>{t.description}</span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-11 items-center rounded-xl px-6 font-display text-sm uppercase tracking-[0.12em] ${FOCUS_RING}`}
            style={PRIMARY_STYLE}
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
