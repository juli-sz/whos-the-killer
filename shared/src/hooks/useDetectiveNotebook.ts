// ─────────────────────────────────────────────────────────────────────────────
// Libreta de pistas: marcas por carta, persistencia por mesa y auto-tachado.
// Origen: logica que estaba embebida en web/src/components/GameBoard.tsx
// (lineas 80-104), o sea reglas del juego dentro de un componente web
// (ver MIGRATION-AUDIT.md §5).
//
// Nota de diseno: se persiste en las acciones y no en un efecto separado. Un
// efecto de guardado corriendo en paralelo al de carga ya causo un bug real
// (pisaba las marcas recien leidas con un estado vacio). El ref `loadedKey`
// garantiza que no se guarde nada antes de terminar de cargar.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Card, KeyValueStorage, Mark, NotebookMarks } from '../types';
import { STORAGE_KEYS } from '../utils/constants';
import { isCardDiscarded, isCardOwned, nextMark } from '../utils/helpers';

export interface UseDetectiveNotebookOptions {
  roomId: string;
  userId: string;
  storage: KeyValueStorage;
  /** Cartas propias: se muestran tachadas y no se pueden ciclar. */
  myCards: Card[];
  /** Carta que te acaban de mostrar: se tacha sola. */
  revealedCard?: string | undefined;
}

export function useDetectiveNotebook({
  roomId,
  userId,
  storage,
  myCards,
  revealedCard
}: UseDetectiveNotebookOptions) {
  const [marks, setMarksState] = useState<NotebookMarks>({});
  const storageKey = STORAGE_KEYS.notebook(roomId, userId);

  // Espejo del estado: permite calcular el proximo valor sin efectos secundarios
  // dentro del updater de React (que StrictMode puede invocar dos veces).
  const marksRef = useRef<NotebookMarks>({});
  const loadedKey = useRef<string | null>(null);

  // Carga las marcas guardadas de esta mesa.
  useEffect(() => {
    let cancelled = false;
    loadedKey.current = null;

    const load = async () => {
      let loaded: NotebookMarks = {};
      try {
        const raw = await storage.getItem(storageKey);
        if (raw) loaded = JSON.parse(raw) as NotebookMarks;
      } catch {
        loaded = {};
      }
      if (cancelled) return;
      marksRef.current = loaded;
      loadedKey.current = storageKey;
      setMarksState(loaded);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [storageKey, storage]);

  const commit = useCallback(
    (next: NotebookMarks) => {
      marksRef.current = next;
      setMarksState(next);
      // No persistir hasta haber cargado: evita pisar datos existentes.
      if (loadedKey.current === storageKey) {
        void storage.setItem(storageKey, JSON.stringify(next));
      }
    },
    [storage, storageKey]
  );

  const setMark = useCallback(
    (cardName: string, mark: Mark) => {
      if (marksRef.current[cardName] === mark) return;
      commit({ ...marksRef.current, [cardName]: mark });
    },
    [commit]
  );

  /** Ciclo none → cross → check → none. Las cartas propias no se tocan. */
  const cycleMark = useCallback(
    (cardName: string) => {
      if (isCardOwned(myCards, cardName)) return;
      commit({ ...marksRef.current, [cardName]: nextMark(marksRef.current[cardName]) });
    },
    [commit, myCards]
  );

  const crossOut = useCallback((cardName: string) => setMark(cardName, 'cross'), [setMark]);

  const resetMarks = useCallback(() => commit({}), [commit]);

  /** Tachada en la libreta o propia. */
  const isDiscarded = useCallback(
    (cardName: string) => isCardDiscarded(marks, myCards, cardName),
    [marks, myCards]
  );

  // Auto-tachado: cuando alguien te desmiente mostrandote una carta.
  useEffect(() => {
    if (!revealedCard) return;
    if (marksRef.current[revealedCard] === 'cross') return;
    commit({ ...marksRef.current, [revealedCard]: 'cross' });
  }, [revealedCard, commit]);

  return { marks, setMark, cycleMark, crossOut, resetMarks, isDiscarded };
}

export type UseDetectiveNotebookReturn = ReturnType<typeof useDetectiveNotebook>;
