// Decoración de la casa en pixel art. Solo visual: no afecta el movimiento ni las
// reglas (el server calcula los destinos con la grilla, sin mirar esto).
//
// Cada sala se dibuja pixel por pixel en su propio canvas, en la misma proyección
// isométrica del mapa. Una imagen por sala permite que los muebles suban junto
// con el piso cuando la sala es destino.
//
// Coordenadas: x,y en casillas de la grilla; z (altura) en píxeles de arte.
// Se ven la cara sur (y mayor) y la este (x mayor), así que las paredes y los
// muebles altos van contra el norte y el oeste para no tapar la sala.

/** Medio ancho y medio alto del rombo de una casilla, en píxeles de arte. */
const HW = 20;
const HH = 10;
/** Las alturas y radios del catálogo están pensados para HW = 12; esto los escala. */
const K = HW / 12;
const WALL_H = 17;
const WALL_T = 0.14;
const LINE = '#24140d';

type Pt = [number, number];

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

/** Pintor sin suavizado: todo sale de rectángulos de 1 px. */
class Painter {
  private ctx: CanvasRenderingContext2D;
  private dx: number;
  private dy: number;

  constructor(ctx: CanvasRenderingContext2D, dx: number, dy: number) {
    this.ctx = ctx;
    this.dx = dx;
    this.dy = dy;
  }

  private pt(x: number, y: number, z: number): Pt {
    return [Math.round((x - y) * HW) + this.dx, Math.round((x + y) * HH - z * K) + this.dy];
  }

  private px(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  private fill(points: Pt[], color: string) {
    const ys = points.map(p => p[1]);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const mid = y + 0.5;
      const xs: number[] = [];
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length]!;
        if ((a[1] <= mid && b[1] > mid) || (b[1] <= mid && a[1] > mid)) {
          xs.push(a[0] + ((mid - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      });
      xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const from = Math.round(xs[i]!);
        this.px(from, y, Math.round(xs[i + 1]!) - from, 1, color);
      }
    }
  }

  private line([x0, y0]: Pt, [x1, y1]: Pt, color: string) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.px(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), 1, 1, color);
    }
  }

  private ring(points: Pt[], color: string) {
    points.forEach((p, i) => this.line(p, points[(i + 1) % points.length]!, color));
  }

  /** Superficie horizontal (alfombras, pisos, agua). */
  flat(x: number, y: number, w: number, d: number, z: number, color: string, border?: string) {
    const pts = [this.pt(x, y, z), this.pt(x + w, y, z), this.pt(x + w, y + d, z), this.pt(x, y + d, z)];
    this.fill(pts, color);
    if (border) this.ring(pts, border);
  }

  /** Caja isométrica: tapa clara, frente medio y costado oscuro, con contorno. */
  box(x: number, y: number, z: number, w: number, d: number, h: number, color: string, outline: string = LINE) {
    const x1 = x + w, y1 = y + d, z1 = z + h;
    const south = [this.pt(x, y1, z), this.pt(x1, y1, z), this.pt(x1, y1, z1), this.pt(x, y1, z1)];
    const east = [this.pt(x1, y1, z), this.pt(x1, y, z), this.pt(x1, y, z1), this.pt(x1, y1, z1)];
    const top = [this.pt(x, y, z1), this.pt(x1, y, z1), this.pt(x1, y1, z1), this.pt(x, y1, z1)];
    this.fill(south, color);
    this.fill(east, shade(color, 0.72));
    this.fill(top, shade(color, 1.22));
    this.ring(south, outline);
    this.ring(east, outline);
    this.ring(top, outline);

    // Detalle: canto iluminado, sombra en la base y vetas en las piezas grandes.
    if (h >= 2) {
      const lit = shade(color, 1.45);
      this.line(this.pt(x + 0.03, y1 - 0.03, z1), this.pt(x1 - 0.03, y1 - 0.03, z1), lit);
      this.line(this.pt(x1 - 0.03, y1 - 0.03, z1), this.pt(x1 - 0.03, y + 0.03, z1), lit);
    }
    if (h >= 4) {
      this.line(this.pt(x + 0.04, y1, z + 0.8), this.pt(x1 - 0.04, y1, z + 0.8), shade(color, 0.7));
      for (let at = z + 3; at < z1 - 1; at += 3) {
        for (let u = 0.1 + ((at * 7) % 5) / 20; u < w - 0.25; u += 0.55) {
          this.line(this.pt(x + u, y1, at), this.pt(x + u + 0.18, y1, at), shade(color, 0.86));
        }
      }
    }
  }

  /** Sombra translúcida de un mueble sobre el piso. */
  shadow(x: number, y: number, w: number, d: number) {
    this.flat(x + 0.12, y + 0.12, w, d, 0, 'rgba(20,8,4,0.28)');
  }

  /** Rectángulo pegado a una cara sur (cuadros, ventanas, puertas, cajones). */
  south(x: number, y: number, z: number, w: number, h: number, color: string, border: string = LINE) {
    const pts = [this.pt(x, y, z), this.pt(x + w, y, z), this.pt(x + w, y, z + h), this.pt(x, y, z + h)];
    this.fill(pts, color);
    this.ring(pts, border);
  }

  /** Igual, sobre una cara este. */
  east(x: number, y: number, z: number, d: number, h: number, color: string, border: string = LINE) {
    const pts = [this.pt(x, y + d, z), this.pt(x, y, z), this.pt(x, y, z + h), this.pt(x, y + d, z + h)];
    this.fill(pts, color);
    this.ring(pts, border);
  }

  /** Mancha redonda (follaje, lámparas, objetos chicos) con brillo arriba a la izquierda. */
  blob(x: number, y: number, z: number, radius: number, color: string) {
    const [cx, cy] = this.pt(x, y, z);
    const r = Math.round(radius * K);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const dist = i * i + j * j;
        if (dist > r * r + r * 0.6) continue;
        const edge = dist > (r - 1) * (r - 1) + (r - 1) * 0.6;
        const light = i + j < -r * 0.5 && (i + j) % 2 === 0;
        // Motas que dan textura de hojas, espuma o metal.
        const speck = (i * 7 + j * 13 + 97 * radius) % 11 === 0;
        this.px(cx + i, cy + j, 1, 1, edge ? shade(color, 0.55) : light ? shade(color, 1.4) : speck ? shade(color, 0.75) : color);
      }
    }
  }

  dot(x: number, y: number, z: number, color: string, size = 1) {
    const [cx, cy] = this.pt(x, y, z);
    const s = Math.round(size * K);
    this.px(cx, cy, s, s, color);
  }
}

/** Un mueble: su huella en el piso (para saber qué tapa a qué) y cómo se dibuja. */
interface Piece {
  x: number;
  y: number;
  w: number;
  d: number;
  draw: (p: Painter) => void;
}

const piece = (x: number, y: number, w: number, d: number, draw: (p: Painter) => void): Piece => ({ x, y, w, d, draw });

const WOOD = '#9a6236';
const DARK = '#6e4224';
const WHITE = '#e8ecef';
const METAL = '#b8c0c8';
const BOOKS = ['#c0392b', '#2e86c1', '#d4ac0d', '#1e8449', '#7d3c98', '#e67e22'];

// ── Catálogo de muebles ─────────────────────────────────────────────────────

type Facing = 'south' | 'east' | 'north' | 'west';

/** Sillón o sofá; `facing` es hacia dónde mira quien se sienta. */
function sofa(x: number, y: number, len: number, facing: Facing, color: string): Piece {
  const alongX = facing === 'south' || facing === 'north';
  const w = alongX ? len : 0.95;
  const d = alongX ? 0.95 : len;
  return piece(x, y, w, d, p => {
    const back = () => {
      if (facing === 'south') p.box(x, y, 2, w, 0.3, 11, color);
      if (facing === 'north') p.box(x, y + d - 0.3, 2, w, 0.3, 11, color);
      if (facing === 'east') p.box(x, y, 2, 0.3, d, 11, color);
      if (facing === 'west') p.box(x + w - 0.3, y, 2, 0.3, d, 11, color);
    };
    const arm = (end: boolean) => {
      if (alongX) p.box(end ? x + w - 0.22 : x, y, 2, 0.22, d, 7, shade(color, 0.9));
      else p.box(x, end ? y + d - 0.22 : y, 2, w, 0.22, 7, shade(color, 0.9));
    };
    p.box(x, y, 0, w, d, 4, shade(color, 0.8));
    if (facing === 'south' || facing === 'east') back();
    arm(false);
    const n = Math.max(1, Math.round(len));
    const step = (len - 0.44) / n;
    for (let i = 0; i < n; i++) {
      const at = 0.22 + i * step;
      if (alongX) p.box(x + at, y + (facing === 'south' ? 0.3 : 0), 4, step, d - 0.3, 2, shade(color, 1.1));
      else p.box(x + (facing === 'east' ? 0.3 : 0), y + at, 4, w - 0.3, step, 2, shade(color, 1.1));
    }
    arm(true);
    if (facing === 'north' || facing === 'west') back();
    // Botones del tapizado y un almohadón.
    if (facing === 'south') for (let at = 0.45; at < len - 0.3; at += 0.45) p.dot(x + at, y + 0.3, 9, shade(color, 0.55));
    if (facing === 'east') for (let at = 0.45; at < len - 0.3; at += 0.45) p.dot(x + 0.3, y + at, 9, shade(color, 0.55));
    if (facing === 'south') p.box(x + 0.28, y + 0.32, 6, 0.32, 0.2, 4, '#f0d58c');
    if (facing === 'east') p.box(x + 0.32, y + 0.28, 6, 0.2, 0.32, 4, '#f0d58c');
  });
}

function table(x: number, y: number, w: number, d: number, color = WOOD, top?: (p: Painter) => void): Piece {
  return piece(x, y, w, d, p => {
    const leg = 0.14;
    for (const [lx, ly] of [[x, y], [x + w - leg, y], [x, y + d - leg], [x + w - leg, y + d - leg]] as const) {
      p.box(lx, ly, 0, leg, leg, 7, shade(color, 0.7));
    }
    p.box(x, y, 7, w, d, 2, color);
    top?.(p);
  });
}

function chair(x: number, y: number, facing: Facing, color = DARK): Piece {
  return piece(x, y, 0.55, 0.55, p => {
    const back = () => {
      if (facing === 'south') p.box(x, y, 6, 0.55, 0.12, 8, color);
      if (facing === 'north') p.box(x, y + 0.43, 6, 0.55, 0.12, 8, color);
      if (facing === 'east') p.box(x, y, 6, 0.12, 0.55, 8, color);
      if (facing === 'west') p.box(x + 0.43, y, 6, 0.12, 0.55, 8, color);
    };
    for (const [lx, ly] of [[0, 0], [0.43, 0], [0, 0.43], [0.43, 0.43]] as const) p.box(x + lx, y + ly, 0, 0.12, 0.12, 4, shade(color, 0.7));
    if (facing === 'south' || facing === 'east') back();
    p.box(x, y, 4, 0.55, 0.55, 2, color);
    if (facing === 'north' || facing === 'west') back();
  });
}

/** Armario de dos puertas; va contra la pared norte. */
function wardrobe(x: number, y: number, w: number, color = DARK): Piece {
  return piece(x, y, w, 0.6, p => {
    p.box(x, y, 0, w, 0.6, 22, color);
    p.box(x - 0.04, y, 22, w + 0.08, 0.66, 2, shade(color, 1.15));
    p.south(x + 0.08, y + 0.6, 6, w / 2 - 0.12, 14, shade(color, 1.18));
    p.south(x + w / 2 + 0.04, y + 0.6, 6, w / 2 - 0.12, 14, shade(color, 1.18));
    p.south(x + 0.08, y + 0.6, 1, w - 0.16, 4, shade(color, 1.05));
    p.dot(x + w / 2 - 0.14, y + 0.6, 13, '#ffd85a', 2);
    p.dot(x + w / 2 + 0.1, y + 0.6, 13, '#ffd85a', 2);
  });
}

/** Biblioteca con libros. `side` indica qué cara muestra los estantes. */
function bookshelf(x: number, y: number, len: number, side: 'south' | 'east'): Piece {
  const w = side === 'south' ? len : 0.5;
  const d = side === 'south' ? 0.5 : len;
  return piece(x, y, w, d, p => {
    p.box(x, y, 0, w, d, 22, DARK);
    for (let shelf = 0; shelf < 3; shelf++) {
      const z = 2 + shelf * 7;
      for (let i = 0, at = 0.08; at < len - 0.16; i++, at += 0.13) {
        const color = BOOKS[(i * 5 + shelf * 2) % BOOKS.length]!;
        const h = 4 + ((i * 3 + shelf) % 4) * 0.4;
        if (side === 'south') {
          p.south(x + at, y + d, z, 0.11, h, color, shade(color, 0.6));
          p.dot(x + at + 0.05, y + d, z + h - 1.5, '#f5e6b0');
        } else {
          p.east(x + w, y + at, z, 0.11, h, color, shade(color, 0.6));
          p.dot(x + w, y + at + 0.05, z + h - 1.5, '#f5e6b0');
        }
      }
    }
  });
}

function plant(x: number, y: number, big = false): Piece {
  return piece(x, y, 0.6, 0.6, p => {
    p.box(x + 0.14, y + 0.14, 0, 0.32, 0.32, 5, '#c0603a');
    p.box(x + 0.1, y + 0.1, 5, 0.4, 0.4, 1, '#d8784a');
    const cx = x + 0.3, cy = y + 0.3;
    if (big) {
      p.box(cx - 0.04, cy - 0.04, 6, 0.08, 0.08, 7, DARK);
      p.blob(cx - 0.25, cy + 0.1, 13, 4, '#2f7d3f');
      p.blob(cx + 0.25, cy - 0.15, 14, 4, '#3a9148');
      p.blob(cx, cy, 18, 5, '#45a352');
    } else {
      p.blob(cx - 0.14, cy + 0.08, 9, 3, '#2f7d3f');
      p.blob(cx + 0.14, cy - 0.08, 10, 3, '#3a9148');
      p.blob(cx, cy, 12, 3, '#4cae58');
    }
  });
}

/** Cantero con flores para el invernadero. */
function planter(x: number, y: number, w: number): Piece {
  return piece(x, y, w, 0.6, p => {
    p.box(x, y, 0, w, 0.6, 5, WOOD);
    p.flat(x + 0.08, y + 0.08, w - 0.16, 0.44, 5, '#4a2f1d');
    const flowers = ['#ff6b81', '#ffd32a', '#ffffff', '#b96bff'];
    for (let i = 0, at = 0.25; at < w - 0.1; i++, at += 0.4) {
      p.blob(x + at, y + 0.3, 8, 3, '#3a9148');
      p.dot(x + at, y + 0.3, 11, flowers[i % flowers.length]!, 2);
      p.dot(x + at + 0.12, y + 0.36, 8, flowers[(i + 1) % flowers.length]!, 2);
    }
  });
}

function floorLamp(x: number, y: number): Piece {
  return piece(x, y, 0.5, 0.5, p => {
    p.box(x + 0.12, y + 0.12, 0, 0.26, 0.26, 1, '#4a3b22');
    p.box(x + 0.22, y + 0.22, 1, 0.06, 0.06, 16, '#8a7038');
    p.box(x + 0.06, y + 0.06, 16, 0.38, 0.38, 6, '#ffd97a');
  });
}

function fireplace(x: number, y: number): Piece {
  return piece(x, y, 1.8, 0.55, p => {
    p.box(x, y, 0, 1.8, 0.5, 15, '#a4503c');
    p.box(x - 0.05, y, 15, 1.9, 0.6, 2, '#d8cbb0');
    p.south(x + 0.35, y + 0.5, 0, 1.1, 10, '#1c0f0a');
    p.blob(x + 0.75, y + 0.5, 4, 3, '#ff7a1a');
    p.blob(x + 1.05, y + 0.5, 3, 2, '#ffc21a');
    p.dot(x + 0.9, y + 0.5, 7, '#ffe27a', 2);
    p.box(x + 0.2, y + 0.15, 17, 0.18, 0.18, 4, '#d4ac0d');
    p.box(x + 1.4, y + 0.15, 17, 0.18, 0.18, 4, '#d4ac0d');
  });
}

/** Reloj de pie. */
function clock(x: number, y: number): Piece {
  return piece(x, y, 0.55, 0.5, p => {
    p.box(x, y, 0, 0.55, 0.45, 24, WOOD);
    p.box(x - 0.04, y, 24, 0.63, 0.5, 3, DARK);
    p.blob(x + 0.28, y + 0.45, 19, 3, '#f5edd8');
    p.dot(x + 0.28, y + 0.45, 19, LINE);
    p.south(x + 0.14, y + 0.45, 3, 0.28, 11, '#3a2414');
    p.dot(x + 0.28, y + 0.45, 6, '#ffd85a', 2);
  });
}

function poolTable(x: number, y: number): Piece {
  return piece(x, y, 3, 1.7, p => {
    for (const [lx, ly] of [[0.1, 0.1], [2.65, 0.1], [0.1, 1.35], [2.65, 1.35]] as const) p.box(x + lx, y + ly, 0, 0.25, 0.25, 6, DARK);
    p.box(x, y, 6, 3, 1.7, 4, WOOD);
    p.flat(x + 0.18, y + 0.18, 2.64, 1.34, 10, '#1f8a55', '#0f5c37');
    for (const [hx, hy] of [[0.2, 0.2], [1.5, 0.18], [2.75, 0.2], [0.2, 1.45], [1.5, 1.48], [2.75, 1.45]] as const) p.dot(x + hx, y + hy, 10, '#0b0b0b', 2);
    const balls: [number, number, string][] = [[0.7, 0.85, '#ffffff'], [1.9, 0.75, '#e74c3c'], [2.1, 0.7, '#f1c40f'], [2.1, 0.95, '#2e86c1'], [2.3, 0.6, '#111111'], [2.3, 0.85, '#8e44ad']];
    for (const [bx, by, color] of balls) p.dot(x + bx, y + by, 11, color, 2);
  });
}

function piano(x: number, y: number): Piece {
  return piece(x, y, 1.8, 1, p => {
    p.box(x, y, 0, 1.8, 0.55, 17, '#2b2533');
    p.box(x, y + 0.55, 7, 1.8, 0.35, 2, '#2b2533');
    p.flat(x + 0.08, y + 0.58, 1.64, 0.28, 9, '#f7f4ea', LINE);
    for (let at = 0.16; at < 1.65; at += 0.18) p.flat(x + at, y + 0.58, 0.07, 0.15, 9, '#111111');
    p.south(x + 0.5, y + 0.55, 11, 0.8, 4, '#f7f4ea');
    p.box(x + 0.15, y + 0.15, 17, 0.2, 0.2, 4, '#d4ac0d');
  });
}

/** Mesada de cocina contra la pared norte, con bajomesada. */
function counter(x: number, y: number, w: number, extra: 'sink' | 'stove' | 'plain'): Piece {
  return piece(x, y, w, 0.7, p => {
    p.box(x, y, 0, w, 0.7, 9, '#c9a06a');
    p.box(x, y, 9, w, 0.72, 2, '#d9d4c8');
    for (let at = 0.08; at < w - 0.3; at += 0.5) {
      p.south(x + at, y + 0.7, 1, 0.38, 7, '#dbb47c');
      p.dot(x + at + 0.28, y + 0.7, 6, LINE);
    }
    if (extra === 'sink') {
      p.flat(x + 0.2, y + 0.15, w - 0.4, 0.42, 11, '#7f9aa8', '#4d6470');
      p.box(x + w / 2 - 0.05, y + 0.05, 11, 0.1, 0.1, 5, METAL);
      p.box(x + w / 2 - 0.05, y + 0.15, 15, 0.1, 0.25, 1, METAL);
    }
    if (extra === 'stove') {
      p.flat(x + 0.05, y + 0.05, w - 0.1, 0.62, 11, '#2d2d33', LINE);
      p.blob(x + 0.3, y + 0.25, 11, 2, '#777777');
      p.box(x + w - 0.5, y + 0.3, 11, 0.3, 0.3, 4, '#c0392b');
      p.south(x + 0.15, y + 0.7, 1, w - 0.3, 6, '#3a3a42');
    }
  });
}

function fridge(x: number, y: number): Piece {
  return piece(x, y, 0.85, 0.75, p => {
    p.box(x, y, 0, 0.85, 0.75, 24, WHITE);
    p.south(x + 0.06, y + 0.75, 15, 0.73, 7, '#f4f7f9', '#9aa5ae');
    p.south(x + 0.06, y + 0.75, 2, 0.73, 11, '#f4f7f9', '#9aa5ae');
    p.south(x + 0.64, y + 0.75, 16, 0.08, 4, '#6b757d', '#6b757d');
    p.south(x + 0.64, y + 0.75, 7, 0.08, 5, '#6b757d', '#6b757d');
    p.dot(x + 0.25, y + 0.75, 18, '#e74c3c', 2);
  });
}

// ── Baño ────────────────────────────────────────────────────────────────────

function toilet(x: number, y: number): Piece {
  return piece(x, y, 0.65, 0.9, p => {
    p.box(x, y, 0, 0.65, 0.25, 13, WHITE, '#6d7a84');
    p.box(x + 0.15, y + 0.3, 0, 0.35, 0.4, 4, WHITE, '#6d7a84');
    p.box(x + 0.05, y + 0.25, 4, 0.55, 0.65, 3, WHITE, '#6d7a84');
    p.flat(x + 0.15, y + 0.37, 0.35, 0.4, 7, '#7fd0ee', '#6d7a84');
    p.dot(x + 0.3, y + 0.2, 13, '#6d7a84', 2);
  });
}

function bathtub(x: number, y: number): Piece {
  return piece(x, y, 2.1, 1.1, p => {
    p.box(x, y, 0, 2.1, 1.1, 8, WHITE, '#6d7a84');
    p.flat(x + 0.16, y + 0.16, 1.78, 0.78, 8, '#6cc4ea', '#3d8db5');
    for (const [bx, by, r] of [[0.5, 0.4, 3], [0.8, 0.55, 2], [1.0, 0.4, 2], [1.7, 0.6, 2]] as const) p.blob(x + bx, y + by, 9, r, '#e9fbff');
    p.box(x + 0.04, y + 0.48, 8, 0.12, 0.12, 5, METAL);
    p.box(x + 0.1, y + 0.48, 12, 0.25, 0.12, 1, METAL);
  });
}

function washbasin(x: number, y: number): Piece {
  return piece(x, y, 0.9, 0.6, p => {
    p.box(x, y, 0, 0.9, 0.6, 8, '#8fb8c9');
    p.box(x, y, 8, 0.9, 0.62, 2, WHITE, '#6d7a84');
    p.flat(x + 0.2, y + 0.18, 0.5, 0.32, 10, '#6cc4ea', '#6d7a84');
    p.box(x + 0.41, y + 0.05, 10, 0.08, 0.1, 4, METAL);
    p.south(x + 0.12, y + 0.04, 15, 0.66, 10, '#bfe6f5', '#d4ac0d');
    p.dot(x + 0.45, y + 0.04, 22, '#ffffff', 2);
    p.south(x + 0.1, y + 0.6, 1, 0.32, 6, '#a9cbd9');
    p.south(x + 0.48, y + 0.6, 1, 0.32, 6, '#a9cbd9');
  });
}

function washer(x: number, y: number): Piece {
  return piece(x, y, 0.75, 0.7, p => {
    p.box(x, y, 0, 0.75, 0.7, 12, WHITE, '#6d7a84');
    p.blob(x + 0.38, y + 0.7, 5, 3, '#4a7f99');
    p.dot(x + 0.16, y + 0.7, 10, '#e74c3c', 2);
    p.box(x + 0.15, y + 0.15, 12, 0.3, 0.3, 4, '#f48fb1');
  });
}

// ── Salas ───────────────────────────────────────────────────────────────────

interface Decor {
  /** Código de sala de la grilla; null para zonas que no son parte del juego. */
  code: string | null;
  cols: [number, number];
  rows: [number, number];
  wall: string;
  /** Piso propio, solo donde el mapa no tiene (el baño). */
  floor?: [string, string];
  /** Alfombras: [x, y, ancho, largo, color]. */
  rugs: [number, number, number, number, string][];
  /** Posiciones sobre la pared norte donde va una ventana o un cuadro. */
  windows: number[];
  pictures: number[];
  pieces: Piece[];
}

/** Las medidas de las salas tienen que coincidir con ROOMS en server/board.ts. */
const DECOR: Decor[] = [
  { // Despacho
    code: 'A', cols: [0, 5], rows: [0, 3], wall: '#7d5a4f', windows: [3.6], pictures: [2.6],
    rugs: [[1.5, 1.4, 2.8, 2, '#8c2f39']],
    pieces: [
      bookshelf(0.2, 0.2, 2, 'south'), wardrobe(4.6, 0.2, 1.2),
      table(2, 1.5, 1.8, 0.9, DARK, p => {
        p.box(2.2, 1.7, 9, 0.5, 0.35, 1, '#f5edd8');
        p.box(3.2, 1.6, 9, 0.2, 0.2, 6, '#2e8b57');
        p.blob(3.3, 1.7, 17, 2, '#ffd97a');
      }),
      chair(2.6, 0.8, 'south', '#7a2e2e'), sofa(0.2, 1.4, 2, 'east', '#3d6b4f'), plant(5.2, 2.9)
    ]
  },
  { // Vestíbulo
    code: 'B', cols: [9, 14], rows: [0, 6], wall: '#b9a27a', windows: [10, 13.2], pictures: [],
    rugs: [[11, 1, 2, 5.6, '#9b2d30']],
    pieces: [
      wardrobe(9.3, 0.2, 1.4), clock(13.9, 0.2), plant(11.1, 0.2, true), plant(12.4, 0.2, true),
      sofa(9.2, 2.4, 2, 'east', '#8a5a9e'), table(13.4, 3.1, 1, 1, WOOD, p => {
        p.box(13.7, 3.4, 9, 0.35, 0.35, 5, '#5dade2');
        p.blob(13.9, 3.6, 17, 3, '#ff6b81');
      }),
      chair(13.6, 2.3, 'south', '#8a5a9e'), chair(13.6, 4.3, 'north', '#8a5a9e'),
      plant(9.2, 6, true), plant(14.2, 6, true)
    ]
  },
  { // Salón
    code: 'C', cols: [17, 23], rows: [0, 5], wall: '#8aa0b4', windows: [18, 22], pictures: [],
    rugs: [[18.6, 1.4, 3.8, 3.2, '#c4793a']],
    pieces: [
      fireplace(19.8, 0.2), sofa(19, 1.6, 2.6, 'south', '#b03a48'), sofa(17.3, 2.4, 1.8, 'east', '#b03a48'),
      table(19.5, 3.1, 1.5, 0.8, WOOD, p => {
        p.box(19.7, 3.3, 9, 0.4, 0.3, 1, '#2e86c1');
        p.box(20.5, 3.4, 9, 0.2, 0.2, 3, '#ffffff');
      }),
      sofa(22.3, 2.6, 1.1, 'west', '#d4a017'), plant(17.2, 0.2, true), plant(23.2, 0.3, true),
      floorLamp(17.3, 4.8), plant(23.2, 5.1)
    ]
  },
  { // Biblioteca
    code: 'D', cols: [0, 6], rows: [6, 10], wall: '#5c4a3d', windows: [5.2], pictures: [],
    rugs: [[2, 7.6, 3.4, 2.4, '#2f5d62']],
    pieces: [
      bookshelf(0.2, 6.3, 2.2, 'east'), bookshelf(0.2, 8.6, 2.2, 'east'), bookshelf(0.9, 6.2, 2, 'south'), bookshelf(3, 6.2, 1.6, 'south'),
      table(2.8, 8.2, 2, 1, WOOD, p => {
        p.box(3, 8.4, 9, 0.45, 0.4, 2, '#c0392b');
        p.box(3.7, 8.5, 9, 0.4, 0.3, 1, '#f5edd8');
        p.box(4.4, 8.4, 9, 0.15, 0.15, 5, '#d4ac0d');
        p.blob(4.5, 8.5, 16, 3, '#2e8b57');
      }),
      chair(3.4, 9.4, 'north'), chair(5.1, 8.4, 'west'), sofa(1.2, 8.4, 1.4, 'east', '#8c5a2b'),
      floorLamp(6.2, 6.4), plant(6.2, 10.2)
    ]
  },
  { // Comedor
    code: 'E', cols: [16, 23], rows: [9, 15], wall: '#a86b5b', windows: [18.4, 21], pictures: [],
    rugs: [[17.6, 10.8, 4.8, 3, '#e3d3a8']],
    pieces: [
      wardrobe(16.3, 9.2, 1.4, WOOD), wardrobe(22.3, 9.2, 1.4, WOOD),
      table(18.2, 11.6, 3.6, 1.3, DARK, p => {
        p.flat(18.5, 11.95, 3, 0.6, 9, '#f5edd8');
        for (const at of [18.6, 19.5, 20.4, 21.3]) {
          p.flat(at, 11.7, 0.35, 0.25, 9, '#ffffff', '#9aa5ae');
          p.flat(at, 12.55, 0.35, 0.25, 9, '#ffffff', '#9aa5ae');
        }
        p.box(19.95, 12.15, 9, 0.12, 0.12, 6, '#d4ac0d');
        p.blob(20, 12.2, 17, 2, '#ffb21a');
      }),
      ...[18.4, 19.4, 20.4, 21.2].flatMap(x => [chair(x, 10.9, 'south'), chair(x, 13.05, 'north')]),
      chair(17.5, 11.9, 'east'), chair(22, 11.9, 'west'),
      plant(16.3, 14.9, true), plant(23.2, 14.9, true), floorLamp(23.3, 10.6)
    ]
  },
  { // Sala de billar
    code: 'F', cols: [0, 5], rows: [12, 16], wall: '#3f5c4a', windows: [], pictures: [1.2, 3],
    rugs: [],
    pieces: [
      wardrobe(4.3, 12.2, 1.4), table(0.3, 12.3, 1.8, 0.6, DARK, p => {
        for (const at of [0.5, 0.9, 1.3]) {
          p.box(at, 12.45, 9, 0.16, 0.16, 5, '#2e8b57');
          p.dot(at + 0.08, 12.53, 16, '#1b5e3a', 2);
        }
      }),
      poolTable(1.6, 13.8), sofa(0.2, 14, 2, 'east', '#6d4c41'), floorLamp(5.3, 16.2), plant(0.2, 16.2)
    ]
  },
  { // Sala de baile
    code: 'G', cols: [8, 15], rows: [17, 23], wall: '#8e6c9e', windows: [9, 11.6, 14.2], pictures: [],
    rugs: [[10, 19.6, 4, 2.8, '#7b2d52']],
    pieces: [
      plant(8.2, 17.2, true), plant(15.2, 17.2, true),
      piano(9.3, 18), chair(10, 19.1, 'north', '#2b2533'),
      sofa(8.2, 20, 2, 'east', '#c0506a'), sofa(14.6, 19.4, 2, 'west', '#c0506a'),
      table(8.3, 22.4, 1, 1, WOOD, p => {
        p.box(8.55, 22.65, 9, 0.5, 0.5, 3, DARK);
        p.blob(8.8, 22.9, 17, 4, '#d4ac0d');
      }),
      plant(15.2, 23.2, true), floorLamp(15.3, 22)
    ]
  },
  { // Invernadero
    code: 'H', cols: [0, 5], rows: [19, 23], wall: '#8fbfae', windows: [0.5, 2.1, 3.7], pictures: [],
    rugs: [],
    pieces: [
      planter(0.3, 19.3, 2.2), planter(3, 19.3, 2.2), plant(5.3, 19.3, true),
      plant(0.2, 20.4, true), plant(0.3, 21.3), plant(0.2, 22.2, true),
      table(2.4, 21.2, 1.1, 1.1, '#e8e2d0', p => p.blob(2.95, 21.75, 12, 3, '#ff6b81')),
      chair(1.6, 21.5, 'east', '#d8d2c0'), chair(3.7, 21.5, 'west', '#d8d2c0'),
      planter(1.2, 23.2, 1.8), plant(4.2, 23.1, true), plant(5.3, 22.2)
    ]
  },
  { // Cocina
    code: 'I', cols: [18, 23], rows: [18, 23], wall: '#e0c48a', windows: [19.2], pictures: [],
    rugs: [],
    pieces: [
      counter(18.2, 18.2, 1.2, 'plain'), counter(19.4, 18.2, 1.3, 'sink'), counter(20.7, 18.2, 1.2, 'stove'), counter(21.9, 18.2, 1, 'plain'),
      fridge(23.05, 18.2), wardrobe(18.2, 19.6, 0.9, '#c9a06a'),
      table(19.6, 20.9, 2, 1.2, '#c98f52', p => {
        p.blob(20.6, 21.5, 11, 3, '#c0392b');
        p.flat(19.8, 21.1, 0.4, 0.35, 9, '#ffffff', '#9aa5ae');
        p.flat(21, 21.6, 0.4, 0.35, 9, '#ffffff', '#9aa5ae');
      }),
      chair(19.9, 20.2, 'south'), chair(21, 20.2, 'south'), chair(19.9, 22.3, 'north'), chair(21, 22.3, 'north'),
      plant(23.2, 23.2), plant(18.2, 23.1)
    ]
  },
  { // Sala de acusación
    code: 'J', cols: [9, 13], rows: [10, 14], wall: '#6b2f3a', windows: [], pictures: [9.6, 12.7],
    rugs: [[10, 11.4, 3, 2.8, '#8c1f2d']],
    pieces: [
      // El estrado, con el sobre del caso y el martillo.
      table(10.5, 10.4, 2, 0.8, DARK, p => {
        p.flat(10.8, 10.6, 0.7, 0.45, 9, '#f5edd8', '#8a6d3b');
        p.blob(11.15, 10.82, 10, 2, '#c0392b');
        p.box(11.9, 10.7, 9, 0.4, 0.2, 3, WOOD);
      }),
      plant(9.2, 10.2, true), plant(13.3, 10.2, true), floorLamp(9.2, 14.2), floorLamp(13.4, 14.2)
    ]
  },
  { // Baño (decorativo: la franja del hueco central que no es sala del juego)
    code: null, cols: [9, 13], rows: [8, 9], wall: '#7fb6c6', windows: [12.6], pictures: [],
    floor: ['#dceff3', '#a9d2dc'],
    rugs: [[11.4, 9, 1.2, 0.8, '#e07a9a']],
    pieces: [
      bathtub(9.2, 8.2), washbasin(11.5, 8.2), toilet(12.5, 8.2), washer(13.2, 8.2), plant(13.3, 9.3)
    ]
  }
];

/** ¿`a` queda detrás de `b` en la proyección isométrica? */
function behind(a: Piece, b: Piece): boolean {
  const e = 0.01;
  const west = a.x + a.w <= b.x + e;
  const north = a.y + a.d <= b.y + e;
  const overlapX = a.x < b.x + b.w - e && b.x < a.x + a.w - e;
  const overlapY = a.y < b.y + b.d - e && b.y < a.y + a.d - e;
  return (west && north) || (west && overlapY) || (north && overlapX);
}

/** Orden de pintado de atrás hacia adelante. */
function sortPieces(pieces: Piece[]): Piece[] {
  const out: Piece[] = [];
  const seen = new Set<Piece>();
  const visit = (piece: Piece) => {
    if (seen.has(piece)) return;
    seen.add(piece);
    for (const other of pieces) if (other !== piece && behind(other, piece)) visit(other);
    out.push(piece);
  };
  [...pieces].sort((a, b) => a.x + a.y - (b.x + b.y)).forEach(visit);
  return out;
}

function paintRoom(p: Painter, room: Decor) {
  const x0 = room.cols[0], x1 = room.cols[1] + 1;
  const y0 = room.rows[0], y1 = room.rows[1] + 1;

  if (room.floor) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) p.flat(x, y, 1, 1, 0, room.floor[(x + y) % 2]!, '#8bb8c4');
    }
  }

  for (const [x, y, w, d, color] of room.rugs) {
    p.flat(x, y, w, d, 0, color, shade(color, 0.6));
    p.flat(x + 0.2, y + 0.2, w - 0.4, d - 0.4, 0, shade(color, 1.12), '#e8c872');
    p.flat(x + 0.4, y + 0.4, w - 0.8, d - 0.8, 0, color, shade(color, 1.35));
    for (let u = 0.55; u < w - 0.5; u += 0.4) {
      for (let v = 0.55; v < d - 0.5; v += 0.4) p.dot(x + u, y + v, 0, '#e8c872');
    }
    for (let v = 0.06; v < d; v += 0.16) {
      p.flat(x - 0.14, y + v, 0.12, 0.04, 0, '#f0e2bc');
      p.flat(x + w + 0.02, y + v, 0.12, 0.04, 0, '#f0e2bc');
    }
  }

  // Paredes del fondo, por tramos de una casilla para que se note el empapelado.
  for (let x = x0; x < x1; x++) p.box(x, y0, 0, 1, WALL_T, WALL_H, room.wall, shade(room.wall, 0.55));
  for (let y = y0; y < y1; y++) p.box(x0, y, 0, WALL_T, 1, WALL_H, room.wall, shade(room.wall, 0.55));
  // Empapelado a rayas, zócalo de madera y moldura arriba.
  for (let x = x0 + 0.2; x < x1; x += 0.25) p.south(x, y0 + WALL_T, 5.5, 0.05, 9.5, shade(room.wall, 1.12), shade(room.wall, 1.12));
  for (let y = y0 + 0.2; y < y1; y += 0.25) p.east(x0 + WALL_T, y, 5.5, 0.05, 9.5, shade(room.wall, 0.86), shade(room.wall, 0.86));
  for (let x = x0; x < x1; x += 0.5) p.south(x + 0.04, y0 + WALL_T, 0.5, 0.42, 4, shade(room.wall, 0.72), shade(room.wall, 0.5));
  for (let y = y0; y < y1; y += 0.5) p.east(x0 + WALL_T, y + 0.04, 0.5, 0.42, 4, shade(room.wall, 0.6), shade(room.wall, 0.45));
  for (const x of room.windows) {
    p.south(x, y0 + WALL_T, 5, 1, 10, '#9fd8f5', '#f5edd8');
    p.south(x + 0.47, y0 + WALL_T, 5, 0.08, 10, '#f5edd8', '#f5edd8');
    p.south(x, y0 + WALL_T, 9.6, 1, 0.8, '#f5edd8', '#f5edd8');
    p.dot(x + 0.14, y0 + WALL_T, 13.5, '#ffffff', 2);
    p.dot(x + 0.62, y0 + WALL_T, 8, '#e8f8ff');
    p.south(x - 0.1, y0 + WALL_T, 15.5, 1.2, 1.4, '#d4ac0d');
    p.south(x - 0.05, y0 + WALL_T, 3.6, 1.1, 1.2, '#f5edd8');
    p.south(x - 0.1, y0 + WALL_T, 4, 0.2, 12, '#a8323e');
    p.south(x + 0.9, y0 + WALL_T, 4, 0.2, 12, '#a8323e');
  }
  for (const x of room.pictures) {
    p.south(x, y0 + WALL_T, 6, 0.7, 8, '#d4ac0d');
    p.south(x + 0.12, y0 + WALL_T, 8, 0.46, 4, '#5dade2', '#1e8449');
    p.south(x + 0.12, y0 + WALL_T, 8, 0.46, 1.5, '#2e8b57', '#2e8b57');
    p.dot(x + 0.44, y0 + WALL_T, 11.5, '#ffe27a', 2);
  }

  for (const item of room.pieces) p.shadow(item.x, item.y, item.w, item.d);
  for (const item of sortPieces(room.pieces)) item.draw(p);
}

export interface SpriteSala {
  code: string | null;
  href: string;
  /** Posición y tamaño en unidades de casilla-media: multiplicar por (TW/2)/HW. */
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * ¿El dibujo tapa a un peón parado en (gx, gy)? `lift` es cuánto está elevada
   * la sala, en las mismas unidades que x/y.
   */
  tapa: (gx: number, gy: number, lift: number) => boolean;
}

let cache: SpriteSala[] | null = null;

function buildSprites(): SpriteSala[] {
  const headroom = Math.ceil(32 * K);
  return [...DECOR]
    .sort((a, b) => a.cols[0] + a.rows[0] - (b.cols[0] + b.rows[0]))
    .flatMap(room => {
      const x0 = room.cols[0], x1 = room.cols[1] + 1;
      const y0 = room.rows[0], y1 = room.rows[1] + 1;
      const x = (x0 - y1) * HW - 2;
      const y = (x0 + y0) * HH - headroom;
      const canvas = document.createElement('canvas');
      canvas.width = (x1 - y0) * HW - x + 2;
      canvas.height = (x1 + y1) * HH - y + 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return [];
      paintRoom(new Painter(ctx, -x, -y), room);
      const { width, height } = canvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;

      // Se mira el dibujo real: solo cuenta si hay pixeles encima del peón, no
      // alcanza con que esté cerca de la sala.
      const tapa = (gx: number, gy: number, lift: number) => {
        const dentro = gx >= x0 && gx < x1 && gy >= y0 && gy < y1;
        // Pasando el borde sur o este el peón está delante, no detrás.
        if (dentro || gx >= x1 || gy >= y1) return false;
        const u = Math.round((gx - gy) * HW) - x;
        const v = Math.round((gx + gy) * HH + lift) - y;
        let cubiertos = 0;
        for (const du of [-2, 0, 2]) {
          for (const dv of [2, 5, 8, 11]) {
            const px = u + Math.round(du * K), py = v - Math.round(dv * K);
            if (px >= 0 && px < width && py >= 0 && py < height && pixels[(py * width + px) * 4 + 3]! > 200) cubiertos++; // las sombras no tapan
          }
        }
        return cubiertos >= 3;
      };
      return [{ code: room.code, href: canvas.toDataURL(), x, y, width, height, tapa }];
    });
}

/**
 * Las imágenes de cada sala, ya posicionadas en unidades del SVG (sin el origen).
 * Se dibujan una sola vez. `halfTile` es el medio ancho de una casilla en el SVG.
 */
export function spritesDeSalas(halfTile: number): SpriteSala[] {
  cache ??= buildSprites();
  const s = halfTile / HW;
  return cache.map(sp => ({
    ...sp,
    x: sp.x * s,
    y: sp.y * s,
    width: sp.width * s,
    height: sp.height * s,
    tapa: (gx: number, gy: number, lift: number) => sp.tapa(gx, gy, lift / s)
  }));
}


/** Trampilla abierta con escalera hacia abajo. `color` identifica el par conectado. */
function paintPassage(p: Painter, color: string) {
  // Marco de piedra, bloque por bloque.
  p.flat(-0.12, -0.12, 1.64, 1.64, 0, 'rgba(20,8,4,0.35)');
  for (let i = 0; i < 4; i++) {
    const at = i * 0.35;
    const stone = i % 2 ? '#8d8a94' : '#a6a3ad';
    p.box(at, 0, 0, 0.35, 0.18, 2, stone);
    p.box(0, at, 0, 0.18, 0.35, 2, stone);
  }
  // Hueco y escalones: cada uno más oscuro cuanto más abajo.
  p.flat(0.18, 0.18, 1.04, 1.04, 0.5, '#07040a');
  for (let i = 0; i < 5; i++) {
    const tone = shade('#b08a5a', 1 - i * 0.17);
    p.flat(0.22, 1.02 - i * 0.2, 0.96, 0.18, 0.8, tone, shade(tone, 0.55));
  }
  // Resplandor del otro lado.
  p.flat(0.3, 0.22, 0.8, 0.12, 0.8, color);
  p.flat(0.45, 0.36, 0.5, 0.06, 0.8, shade(color, 0.75));
  // Bordes del frente, por delante de la escalera.
  for (let i = 0; i < 4; i++) {
    const at = i * 0.35;
    p.box(at, 1.22, 0, 0.35, 0.18, 2, i % 2 ? '#a6a3ad' : '#8d8a94');
    p.box(1.22, at, 0, 0.18, 0.35, 2, i % 2 ? '#a6a3ad' : '#8d8a94');
  }
  // Tapa de madera abierta hacia atrás, con herrajes y argolla.
  p.box(0.12, -0.12, 2, 1.16, 0.14, 15, '#8a5a30');
  for (let at = 0.4; at < 1.2; at += 0.29) p.south(at, 0.02, 2.5, 0.03, 14, '#5c3a1c', '#5c3a1c');
  p.south(0.14, 0.02, 4.5, 1.12, 1.6, '#4a4a55');
  p.south(0.14, 0.02, 12.5, 1.12, 1.6, '#4a4a55');
  for (const at of [0.22, 1.14]) {
    p.dot(at, 0.02, 5.8, '#d4ac0d');
    p.dot(at, 0.02, 13.8, '#d4ac0d');
  }
  p.blob(0.7, 0.02, 9.5, 2, '#d4ac0d');
  p.dot(0.66, 0.02, 9.8, '#3a2414', 2);
  // Gemas del color del pasadizo en las esquinas.
  for (const [x, y] of [[0.09, 1.31], [1.31, 0.09], [1.31, 1.31]] as const) p.blob(x, y, 3.5, 2, color);
}

/** Lado de la trampilla, en casillas. */
const PASSAGE_SIZE = 1.4;
const passageCache = new Map<string, Omit<SpriteSala, 'code' | 'tapa'>>();

/**
 * Imagen del pasadizo y su posición respecto del centro de la trampilla, en
 * unidades del SVG.
 */
export function spritePasadizo(color: string, halfTile: number) {
  let sprite = passageCache.get(color);
  if (!sprite) {
    const canvas = document.createElement('canvas');
    const x = -Math.ceil(PASSAGE_SIZE * HW) - 6;
    const y = -Math.ceil(24 * K);
    canvas.width = -x * 2;
    canvas.height = Math.ceil(PASSAGE_SIZE * 2 * HH) - y + 8;
    const ctx = canvas.getContext('2d');
    if (ctx) paintPassage(new Painter(ctx, -x, -y), color);
    // El origen de la imagen pasa a ser el centro de la trampilla.
    sprite = { href: canvas.toDataURL(), x, y: y - PASSAGE_SIZE * HH, width: canvas.width, height: canvas.height };
    passageCache.set(color, sprite);
  }
  const s = halfTile / HW;
  return { href: sprite.href, x: sprite.x * s, y: sprite.y * s, width: sprite.width * s, height: sprite.height * s };
}
