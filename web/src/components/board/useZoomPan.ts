import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

// Zoom y desplazamiento de un SVG moviendo su viewBox: el dibujo sigue siendo
// vectorial (y el pixel art nítido) a cualquier aumento.

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
/** Píxeles de pantalla a partir de los cuales un toque pasa a ser arrastre. */
const DRAG_THRESHOLD = 5;

interface View { z: number; x: number; y: number }

export function useZoomPan(width: number, height: number) {
  const ref = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>({ z: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);

  /** No deja salirse del dibujo. */
  const clamp = useCallback(({ z, x, y }: View): View => {
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
    return {
      z: zoom,
      x: Math.min(width - width / zoom, Math.max(0, x)),
      y: Math.min(height - height / zoom, Math.max(0, y))
    };
  }, [width, height]);

  /** Cambia el zoom dejando quieto el punto (fx, fy), en fracción del área visible. */
  const zoomBy = useCallback((factor: number, fx = 0.5, fy = 0.5) => {
    setView(v => {
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.z * factor));
      return clamp({
        z,
        x: v.x + fx * (width / v.z - width / z),
        y: v.y + fy * (height / v.z - height / z)
      });
    });
  }, [clamp, width, height]);

  const reset = useCallback(() => setView({ z: 1, x: 0, y: 0 }), []);

  const zoomed = view.z > MIN_ZOOM;

  // Listener nativo: el onWheel de React es pasivo y no deja frenar el scroll.
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      // Sin zoom, rueda hacia abajo sigue desplazando la página.
      if (e.deltaY > 0 && !zoomed) return;
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [zoomBy, zoomed]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (pointers.current.size === 0) dragged.current = false;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    const svg = ref.current;
    if (!prev || !svg) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (!dragged.current && !other && Math.hypot(next.x - prev.x, next.y - prev.y) < DRAG_THRESHOLD) return;

    // Capturar recién al arrastrar: capturar en el toque se comería el clic en un destino.
    dragged.current = true;
    svg.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, next);
    const rect = svg.getBoundingClientRect();

    if (other) {
      // Pellizco con dos dedos.
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before > 0) {
        zoomBy(after / before, ((next.x + other.x) / 2 - rect.left) / rect.width, ((next.y + other.y) / 2 - rect.top) / rect.height);
      }
      return;
    }
    setView(v => clamp({
      z: v.z,
      x: v.x - ((next.x - prev.x) * width) / v.z / rect.width,
      y: v.y - ((next.y - prev.y) * height) / v.z / rect.height
    }));
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };

  return {
    zoom: view.z,
    canZoomIn: view.z < MAX_ZOOM,
    zoomed,
    zoomBy,
    reset,
    svgProps: {
      ref,
      viewBox: `${view.x} ${view.y} ${width / view.z} ${height / view.z}`,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onPointerLeave: onPointerEnd,
      // Soltar después de arrastrar no cuenta como elegir destino.
      onClickCapture: (e: React.MouseEvent) => {
        if (dragged.current && e.detail > 0) e.stopPropagation();
      }
    },
    // Con zoom, el dedo mueve el mapa; sin zoom, desplaza la página.
    touchAction: zoomed ? 'none' : 'pan-y'
  };
}
