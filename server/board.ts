// ─────────────────────────────────────────────────────────────────────────────
// Tablero de juego: grilla de 24 columnas × 25 filas (la del Cluedo clásico,
// deducida del plano de referencia), salas, pasadizos y puntos de partida.
//
// Es la única fuente de verdad del movimiento: el servidor calcula qué destinos
// son alcanzables y valida cada movimiento. Los clientes solo dibujan.
//
// Reglas (ver CLAUDE.md §4 y el registro de decisiones en el commit):
//  · Un paso = pasar a una casilla de pasillo. Entrar o salir de una sala no
//    cuenta como paso, y dentro de una sala no se cuentan pasos.
//  · En tu turno tirás dos dados de 6 y te movés exactamente esa cantidad de
//    pasos; a una sala se puede entrar aunque sobren. Entrar termina el movimiento.
//  · Alternativa al dado: si estás en una sala con pasadizo, podés usarlo
//    para ir a la sala conectada (Estudio ↔ Cocina, Lounge ↔ Conservatorio).
//  · Un pasillo es "puerta" de una sala si está pegado a una de sus casillas.
//
// Nota: la geometría sale del plano de referencia a ojo; si una puerta o un
// pasillo quedó corrido, se corrige acá y no en el cliente.
// ─────────────────────────────────────────────────────────────────────────────

export const BOARD_COLS = 24;
export const BOARD_ROWS = 25;

export type RoomId =
  | 'study' | 'hall' | 'lounge'
  | 'library' | 'billiard' | 'dining'
  | 'conservatory' | 'ballroom' | 'kitchen'
  | 'accusation';

export interface RoomDef {
  id: RoomId;
  name: string;
  /** Código de una letra usado en la grilla que viaja al cliente. */
  code: string;
  /** Rango inclusivo de columnas y filas que ocupa la sala. */
  cols: [number, number];
  rows: [number, number];
}

export const ROOMS: readonly RoomDef[] = [
  { id: 'study', name: 'Despacho', code: 'A', cols: [0, 5], rows: [0, 3] },
  { id: 'hall', name: 'Vestíbulo', code: 'B', cols: [9, 14], rows: [0, 6] },
  { id: 'lounge', name: 'Salón', code: 'C', cols: [17, 23], rows: [0, 5] },
  { id: 'library', name: 'Biblioteca', code: 'D', cols: [0, 6], rows: [6, 10] },
  { id: 'dining', name: 'Comedor', code: 'E', cols: [16, 23], rows: [9, 15] },
  { id: 'billiard', name: 'Sala de billar', code: 'F', cols: [0, 5], rows: [12, 16] },
  { id: 'ballroom', name: 'Sala de baile', code: 'G', cols: [8, 15], rows: [17, 23] },
  { id: 'conservatory', name: 'Invernadero', code: 'H', cols: [0, 5], rows: [19, 23] },
  { id: 'kitchen', name: 'Cocina', code: 'I', cols: [18, 23], rows: [18, 23] },
  // En el centro: acá (y solo acá) se arriesga la acusación final. No es una carta.
  { id: 'accusation', name: 'Sala de acusación', code: 'J', cols: [9, 13], rows: [10, 14] }
] as const;

/** Pasadizos secretos: pares de salas unidas por las esquinas. */
export const PASSAGES: Readonly<Partial<Record<RoomId, RoomId>>> = {
  study: 'kitchen',
  kitchen: 'study',
  lounge: 'conservatory',
  conservatory: 'lounge'
};

/** Puntos de partida (las casillas marcadas con cuadrado negro del plano). */
export const START_CELLS: readonly [number, number][] = [
  [6, 0],
  [16, 0],
  [23, 7],
  [23, 17],
  [0, 18],
  [9, 24],
  [14, 24]
];

const CLUE_CENTER = { cols: [9, 13] as const, rows: [8, 14] as const };

// Filas y columnas de pasillo. Las salas tienen prioridad sobre el pasillo.
const CORRIDOR_COLS: readonly [number, number][] = [[6, 8], [15, 16]];
const CORRIDOR_ROWS: readonly number[] = [4, 5, 6, 7, 8, 11, 15, 16, 17, 18];
const BOTTOM_CORRIDOR = { row: 24, cols: [6, 16] as const };

const inRange = (v: number, [a, b]: readonly [number, number]) => v >= a && v <= b;

/** Tipo de cada casilla: '#' vacío, '.' pasillo, o la letra de la sala. */
function buildGrid(): string[][] {
  const grid: string[][] = [];
  for (let row = 0; row < BOARD_ROWS; row++) {
    const line: string[] = [];
    for (let col = 0; col < BOARD_COLS; col++) {
      const room = ROOMS.find(r => inRange(col, r.cols) && inRange(row, r.rows));
      if (room) {
        line.push(room.code);
        continue;
      }
      if (inRange(col, CLUE_CENTER.cols) && inRange(row, CLUE_CENTER.rows)) {
        line.push('#');
        continue;
      }
      const isCorridor =
        CORRIDOR_COLS.some(c => inRange(col, c)) ||
        CORRIDOR_ROWS.includes(row) ||
        (row === BOTTOM_CORRIDOR.row && inRange(col, BOTTOM_CORRIDOR.cols));
      line.push(isCorridor ? '.' : '#');
    }
    grid.push(line);
  }
  return grid;
}

const GRID = buildGrid();

/** Lo que el cliente necesita para dibujar el tablero (sin lógica). */
export interface BoardLayout {
  cols: number;
  rows: number;
  /** Una cadena por fila; cada carácter es '#', '.' o el código de una sala. */
  grid: string[];
  rooms: { id: RoomId; name: string; code: string }[];
  starts: [number, number][];
  /** Pasadizos: sala de origen → sala de destino. */
  passages: Partial<Record<RoomId, RoomId>>;
}

export const BOARD_LAYOUT: BoardLayout = {
  cols: BOARD_COLS,
  rows: BOARD_ROWS,
  grid: GRID.map(line => line.join('')),
  rooms: ROOMS.map(r => ({ id: r.id, name: r.name, code: r.code })),
  starts: START_CELLS.map(([c, r]) => [c, r] as [number, number]),
  passages: PASSAGES
};

// ── Posiciones ───────────────────────────────────────────────────────────────
// Una posición es una cadena: "c:col,row" para una casilla o "r:id" para una sala.
// Así se guarda y se envía tal cual, y el cliente la usa como clave.

export type PawnKey = string;

export const cellKey = (col: number, row: number): PawnKey => `c:${col},${row}`;
export const roomKey = (id: RoomId): PawnKey => `r:${id}`;

export function parseKey(key: PawnKey): { kind: 'cell'; col: number; row: number } | { kind: 'room'; id: RoomId } | null {
  if (key.startsWith('r:')) {
    const id = key.slice(2) as RoomId;
    return ROOMS.some(r => r.id === id) ? { kind: 'room', id } : null;
  }
  if (key.startsWith('c:')) {
    const [c, r] = key.slice(2).split(',').map(Number);
    if (Number.isInteger(c) && Number.isInteger(r) && c! >= 0 && c! < BOARD_COLS && r! >= 0 && r! < BOARD_ROWS) {
      return { kind: 'cell', col: c!, row: r! };
    }
  }
  return null;
}

function isCorridor(col: number, row: number): boolean {
  return GRID[row]?.[col] === '.';
}

function roomAt(col: number, row: number): RoomId | null {
  const code = GRID[row]?.[col];
  if (!code || code === '.' || code === '#') return null;
  return ROOMS.find(r => r.code === code)?.id ?? null;
}

/** Casillas de pasillo pegadas a una sala: sus puertas. */
const doorsByRoom: Record<RoomId, [number, number][]> = {
  study: [], hall: [], lounge: [], library: [], dining: [], billiard: [], ballroom: [], conservatory: [], kitchen: [], accusation: []
};
for (let row = 0; row < BOARD_ROWS; row++) {
  for (let col = 0; col < BOARD_COLS; col++) {
    if (!isCorridor(col, row)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const room = roomAt(col + dc, row + dr);
      if (room) doorsByRoom[room].push([col, row]);
    }
  }
}

/**
 * Destinos posibles al sacar `steps` en el dado, recorriendo todas las
 * trayectorias que no repiten casilla ni sala:
 *  · una casilla de pasillo vale solo si se llega con EXACTAMENTE `steps` pasos;
 *  · una sala vale si se llega con `steps` o menos (no hace falta número justo,
 *    como en el Cluedo).
 * Costo: entrar a una casilla de pasillo = 1 paso; entrar a una sala = 0.
 * Entrar a una sala termina el movimiento: no se la cruza para salir por otra
 * puerta (además de ser la regla, cruzarlas hace explotar las combinaciones).
 * `occupied`: casillas ocupadas por otros peones (bloquean pasillo y puertas).
 */
export function reachableFrom(
  from: PawnKey,
  steps: number,
  occupied: ReadonlySet<PawnKey> = new Set(),
  walked: readonly PawnKey[] = []
): PawnKey[] {
  if (!parseKey(from)) return [];

  const found = new Set<PawnKey>();
  const visited = new Set<PawnKey>([...walked, from]);

  const walk = (key: PawnKey, used: number) => {
    for (const next of neighbors(key)) {
      if (visited.has(next.key)) continue;
      // Un peón no puede caer ni pasar por una casilla (ni puerta) ocupada por otro.
      if (next.kind === 'cell' && occupied.has(next.key)) continue;
      const total = used + (next.kind === 'cell' ? 1 : 0);
      if (total > steps) continue;
      if (next.kind === 'room' || total === steps) found.add(next.key);
      if (next.kind === 'room') continue;
      visited.add(next.key);
      walk(next.key, total);
      visited.delete(next.key);
    }
  };

  walk(from, 0);
  return [...found];
}

function neighbors(key: PawnKey): { key: PawnKey; kind: 'cell' | 'room' }[] {
  const pos = parseKey(key);
  if (!pos) return [];
  const out: { key: PawnKey; kind: 'cell' | 'room' }[] = [];

  if (pos.kind === 'room') {
    // Salir de una sala: a cualquiera de sus puertas.
    for (const [c, r] of doorsByRoom[pos.id]) out.push({ key: cellKey(c, r), kind: 'cell' });
    return out;
  }

  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const c = pos.col + dc;
    const r = pos.row + dr;
    if (c < 0 || c >= BOARD_COLS || r < 0 || r >= BOARD_ROWS) continue;
    if (isCorridor(c, r)) {
      out.push({ key: cellKey(c, r), kind: 'cell' });
    } else {
      const room = roomAt(c, r);
      if (room) out.push({ key: roomKey(room), kind: 'room' });
    }
  }
  return out;
}

export type StepDirection = 'up' | 'down' | 'left' | 'right';

const DIRECTIONS: Record<StepDirection, readonly [number, number]> = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]
};

export const isDirection = (v: unknown): v is StepDirection => typeof v === 'string' && Object.hasOwn(DIRECTIONS, v);

/**
 * Posición a la que lleva un paso con el teclado, o null si no se puede ir.
 * Dentro de una sala no se camina: la flecha saca el peón por la puerta libre
 * del medio de ese lado.
 */
export function stepTarget(from: PawnKey, dir: StepDirection, occupied: ReadonlySet<PawnKey> = new Set()): PawnKey | null {
  const pos = parseKey(from);
  if (!pos) return null;
  const [dc, dr] = DIRECTIONS[dir];

  if (pos.kind === 'room') {
    const code = ROOMS.find(r => r.id === pos.id)!.code;
    // Puerta de ese lado: la casilla "de atrás" (hacia la sala) es parte de ella.
    const doors = doorsByRoom[pos.id].filter(
      ([c, r]) => GRID[r - dr]?.[c - dc] === code && !occupied.has(cellKey(c, r))
    );
    const door = doors[Math.floor(doors.length / 2)];
    return door ? cellKey(door[0], door[1]) : null;
  }

  const c = pos.col + dc, r = pos.row + dr;
  if (isCorridor(c, r)) return occupied.has(cellKey(c, r)) ? null : cellKey(c, r);
  const room = roomAt(c, r);
  return room ? roomKey(room) : null;
}

/** Sala a la que se puede viajar por pasadizo desde `key`, o null. */
export function passageTarget(key: PawnKey): RoomId | null {
  const pos = parseKey(key);
  if (!pos || pos.kind !== 'room') return null;
  return PASSAGES[pos.id] ?? null;
}

/** Casilla inicial para el jugador número `index` (cicla si hay más jugadores que puntos). */
export function startKeyFor(index: number): PawnKey {
  const [c, r] = START_CELLS[index % START_CELLS.length]!;
  return cellKey(c, r);
}
