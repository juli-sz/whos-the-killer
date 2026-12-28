// Tableros: solo cambian el fondo de la mesa de juego. Son una preferencia de
// cada navegador (localStorage), no del servidor: no alteran reglas ni se
// sincronizan con los demás jugadores.

export interface TableroOption {
  id: string;
  name: string;
  description: string;
  // Fondo CSS completo: se pone inline en la superficie de la mesa.
  surface: string;
}

export const TABLEROS: readonly TableroOption[] = [
  {
    id: 'fieltro',
    name: 'Fieltro',
    description: 'El verde clásico de la mesa de póker.',
    surface:
      'radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.03) 0%, transparent 70%), repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 4px), repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 4px), #0e3b4a'
  },
  {
    id: 'caoba',
    name: 'Caoba',
    description: 'Madera oscura con reflejos cálidos.',
    surface:
      'radial-gradient(ellipse at 30% 20%, rgba(255,214,10,0.10) 0%, transparent 60%), repeating-linear-gradient(90deg, transparent, transparent 6px, rgba(0,0,0,0.12) 6px, rgba(0,0,0,0.12) 7px), #4a2a16'
  },
  {
    id: 'noche',
    name: 'Noche',
    description: 'Azul profundo, para partidas a oscuras.',
    surface:
      'radial-gradient(ellipse at 50% 30%, rgba(160,120,255,0.18) 0%, transparent 65%), #1a1647'
  }
] as const;

const STORAGE_KEY = 'wtk-tablero';
// Superficie que ve quien nunca eligió una en este navegador.
const DEFAULT_ID = 'fieltro';

export function getTableroId(): string {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    return TABLEROS.some(t => t.id === stored) ? (stored as string) : DEFAULT_ID;
  } catch {
    // Almacenamiento bloqueado (modo privado, cookies off): usar el valor por defecto.
    return DEFAULT_ID;
  }
}

export function setTableroId(id: string): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, id);
  } catch {
    // Sin persistencia: la elección dura lo que dura la pestaña.
  }
}

export function getTablero(): TableroOption {
  const id = getTableroId();
  return TABLEROS.find(t => t.id === id) ?? TABLEROS[0];
}
