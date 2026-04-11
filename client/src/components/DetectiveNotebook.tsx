import React from 'react';

export type Mark = 'none' | 'cross' | 'check';

const ALL_CARDS = {
  suspects: ['El Mochilero', 'La Azafata', 'El Guía Turístico', 'El Piloto', 'El Recepcionista', 'El Influencer'],
  weapons: ['Palo de Selfie', 'Pasaporte Falso', 'Café Envenenado', 'Candado de Valija', 'Souvenir Pesado', 'Almohada de Cuello'],
  places: ['Aeropuerto', 'Habitación de Hotel', 'Ruinas Antiguas', 'Playa', 'Mercado Callejero', 'Museo', 'Tren Nocturno', 'Restaurante', 'Aduana']
};

interface DetectiveNotebookProps {
  myCards?: { name: string; type: string }[];
  marks: Record<string, Mark>;
  setMarks: React.Dispatch<React.SetStateAction<Record<string, Mark>>>;
}

export function DetectiveNotebook({ myCards = [], marks, setMarks }: DetectiveNotebookProps) {
  
  const cycleMark = (cardName: string, isOwned: boolean) => {
    if (isOwned) return;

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
          const isOwned = myCards.some(c => c.name === item);
          const mark = isOwned ? 'cross' : (marks[item] || 'none');
          const isCross = mark === 'cross';
          
          return (
            <div 
              key={item} 
              onClick={() => cycleMark(item, isOwned)}
              className={`flex justify-between items-center px-2 py-1.5 rounded-md transition-colors select-none ${
                isOwned 
                  ? 'bg-gray-400/20 cursor-not-allowed' 
                  : isCross 
                    ? 'bg-yellow-400/30 hover:bg-yellow-400/50 cursor-pointer' 
                    : 'hover:bg-amber-900/10 cursor-pointer'
              }`}
            >
              <div className="flex flex-col">
                <span className={`text-sm font-medium ${isCross ? 'text-gray-500 line-through' : 'text-gray-800'}`}>
                  {item}
                </span>
                {isOwned && (
                  <span className="text-[10px] text-blue-600 font-bold uppercase leading-none">En tu mano</span>
                )}
              </div>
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
      <h3 className="text-center text-lg font-bold text-gray-900 mb-4 border-b-2 border-amber-300 pb-2 text-black" style={{ color: 'black' }}>
        📓 Libreta de Pistas
      </h3>
      
      {renderSection('Sospechosos', ALL_CARDS.suspects)}
      {renderSection('Armas', ALL_CARDS.weapons)}
      {renderSection('Lugares', ALL_CARDS.places)}
    </div>
  );
}

export default DetectiveNotebook;