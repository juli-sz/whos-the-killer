import { useState } from 'react';

type Mark = 'none' | 'cross' | 'check';

const ALL_CARDS = {
  suspects: ['El Mochilero', 'La Azafata', 'El Guía Turístico', 'El Piloto', 'El Recepcionista', 'El Influencer'],
  weapons: ['Palo de Selfie', 'Pasaporte Falso', 'Café Envenenado', 'Candado de Valija', 'Souvenir Pesado', 'Almohada de Cuello'],
  places: ['Aeropuerto', 'Habitación de Hotel', 'Ruinas Antiguas', 'Playa', 'Mercado Callejero', 'Museo', 'Tren Nocturno', 'Restaurante', 'Aduana']
};

export function DetectiveNotebook() {
  const [marks, setMarks] = useState<Record<string, Mark>>({});

  const cycleMark = (cardName: string) => {
    const current = marks[cardName] || 'none';
    const next: Mark = current === 'none' ? 'cross' : current === 'cross' ? 'check' : 'none';
    setMarks({ ...marks, [cardName]: next });
  };

  const renderSection = (title: string, items: string[]) => (
    <div className="mb-5">
      <h4 className="font-bold text-gray-800 border-b border-amber-300/60 pb-1 mb-2 uppercase text-xs tracking-wider">
        {title}
      </h4>
      <div className="flex flex-col gap-0.5">
        {items.map(item => {
          const mark = marks[item];
          const isCross = mark === 'cross';
          
          return (
            <div 
              key={item} 
              onClick={() => cycleMark(item)}
              className={`flex justify-between items-center px-2 py-1.5 cursor-pointer rounded-md transition-colors select-none ${
                isCross 
                  ? 'bg-yellow-400/30 hover:bg-yellow-400/50' 
                  : 'hover:bg-amber-900/10'
              }`}
            >
              <span className={`text-sm font-medium ${isCross ? 'text-gray-500 line-through' : 'text-gray-800'}`}>
                {item}
              </span>
              <span className="font-bold text-sm ml-2">
                {mark === 'cross' ? '❌' : mark === 'check' ? '✅' : '⬜'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="bg-[#fffbe6] p-5 rounded-lg shadow-md border border-amber-200 w-full max-w-[320px] font-sans">
      <h3 className="text-center text-lg font-bold text-gray-900 mb-4 border-b-2 border-amber-300 pb-2">
        📓 Libreta de Pistas
      </h3>
      
      {renderSection('Sospechosos', ALL_CARDS.suspects)}
      {renderSection('Armas', ALL_CARDS.weapons)}
      {renderSection('Lugares', ALL_CARDS.places)}
    </div>
  );
}

export default DetectiveNotebook;