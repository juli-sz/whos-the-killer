import React, { useEffect, useId, useRef, useState } from 'react';
import { CARD_IMAGE_MAX_SIDE, MAX_CARD_IMAGE_CHARS, type Card, type CardType } from '@wtk/shared';
import { GameCard } from './board/GameCard';

// Editor de una carta del mazo custom: título, categoría e imagen opcional.
// Se abre encima del selector de mazo; al guardar devuelve la carta ya validada.

const TYPE_LABEL: Record<CardType, string> = {
  suspect: 'Sospechosos',
  weapon: 'Armas',
  place: 'Lugares'
};

const MAX_NAME_LENGTH = 32;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]';
const INPUT_STYLE = { background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,214,10,0.3)', color: 'var(--color-cream)' } as const;
const GHOST_STYLE = { background: 'rgba(255,214,10,0.12)', color: 'var(--color-gold-light)', border: '1px solid rgba(255,214,10,0.35)' } as const;
const PRIMARY_STYLE = { background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#0b0614' } as const;
const HEADING_STYLE = { color: 'var(--color-gold-light)' } as const;
const LABEL_STYLE = { color: 'var(--color-gold-light)' } as const;

interface CardEditorProps {
  /** Carta a editar, o `null` para crear una nueva. */
  initial: Card | null;
  /** Categoría preseleccionada al crear. */
  defaultType: CardType;
  /** Nombres ya usados por las otras cartas (la propia se excluye). */
  takenNames: string[];
  onSave: (card: Card) => void;
  onCancel: () => void;
}

/** Reduce la imagen a un JPEG chico para que el mazo viaje por socket. */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, CARD_IMAGE_MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('No se pudo procesar la imagen'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Calidad decreciente hasta entrar en el tope de caracteres.
      for (const quality of [0.85, 0.7, 0.5]) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= MAX_CARD_IMAGE_CHARS) return resolve(dataUrl);
      }
      reject(new Error('La imagen es demasiado compleja. Probá con una más simple.'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}

export const CardEditor: React.FC<CardEditorProps> = ({ initial, defaultType, takenNames, onSave, onCancel }) => {
  const ids = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<CardType>(initial?.type ?? defaultType);
  const [image, setImage] = useState<string | undefined>(initial?.image);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const trimmed = name.trim();
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const duplicate = trimmed !== '' && takenNames.some(n => normalize(n) === normalize(trimmed));

  const preview: Card = { name: trimmed || 'Vista previa', type, image };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setImage(await compressImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la imagen');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = () => {
    if (!trimmed) return setError('La carta necesita un título');
    if (duplicate) return setError('Ya existe una carta con ese título');
    onSave({ name: trimmed, type, ...(image ? { image } : {}) });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl shadow-2xl focus:outline-none"
        style={{ background: 'linear-gradient(180deg, rgba(28,16,48,0.98), rgba(11,6,20,0.98))', border: '1px solid rgba(255,214,10,0.35)' }}
      >
        <header className="flex items-center justify-between gap-4 p-6" style={{ borderBottom: '1px solid rgba(255,214,10,0.2)' }}>
          <h2 id={`${ids}-title`} className="font-display text-2xl uppercase tracking-wide" style={HEADING_STYLE}>
            {initial ? 'Editar carta' : 'Nueva carta'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar editor de carta"
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-full font-bold ${FOCUS_RING}`}
            style={GHOST_STYLE}
          >
            <span aria-hidden>✕</span>
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
          <div className="flex items-start gap-5">
            <div className="shrink-0">
              <GameCard card={preview} size="lg" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <label htmlFor={`${ids}-name`} className="text-sm font-bold" style={LABEL_STYLE}>Título</label>
              <input
                id={`${ids}-name`}
                type="text"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                onChange={e => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="Ej: Café de Lima"
                className={`h-11 w-full rounded-xl px-4 text-[15px] font-medium ${FOCUS_RING}`}
                style={INPUT_STYLE}
              />
              <label htmlFor={`${ids}-type`} className="text-sm font-bold" style={LABEL_STYLE}>Categoría</label>
              <select
                id={`${ids}-type`}
                value={type}
                onChange={e => setType(e.target.value as CardType)}
                className={`h-11 w-full rounded-xl px-3 text-[15px] font-bold ${FOCUS_RING}`}
                style={INPUT_STYLE}
              >
                {(Object.keys(TYPE_LABEL) as CardType[]).map(t => (
                  <option key={t} value={t}>{TYPE_LABEL[t]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-sm font-bold" style={LABEL_STYLE}>Imagen (opcional)</span>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                id={`${ids}-file`}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={e => void handleFile(e.target.files?.[0])}
              />
              <label
                htmlFor={`${ids}-file`}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-sm font-bold ${FOCUS_RING} ${busy ? 'opacity-50' : ''}`}
                style={GHOST_STYLE}
              >
                {busy ? 'Procesando…' : image ? 'Cambiar imagen' : 'Subir imagen'}
              </label>
              {image && (
                <button
                  type="button"
                  onClick={() => setImage(undefined)}
                  className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-bold ${FOCUS_RING}`}
                  style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.4)', color: '#fca5a5' }}
                >
                  Quitar imagen
                </button>
              )}
            </div>
          </div>

          {(error || duplicate) && (
            <p role="alert" className="text-sm font-semibold" style={{ color: '#fca5a5' }}>
              {error ?? 'Ya existe una carta con ese título'}
            </p>
          )}
        </div>

        <footer className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2" style={{ borderTop: '1px solid rgba(255,214,10,0.2)' }}>
          <button
            type="button"
            onClick={onCancel}
            className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold ${FOCUS_RING}`}
            style={GHOST_STYLE}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!trimmed || duplicate || busy}
            className={`flex h-12 items-center justify-center rounded-xl font-display text-base uppercase tracking-[0.12em] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING}`}
            style={PRIMARY_STYLE}
          >
            Guardar carta
          </button>
        </footer>
      </div>
    </div>
  );
};
