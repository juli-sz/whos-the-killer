import React, { useEffect, useMemo } from 'react';
import { avatarColorFor, initialsFor, type BoardLayout, type MovementState, type Player, type StepDirection } from '@wtk/shared';
import { getTablero } from '../tableros';
import { spritePasadizo, spritesDeSalas } from './muebles';
import { useZoomPan } from './useZoomPan';

// Mapa de juego en perspectiva isométrica. Dibuja la grilla que manda el
// servidor, los peones y los destinos válidos. No calcula nada del movimiento:
// solo muestra `reachable` y reporta el destino que elige el jugador.
//
// Capas (de abajo hacia arriba):
//   1. base   → piso fijo de cada casilla. Las iluminadas se oscurecen debajo.
//   2. levant → copia de cada casilla que se eleva y brilla cuando es destino.
//      Todas existen siempre (opacidad 0 si no son destino) para que la
//      transición de elevar/bajar sea continua en vez de montar/desmontar.
//   3. muebles → pixel art de cada sala (ver muebles.ts).
//   4. peones → fichas con transición de desplazamiento entre casillas.
//
// Accesibilidad: cada destino tiene un botón con nombre (la primera casilla de
// la sala u la casilla de pasillo); los peones se describen.

const TW = 40;       // ancho del rombo de una casilla
const TH = 20;       // alto del rombo
const THICK = 9;     // grosor visible del bloque de piso
const LIFT = 12;     // cuánto se eleva un destino
const PAD = 8;
const OPACIDAD_TAPANDO = 0.15; // sala con un peón detrás

const TEXTURA_POR_CODIGO: Record<string, string> = {
  pasillo: 'piso-pasillo',
  A: 'sala-A', B: 'sala-B', C: 'sala-C', D: 'sala-D', E: 'sala-E',
  F: 'sala-F', G: 'sala-G', H: 'sala-H', I: 'sala-I', J: 'sala-J'
};

// Flechas o WASD. En isométrico, "arriba" es la fila anterior (sube hacia la derecha).
const TECLAS: Record<string, StepDirection> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right'
};

/**
 * Dónde se dibuja la boca del pasadizo de cada sala (casilla libre de muebles).
 * El color identifica el par que está conectado.
 */
const PASADIZOS: Record<string, { col: number; row: number; color: string }> = {
  study: { col: 1.5, row: 3.2, color: '#ff7ad9' },
  kitchen: { col: 22.5, row: 22.3, color: '#ff7ad9' },
  lounge: { col: 21.4, row: 4.9, color: '#5ce1ff' },
  conservatory: { col: 3.4, row: 22.6, color: '#5ce1ff' }
};

const CSS = `
@keyframes wtk-bob { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-3px); } }
@keyframes wtk-glow { 0%,100% { stroke-opacity: .55; } 50% { stroke-opacity: 1; } }
@keyframes wtk-ring { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
.wtk-bob { animation: wtk-bob 1.8s ease-in-out infinite; }
.wtk-glow { animation: wtk-glow 1.8s ease-in-out infinite; }
.wtk-ring { animation: wtk-ring 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .wtk-bob, .wtk-glow, .wtk-ring { animation: none; }
}
`;

interface BoardMapProps {
  board: BoardLayout;
  players: Player[];
  pawns: Record<string, string>;
  movement: MovementState | undefined;
  /** Puede tocar destinos ahora (es su turno y le toca moverse). */
  canMove: boolean;
  currentPlayerId: string | undefined;
  onMove: (target: string) => void;
  onStep: (dir: StepDirection) => void;
  myId: string;
  /** Es su turno y todavía no tiró: puede usar el pasadizo de su sala. */
  canUsePassage: boolean;
  onUsePassage: () => void;
}

interface Tile {
  col: number;
  row: number;
  code: string;
  top: string;
  sides: string;
  /** Centro de la casilla en pantalla (sobre el piso, sin elevar). */
  cx: number;
  cy: number;
}

interface Pt { x: number; y: number }

export const BoardMap: React.FC<BoardMapProps> = ({ board, players, pawns, movement, canMove, currentPlayerId, onMove, onStep, myId, canUsePassage, onUsePassage }) => {
  const base = import.meta.env.BASE_URL;
  const roomById = useMemo(() => Object.fromEntries(board.rooms.map(r => [r.id, r])), [board.rooms]);
  const roomCodeById = useMemo(() => Object.fromEntries(board.rooms.map(r => [r.id, r.code])), [board.rooms]);

  // Origen de la proyección: deja margen para que la sala de más arriba no se corte.
  const ox = board.rows * TW / 2 + PAD;
  const oy = PAD + LIFT;
  const width = (board.cols + board.rows) * TW / 2 + PAD * 2;
  const height = (board.cols + board.rows) * TH / 2 + oy + THICK + PAD;

  // Coordenadas de grilla (gx, gy) → pantalla. Cada casilla ocupa [c,c+1]×[r,r+1].
  const iso = (gx: number, gy: number): Pt => ({ x: (gx - gy) * TW / 2 + ox, y: (gx + gy) * TH / 2 + oy });

  const tiles = useMemo<Tile[]>(() => {
    const out: Tile[] = [];
    board.grid.forEach((line, row) => {
      [...line].forEach((ch, col) => {
        if (ch === '#') return;
        const t = iso(col, row), r = iso(col + 1, row), b = iso(col + 1, row + 1), l = iso(col, row + 1);
        const pts = (...ps: Pt[]) => ps.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        // Caras frontales visibles: la izquierda y la derecha, bajando THICK.
        const sides =
          pts(l, b, { x: b.x, y: b.y + THICK }, { x: l.x, y: l.y + THICK }) + '|' +
          pts(b, r, { x: r.x, y: r.y + THICK }, { x: b.x, y: b.y + THICK });
        const c = iso(col + 0.5, row + 0.5);
        out.push({ col, row, code: ch === '.' ? 'pasillo' : ch, top: pts(t, r, b, l), sides, cx: c.x, cy: c.y });
      });
    });
    // Orden de pintado: atrás (suma pequeña) primero, así lo de adelante tapa a lo de atrás.
    return out.sort((a, b) => (a.col + a.row) - (b.col + b.row) || a.col - b.col);
    // iso depende solo de dimensiones ya incluidas en la clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.grid, ox, oy]);

  const reachable = useMemo(() => new Set(canMove && movement?.phase === 'move' ? movement.reachable : []), [canMove, movement]);

  // Qué casilla enciende qué destino. Una sala entera se eleva junta.
  const { targetByCell, anchors } = useMemo(() => {
    const targetByCell = new Map<string, string>();
    const anchors = new Map<string, string>(); // destino → "col,row" donde vive el botón accesible
    for (const key of reachable) {
      if (key.startsWith('c:')) {
        const cell = key.slice(2);
        targetByCell.set(cell, key);
        anchors.set(key, cell);
        continue;
      }
      const code = roomCodeById[key.slice(2)];
      if (!code) continue;
      for (const t of tiles) {
        if (t.code !== code) continue;
        const cell = `${t.col},${t.row}`;
        targetByCell.set(cell, key);
        if (!anchors.has(key)) anchors.set(key, cell);
      }
    }
    return { targetByCell, anchors };
  }, [reachable, tiles, roomCodeById]);

  useEffect(() => {
    if (!canMove) return;
    const onKey = (e: KeyboardEvent) => {
      const dir = TECLAS[e.key.toLowerCase()];
      if (!dir || e.ctrlKey || e.metaKey || e.altKey) return;
      // Escribiendo en el chat las letras son texto, no pasos.
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault(); // las flechas no deben desplazar la página
      if (!e.repeat) onStep(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canMove, onStep]);

  const sprites = useMemo(() => spritesDeSalas(TW / 2), []);
  const litRooms = useMemo(
    () => new Set([...reachable].filter(k => k.startsWith('r:')).map(k => roomCodeById[k.slice(2)])),
    [reachable, roomCodeById]
  );

  const anchorLabel = (key: string) => (key.startsWith('r:') ? `Moverte a ${roomById[key.slice(2)]?.name ?? 'sala'}` : 'Moverte a casilla del pasillo');

  // Centro de cada sala en pantalla (promedio de sus casillas) para etiqueta y peones.
  const roomCenters = useMemo(() => {
    const acc: Record<string, { gx: number; gy: number; n: number }> = {};
    board.grid.forEach((line, row) => {
      [...line].forEach((ch, col) => {
        if (ch === '#' || ch === '.') return;
        const a = (acc[ch] ??= { gx: 0, gy: 0, n: 0 });
        a.gx += col + 0.5; a.gy += row + 0.5; a.n += 1;
      });
    });
    const out: Record<string, Pt> = {};
    for (const [code, a] of Object.entries(acc)) out[code] = iso(a.gx / a.n, a.gy / a.n);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.grid, ox, oy]);

  /** Posición en pantalla de cada peón. Los de una misma sala se reparten alrededor del centro. */
  const pawnPoints = useMemo(() => {
    const byRoom: Record<string, string[]> = {};
    for (const player of players) {
      const key = pawns[player.id];
      if (key?.startsWith('r:')) {
        const code = roomCodeById[key.slice(2)];
        if (code) (byRoom[code] ??= []).push(player.id);
      }
    }
    const out: { playerId: string; point: Pt; grid: Pt; label: string }[] = [];
    for (const player of players) {
      const key = pawns[player.id];
      if (!key) continue;
      let point: Pt;
      let grid: Pt; // posición en casillas, para saber si una sala lo tapa
      if (key.startsWith('c:')) {
        const [c, r] = key.slice(2).split(',').map(Number) as [number, number];
        grid = { x: c + 0.5, y: r + 0.5 };
        point = iso(grid.x, grid.y);
      } else {
        const code = roomCodeById[key.slice(2)];
        const center = code ? roomCenters[code] : undefined;
        if (!center) continue;
        const group = code ? byRoom[code] ?? [] : [];
        const idx = group.indexOf(player.id);
        const count = group.length;
        // Dos o más peones en la misma sala: se acomodan en círculo chico.
        const angle = count > 1 ? (idx / count) * Math.PI * 2 : 0;
        const radius = count > 1 ? 9 : 0;
        point = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
        // Inversa de iso() sobre el centro de la sala.
        const dx = (center.x - ox) / (TW / 2), dy = (center.y - oy) / (TH / 2);
        grid = { x: (dy + dx) / 2, y: (dy - dx) / 2 };
      }
      const roomName = key.startsWith('r:') ? roomById[key.slice(2)]?.name : undefined;
      out.push({ playerId: player.id, point, grid, label: `${player.name}, ${roomName ?? 'pasillo'}` });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, pawns, roomCodeById, roomCenters, roomById]);

  const tablero = getTablero();
  const { zoom, zoomed, canZoomIn, zoomBy, reset, svgProps, touchAction } = useZoomPan(width, height);
  const currentPawn = currentPlayerId;

  return (
    <div
      className="w-full overflow-hidden rounded-2xl p-2"
      style={{ background: tablero.surface, border: '1px solid rgba(255,214,10,0.3)' }}
    >
      <div className="relative">
      <svg
        {...svgProps}
        role="group"
        aria-label="Mapa de la mansión"
        className="mx-auto block h-auto w-full"
        style={{ touchAction, userSelect: 'none', cursor: zoomed ? 'grab' : undefined }}
      >
        <style>{CSS}</style>
        <defs>
          {Object.entries(TEXTURA_POR_CODIGO).map(([code, file]) => (
            <pattern
              key={code}
              id={`wtk-piso-${code}`}
              patternUnits="userSpaceOnUse"
              width={64}
              height={64}
              // Una textura de 64 px por casilla, proyectada sobre el rombo.
              patternTransform={`matrix(${TW / 128} ${TH / 128} ${-TW / 128} ${TH / 128} ${ox} ${oy})`}
            >
              <image href={`${base}tablero/${file}.svg`} width={64} height={64} />
            </pattern>
          ))}
          <filter id="wtk-brillo" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" result="halo" />
            <feMerge>
              <feMergeNode in="halo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 1. Piso base */}
        <g aria-hidden>
          {tiles.map(t => {
            const [left, right] = t.sides.split('|');
            const lit = targetByCell.has(`${t.col},${t.row}`);
            return (
              <g key={`b-${t.col},${t.row}`}>
                <polygon points={left} fill="#2b1c10" />
                <polygon points={right} fill="#3d2814" />
                <polygon points={t.top} fill={`url(#wtk-piso-${t.code})`} />
                {/* Sombra del hueco que deja la casilla al elevarse */}
                <polygon
                  points={t.top}
                  fill="#000"
                  style={{ opacity: lit ? 0.5 : 0, transition: 'opacity 400ms ease' }}
                />
              </g>
            );
          })}
        </g>

        {/* 2. Destinos elevados e iluminados. Todas las casillas existen; solo las de destino se ven. */}
        <g>
          {tiles.map(t => {
            const cell = `${t.col},${t.row}`;
            const target = targetByCell.get(cell);
            const lit = target !== undefined;
            const isAnchor = lit && anchors.get(target) === cell;
            const name = target ? anchorLabel(target) : undefined;
            const [left, right] = t.sides.split('|');
            return (
              <g
                key={`l-${cell}`}
                style={{
                  transform: `translate(0px, ${lit ? -LIFT : 0}px)`,
                  transition: 'transform 450ms cubic-bezier(.2,.8,.2,1), opacity 300ms ease',
                  opacity: lit ? 1 : 0,
                  pointerEvents: lit ? 'auto' : 'none',
                  cursor: lit ? 'pointer' : undefined
                }}
                onClick={lit ? () => onMove(target!) : undefined}
                role={isAnchor ? 'button' : undefined}
                tabIndex={isAnchor ? 0 : undefined}
                aria-label={isAnchor ? name : undefined}
                onKeyDown={isAnchor ? e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onMove(target!);
                  }
                } : undefined}
              >
                <g className={lit ? 'wtk-bob' : undefined} filter={lit ? 'url(#wtk-brillo)' : undefined}>
                  <polygon points={left} fill="#2b1c10" />
                  <polygon points={right} fill="#3d2814" />
                  <polygon points={t.top} fill={`url(#wtk-piso-${t.code})`} />
                  {lit && <polygon points={t.top} fill="rgba(255,214,10,0.22)" />}
                  {lit && (
                    <polygon
                      points={t.top}
                      fill="none"
                      stroke="#ffd60a"
                      strokeWidth={2}
                      strokeLinejoin="round"
                      className="wtk-glow"
                    />
                  )}
                </g>
              </g>
            );
          })}
        </g>

        {/* Muebles en pixel art: una imagen por sala. Van después de los destinos
            para no quedar tapados, y suben junto con el piso de su sala. */}
        <g aria-hidden style={{ pointerEvents: 'none' }}>
          {sprites.map(sp => {
            const lit = sp.code !== null && litRooms.has(sp.code);
            const tapando = pawnPoints.some(p => sp.tapa(p.grid.x, p.grid.y, lit ? LIFT : 0));
            return (
              <g
                key={sp.code ?? 'bano'}
                style={{
                  transform: `translate(0px, ${lit ? -LIFT : 0}px)`,
                  opacity: tapando ? OPACIDAD_TAPANDO : 1,
                  transition: 'transform 450ms cubic-bezier(.2,.8,.2,1), opacity 400ms ease'
                }}
              >
                <g className={lit ? 'wtk-bob' : undefined}>
                  <image
                    href={sp.href}
                    x={sp.x + ox}
                    y={sp.y + oy}
                    width={sp.width}
                    height={sp.height}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </g>
              </g>
            );
          })}
        </g>

        {/* Etiquetas de sala sobre el piso */}
        <g aria-hidden style={{ pointerEvents: 'none' }}>
          {board.rooms.map(room => {
            const c = roomCenters[room.code];
            if (!c) return null;
            return (
              <text
                key={room.id}
                x={c.x}
                y={c.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={11}
                fontWeight={700}
                fill="#fbf3dc"
                stroke="#1d1608"
                strokeWidth={3}
                paintOrder="stroke"
                style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.04em', textTransform: 'uppercase' }}
              >
                {room.name}
              </text>
            );
          })}
        </g>

        {/* Puntos de partida: cuadrado negro sobre la casilla */}
        <g aria-hidden style={{ pointerEvents: 'none' }}>
          {board.starts.map(([c, r]) => {
            const p = iso(c + 0.5, r + 0.5);
            return <rect key={`s-${c},${r}`} x={p.x - 3} y={p.y - 3} width={6} height={6} fill="#1d1608" transform={`rotate(45 ${p.x} ${p.y})`} />;
          })}
        </g>

        {/* Pasadizos secretos: una escalera con el nombre de la sala a la que lleva. */}
        {Object.entries(board.passages).map(([from, to]) => {
          const at = PASADIZOS[from];
          if (!at || !to) return null;
          const p = iso(at.col, at.row);
          const usable = canUsePassage && pawns[myId] === `r:${from}`;
          const destino = roomById[to]?.name ?? '';
          return (
            <g
              key={from}
              role={usable ? 'button' : 'img'}
              tabIndex={usable ? 0 : undefined}
              aria-label={usable ? `Usar el pasadizo a ${destino}` : `Pasadizo a ${destino}`}
              pointerEvents={usable ? 'auto' : 'none'}
              style={{ cursor: usable ? 'pointer' : undefined }}
              onClick={usable ? onUsePassage : undefined}
              onKeyDown={usable ? e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onUsePassage();
                }
              } : undefined}
            >
              <g transform={`translate(${p.x} ${p.y})`}>
                {usable && <polygon points="0,-18 36,0 0,18 -36,0" fill={at.color} fillOpacity={0.3} stroke={at.color} strokeWidth={3} className="wtk-glow" />}
                <image {...spritePasadizo(at.color, TW / 2)} style={{ imageRendering: 'pixelated' }} />
                <g transform="translate(0 24)">
                  <rect x={-(destino.length * 2.9 + 12)} y={-8} width={destino.length * 5.8 + 24} height={15} rx={7} fill="#120b18" stroke={at.color} strokeWidth={1.2} />
                  <text y={3} textAnchor="middle" fontSize={9} fontWeight={800} fill={at.color}>
                    ⇄ {destino}
                  </text>
                </g>
              </g>
            </g>
          );
        })}

        {/* 3. Peones */}
        {pawnPoints.map(({ playerId, point, label }) => {
          const player = players.find(p => p.id === playerId);
          const isCurrent = playerId === currentPawn;
          const color = avatarColorFor(player?.name ?? '');
          return (
            <g
              key={playerId}
              role="img"
              aria-label={label}
              pointerEvents="none"
              style={{ transform: `translate(${point.x}px, ${point.y}px)`, transition: 'transform 700ms cubic-bezier(.45,0,.25,1)' }}
            >
              {isCurrent && (
                <ellipse cx={0} cy={0} rx={11} ry={5.5} fill="none" stroke="#ffd60a" strokeWidth={2} className="wtk-ring" />
              )}
              <ellipse cx={0} cy={0} rx={7.5} ry={3.6} fill="rgba(0,0,0,0.4)" />
              <g className={isCurrent ? 'wtk-bob' : undefined}>
                {/* Ficha: cuerpo con cabeza, en el color del avatar */}
                <path
                  d="M-6.5,0 L-4,-11 Q0,-15 4,-11 L6.5,0 Z"
                  fill={color}
                  stroke="#0b0614"
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                />
                <circle cx={0} cy={-15.5} r={4.6} fill={color} stroke="#0b0614" strokeWidth={1.2} />
                <ellipse cx={-1.5} cy={-17} rx={1.6} ry={1.1} fill="rgba(255,255,255,0.55)" />
                <text x={0} y={-5} textAnchor="middle" dominantBaseline="middle" fontSize={6} fontWeight={800} fill="#0b0614" style={{ fontFamily: 'var(--font-body)' }}>
                  {initialsFor(player?.name ?? '')}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
        <div className="absolute right-1 top-1 flex flex-col gap-1">
          <ZoomButton label="Agrandar el tablero" disabled={!canZoomIn} onClick={() => zoomBy(1.4)}>+</ZoomButton>
          <ZoomButton label="Achicar el tablero" disabled={!zoomed} onClick={() => zoomBy(1 / 1.4)}>−</ZoomButton>
          <ZoomButton label="Ver el tablero entero" disabled={!zoomed} onClick={reset}>⤢</ZoomButton>
        </div>
      </div>
      <p className="mt-1 text-center text-xs" style={{ color: 'rgba(248,245,255,0.6)' }}>
        {zoomed ? `Zoom ${Math.round(zoom * 100)}% · arrastrá para mover` : 'Rueda del mouse o + para agrandar'}
      </p>
      {/* Referencias de colores para saber quién es quién */}
      <ul className="mt-2 flex flex-wrap gap-2 text-xs" aria-label="Peones en el mapa">
        {players.map(p => (
          <li key={p.id} className="flex items-center gap-1.5 rounded-full px-2 py-0.5" style={{ background: 'rgba(0,0,0,0.35)', color: 'var(--color-cream)' }}>
            <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: avatarColorFor(p.name) }} />
            {p.name}
            {p.id === currentPlayerId && <span style={{ color: 'var(--color-gold)' }}>· turno</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

function ZoomButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="h-9 w-9 rounded-lg text-lg font-bold disabled:opacity-40"
      style={{ background: 'rgba(0,0,0,0.6)', color: 'var(--color-gold-light)', border: '1px solid rgba(255,214,10,0.4)' }}
    >
      {children}
    </button>
  );
}
