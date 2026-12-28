import React from 'react';

// Vista previa 3D de cada mazo, construida con CSS 3D (sin imágenes):
//  · Clásico: caja blanca de cartas girando lentamente sobre su eje.
//  · Custom: abanico de cartas que se despliega desde la base.
// La animación de entrada depende de la clave `kind`: al cambiar de mazo el
// componente se vuelve a montar y la animación corre de nuevo.
// Con prefers-reduced-motion la caja queda quieta en un ángulo fijo y el abanico
// aparece sin desplegarse.

type DeckKind = 'clasico' | 'custom';

const BOX = { w: 112, h: 160, d: 44 };

function Box3D() {
  const { w, h, d } = BOX;
  // Cada cara se centra en el contenedor y se empuja hacia afuera con translateZ.
  const face = (fw: number, fh: number, transform: string, background: string, extra?: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute',
    width: fw,
    height: fh,
    left: (w - fw) / 2,
    top: (h - fh) / 2,
    transform,
    background,
    backfaceVisibility: 'hidden',
    ...extra
  });

  const sideGradient = 'linear-gradient(90deg, #d9d6e4, #b8b3c9)';

  return (
    <div className="deck3d-tilt" style={{ width: w, height: h, transformStyle: 'preserve-3d' }}>
      <div className="deck3d-spin" style={{ position: 'relative', width: w, height: h, transformStyle: 'preserve-3d' }}>
        {/* Frente con banda dorada y rótulo */}
        <div
          style={face(w, h, `translateZ(${d / 2}px)`, 'linear-gradient(180deg, #ffffff 0%, #ecebf3 100%)', {
            borderRadius: 6,
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.05)'
          })}
        >
          <div className="absolute inset-x-0 top-[38%] h-9 flex items-center justify-center" style={{ background: 'linear-gradient(90deg, #c9a100, #ffd60a, #c9a100)' }}>
            <span className="font-display text-[15px] uppercase tracking-[0.2em]" style={{ color: '#0b0614' }}>Clásico</span>
          </div>
          <div className="absolute inset-x-0 top-[22%] text-center font-display text-[11px] uppercase tracking-[0.3em]" style={{ color: '#6b6585' }}>
            Mazo
          </div>
        </div>

        {/* Dorso */}
        <div style={face(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, 'linear-gradient(180deg, #f3f2f8, #dcd9e7)', { borderRadius: 6 })} />

        {/* Laterales */}
        <div style={face(d, h, `rotateY(90deg) translateZ(${w / 2}px)`, sideGradient)} />
        <div style={face(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`, sideGradient)} />

        {/* Tapa y base */}
        <div style={face(w, d, `rotateX(90deg) translateZ(${h / 2}px)`, 'linear-gradient(180deg, #ffffff, #f2f1f7)')} />
        <div style={face(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`, '#9d98b0')} />
      </div>
    </div>
  );
}

const FAN_CARDS = [
  { angle: -24, delay: 0 },
  { angle: -12, delay: 0.08 },
  { angle: 0, delay: 0.16 },
  { angle: 12, delay: 0.24 },
  { angle: 24, delay: 0.32 }
];

function CardFan3D() {
  return (
    <div className="relative" style={{ width: 0, height: 0, transformStyle: 'preserve-3d' }}>
      {FAN_CARDS.map((card, i) => (
        <div
          key={i}
          className="deck3d-fan-card absolute"
          style={{
            width: 104,
            height: 146,
            left: -52,
            top: -73,
            transformOrigin: '50% 100%',
            ['--a' as string]: `${card.angle}deg`,
            animationDelay: `${card.delay}s`,
            zIndex: i
          }}
        >
          {/* Dorso de carta: blanco con borde dorado y emblema */}
          <div
            className="flex h-full w-full items-center justify-center rounded-xl"
            style={{
              background: 'linear-gradient(160deg, #ffffff 0%, #e9e6f2 100%)',
              boxShadow: '0 10px 20px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(0,0,0,0.06)',
              border: '1px solid rgba(0,0,0,0.08)'
            }}
          >
            <div
              className="flex h-[84%] w-[84%] items-center justify-center rounded-lg"
              style={{ border: '2px solid rgba(201,161,0,0.8)', background: 'repeating-linear-gradient(45deg, #f7f6fb 0 6px, #ebe8f4 6px 12px)' }}
            >
              <span className="font-display text-3xl" style={{ color: '#c9a100' }} aria-hidden>?</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export const DeckPreview3D: React.FC<{ kind: DeckKind }> = ({ kind }) => (
  <div
    role="img"
    aria-label={kind === 'clasico' ? 'Caja 3D del mazo Clásico' : 'Abanico de cartas del mazo Custom'}
    className="relative flex h-56 shrink-0 items-center justify-center overflow-hidden rounded-2xl"
    style={{
      background: 'radial-gradient(ellipse at 50% 30%, rgba(255,214,10,0.25), transparent 62%), linear-gradient(180deg, #1c1030 0%, #0b0614 100%)',
      border: '1px solid rgba(255,214,10,0.25)'
    }}
  >
    <div key={kind} className={`relative flex items-center justify-center ${kind === 'clasico' ? 'anim-deck-rise' : ''}`} style={{ perspective: 900 }}>
      {kind === 'clasico' ? <Box3D /> : <CardFan3D />}
    </div>
    {/* Sombra del piso */}
    <span aria-hidden className="absolute bottom-6 h-3 w-40 rounded-full blur-md" style={{ background: 'rgba(0,0,0,0.6)' }} />
  </div>
);
