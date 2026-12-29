import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CLASSIC_LOCKED_CARD_NAMES,
  createClassicDeck,
  defaultDeck,
  validateDeck,
  type Card,
  type CardType
} from '@wtk/shared';
import { GameCard } from './board/GameCard';
import { DeckPreview3D } from './DeckPreview3D';
import { CardEditor } from './CardEditor';

// Selector de mazos: "Clásico" (catálogo oficial con cartas bloqueadas) y
// "Custom" (todas las cartas permitidas y editables para esta mesa).
//
// Espaciado: escala de 8px. Accesibilidad: radiogroup con aria-checked,
// diálogo modal con foco inicial, Escape para cerrar y objetivos de 44px.

type DeckKind = 'clasico' | 'custom';

interface DeckPickerProps {
  initialDeck: Card[];
  onSave: (deck: Card[]) => void;
  onClose: () => void;
}

// `bg` es el gris de fondo de cada imagen de concepto: se usa como fondo del
// contenedor para que el recuadro de la imagen no se note.
const DECK_OPTIONS: Record<DeckKind, { name: string; tagline: string; image: string; alt: string; motion: string; bg: string }> = {
  clasico: {
    name: 'Clásico',
    tagline: 'El catálogo oficial, con cartas bloqueadas.',
    image: '/mazos/clasico.png',
    alt: 'Cajas blancas de mazo, una cerrada y otras dos abriéndose',
    motion: 'anim-deck-rise',
    bg: '#999999'
  },
  custom: {
    name: 'Custom',
    tagline: 'Todas las cartas permitidas. Vos elegís.',
    image: '/mazos/custom.png',
    alt: 'Cartas blancas en abanico junto a una caja de mazo abierta',
    motion: 'anim-deck-fan',
    bg: '#b2b2b2'
  }
};

const TYPE_LABEL: Record<CardType, string> = {
  suspect: 'Sospechosos',
  weapon: 'Armas',
  place: 'Lugares'
};

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]';

const INPUT_STYLE = { background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,214,10,0.3)', color: 'var(--color-cream)' } as const;
const GHOST_STYLE = { background: 'rgba(255,214,10,0.12)', color: 'var(--color-gold-light)', border: '1px solid rgba(255,214,10,0.35)' } as const;
const PRIMARY_STYLE = { background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#0b0614' } as const;
const HEADING_STYLE = { color: 'var(--color-gold-light)' } as const;
const MUTED_TEXT = { color: 'rgba(248,245,255,0.75)' } as const;

function sameDeck(a: Card[], b: Card[]): boolean {
  if (a.length !== b.length) return false;
  const key = (c: Card) => `${c.type}:${c.name}`;
  const setB = new Set(b.map(key));
  return a.every(c => setB.has(key(c)));
}

export const DeckPicker: React.FC<DeckPickerProps> = ({ initialDeck, onSave, onClose }) => {
  const ids = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  const [selected, setSelected] = useState<DeckKind>(() =>
    sameDeck(initialDeck, createClassicDeck()) ? 'clasico' : 'custom'
  );
  const [customDeck, setCustomDeck] = useState<Card[]>(() => initialDeck.map(c => ({ ...c })));
  const [filter, setFilter] = useState<'all' | CardType>('all');
  const [search, setSearch] = useState('');
  // Editor de carta abierto: `index` null = carta nueva; `type` = categoría inicial.
  const [editing, setEditing] = useState<{ index: number | null; type: CardType } | null>(null);

  // Foco inicial dentro del diálogo.
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  // Escape cierra el selector, salvo que haya un editor de carta encima (ese se cierra solo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, editing]);

  // Vista previa y carrusel según el mazo elegido.
  const carouselItems: { card: Card; locked: boolean; key: string }[] =
    selected === 'clasico'
      ? defaultDeck.map((card, i) => ({
          card: { ...card },
          locked: CLASSIC_LOCKED_CARD_NAMES.includes(card.name),
          key: `c-${i}`
        }))
      : customDeck.map((card, i) => ({ card, locked: false, key: `u-${i}` }));

  const unlockedCount = carouselItems.filter(item => !item.locked).length;

  // Solo se ofrecen las categorías que tiene el mazo elegido. Si el filtro
  // deja de existir (p. ej. se borraron todas las armas), vuelve a "Todas".
  const presentTypes = (['suspect', 'weapon', 'place'] as CardType[]).filter(type =>
    carouselItems.some(item => item.card.type === type)
  );
  const activeFilter = filter !== 'all' && presentTypes.includes(filter) ? filter : 'all';
  // Búsqueda sin distinguir mayúsculas ni tildes ("cafe" encuentra "Café").
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const query = normalize(search);
  const visibleItems = carouselItems.filter(
    item =>
      (activeFilter === 'all' || item.card.type === activeFilter) &&
      (query === '' || normalize(item.card.name).includes(query))
  );
  const customCheck = validateDeck(customDeck);
  const canSave = selected === 'clasico' || customCheck.valid;

  const removeCard = (index: number) => {
    setCustomDeck(prev => prev.filter((_, i) => i !== index));
  };
  const saveCard = (card: Card) => {
    if (!editing) return;
    setCustomDeck(prev =>
      editing.index === null ? [...prev, card] : prev.map((c, i) => (i === editing.index ? card : c))
    );
    setEditing(null);
  };

  const handleSave = () => {
    if (!canSave) return;
    onSave(selected === 'clasico' ? createClassicDeck() : customDeck.map(c => ({ ...c })));
  };

  const option = DECK_OPTIONS[selected];

  const renderEditorColumn = (type: CardType) => {
    const cards = customDeck.map((card, index) => ({ card, index })).filter(({ card }) => card.type === type);
    return (
      <section className="flex flex-col rounded-xl p-4" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,214,10,0.2)' }}>
        <div className="mb-4 flex items-center justify-between gap-2 border-b pb-4" style={{ borderColor: 'rgba(255,214,10,0.2)' }}>
          <h4 className="font-display text-base uppercase tracking-wide" style={HEADING_STYLE}>
            {TYPE_LABEL[type]}
          </h4>
          <button
            type="button"
            onClick={() => setEditing({ index: null, type })}
            className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-bold transition-colors ${FOCUS_RING}`}
            style={GHOST_STYLE}
          >
            + Agregar
          </button>
        </div>
        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
          {cards.length === 0 ? (
            <p className="py-4 text-center text-sm italic" style={MUTED_TEXT}>No hay cartas en esta categoría.</p>
          ) : (
            cards.map(({ card, index }) => (
              <div key={index} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ index, type: card.type })}
                  aria-label={`Editar carta ${card.name || index + 1} (${TYPE_LABEL[type]})`}
                  className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition-colors ${FOCUS_RING}`}
                  style={INPUT_STYLE}
                >
                  {card.image ? (
                    <img src={card.image} alt="" aria-hidden className="h-8 w-8 shrink-0 rounded object-cover" />
                  ) : (
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-base" style={{ background: 'rgba(255,255,255,0.08)' }}>🃏</span>
                  )}
                  <span className="truncate">{card.name || <em style={MUTED_TEXT}>Sin título</em>}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeCard(index)}
                  className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${FOCUS_RING}`}
                  style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.4)' }}
                  aria-label={`Borrar carta ${card.name || index + 1}`}
                  title="Borrar carta"
                >
                  <span aria-hidden>🗑️</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl focus:outline-none"
        style={{ background: 'linear-gradient(180deg, rgba(28,16,48,0.98), rgba(11,6,20,0.98))', border: '1px solid rgba(255,214,10,0.35)' }}
      >
        <header className="flex items-start justify-between gap-4 p-6" style={{ borderBottom: '1px solid rgba(255,214,10,0.2)' }}>
          <div className="flex flex-col gap-2">
            <h2 id={`${ids}-title`} className="font-display text-3xl uppercase tracking-wide" style={HEADING_STYLE}>
              Elegí tu mazo
            </h2>
            <p className="text-[15px]" style={MUTED_TEXT}>Los cambios solo afectan a esta mesa.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de mazo"
            className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold transition-colors ${FOCUS_RING}`}
            style={GHOST_STYLE}
          >
            <span aria-hidden>✕</span>
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
          {/* Selector de mazo */}
          <div role="radiogroup" aria-label="Tipo de mazo" className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2">
            {(Object.keys(DECK_OPTIONS) as DeckKind[]).map(kind => {
              const opt = DECK_OPTIONS[kind];
              const isSelected = selected === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setSelected(kind);
                    setFilter('all');
                  }}
                  className={`flex items-center gap-4 rounded-2xl p-4 text-left transition-all duration-200 motion-reduce:transition-none hover:-translate-y-0.5 ${FOCUS_RING}`}
                  style={{
                    background: isSelected ? 'rgba(255,214,10,0.12)' : 'rgba(0,0,0,0.3)',
                    border: `2px solid ${isSelected ? 'var(--color-gold)' : 'rgba(255,214,10,0.2)'}`,
                    boxShadow: isSelected ? '0 0 24px rgba(255,214,10,0.3)' : 'none'
                  }}
                >
                  <img src={opt.image} alt="" aria-hidden className="h-20 w-28 shrink-0 rounded-xl object-contain" style={{ background: opt.bg }} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-display text-xl uppercase tracking-wide" style={HEADING_STYLE}>{opt.name}</span>
                    <span className="text-sm" style={MUTED_TEXT}>{opt.tagline}</span>
                  </span>
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black"
                    style={isSelected ? PRIMARY_STYLE : { border: '1px solid rgba(255,214,10,0.4)', color: 'transparent' }}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>

          {/* Vista previa animada */}
          <DeckPreview3D kind={selected} />

          {/* Resumen */}
          <p className="text-center text-[15px]" style={MUTED_TEXT} aria-live="polite">
            <span className="font-bold" style={HEADING_STYLE}>Mazo {option.name}:</span>{' '}
            {unlockedCount} cartas disponibles
            {selected === 'clasico' && ` · ${carouselItems.length - unlockedCount} bloqueada`}
          </p>

          {/* Carrusel de cartas */}
          <div className="shrink-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg uppercase tracking-wide" style={HEADING_STYLE}>
                Cartas del mazo
              </h3>
              <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar carta…"
                aria-label="Buscar carta por nombre"
                className={`min-h-11 w-48 rounded-xl px-3 text-sm ${FOCUS_RING}`}
                style={{ background: 'rgba(0,0,0,0.35)', color: 'var(--color-cream)', border: '1px solid rgba(255,214,10,0.35)' }}
              />
              <label className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--color-gold-light)' }}>
                <span>Categoría</span>
                <select
                  value={activeFilter}
                  onChange={e => setFilter(e.target.value as 'all' | CardType)}
                  className={`min-h-11 rounded-xl px-3 text-sm font-bold ${FOCUS_RING}`}
                  style={{ background: 'rgba(0,0,0,0.35)', color: 'var(--color-cream)', border: '1px solid rgba(255,214,10,0.35)' }}
                >
                  <option value="all">Todas</option>
                  {presentTypes.map(type => (
                    <option key={type} value={type}>{TYPE_LABEL[type]}</option>
                  ))}
                </select>
              </label>
              </div>
            </div>
            <ul
              tabIndex={0}
              aria-label={`Cartas del mazo ${option.name}. Desplazate con las flechas.`}
              className={`flex snap-x snap-mandatory gap-4 overflow-x-auto rounded-2xl p-4 pb-5 ${FOCUS_RING}`}
              style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,214,10,0.2)' }}
            >
              {visibleItems.map(item => (
                <li key={item.key} className="relative shrink-0 snap-start">
                  <GameCard card={item.card} size="md" discarded={item.locked} />
                  {item.locked && (
                    <span
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-sm"
                      style={{ background: 'rgba(11,6,20,0.9)', border: '1px solid rgba(255,214,10,0.5)' }}
                    >
                      <span aria-hidden>🔒</span>
                      <span className="sr-only">Bloqueada en el mazo Clásico</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Editor (solo Custom) */}
          {selected === 'custom' && (
            <div className="flex flex-col gap-4">
              <h3 className="font-display text-lg uppercase tracking-wide" style={HEADING_STYLE}>Editar cartas</h3>
              {!customCheck.valid && (
                <p role="alert" className="text-sm font-semibold" style={{ color: '#fca5a5' }}>
                  {customCheck.error}
                </p>
              )}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {renderEditorColumn('suspect')}
                {renderEditorColumn('weapon')}
                {renderEditorColumn('place')}
              </div>
            </div>
          )}
        </div>

        <footer className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2" style={{ borderTop: '1px solid rgba(255,214,10,0.2)' }}>
          <button
            type="button"
            onClick={onClose}
            className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold transition-colors ${FOCUS_RING}`}
            style={GHOST_STYLE}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className={`flex h-12 items-center justify-center rounded-xl font-display text-base uppercase tracking-[0.12em] transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            style={PRIMARY_STYLE}
          >
            Usar este mazo
          </button>
        </footer>
      </div>
      {editing && (
        <CardEditor
          key={editing.index ?? 'nueva'}
          initial={editing.index === null ? null : customDeck[editing.index] ?? null}
          defaultType={editing.type}
          takenNames={customDeck.filter((_, i) => i !== editing.index).map(c => c.name)}
          onSave={saveCard}
          onCancel={() => setEditing(null)}
        />
      )}
    </div>
  );
};
