import React from 'react';
import type { Card, CardType } from '../../../shared/types';

export type Mark = 'none' | 'cross' | 'check';

interface DetectiveNotebookProps {
  myCards?: { name: string; type: string }[];
  marks: Record<string, Mark>;
  setMarks: React.Dispatch<React.SetStateAction<Record<string, Mark>>>;
  roomDeck: Card[];
}

export function DetectiveNotebook({ myCards = [], marks, setMarks, roomDeck }: DetectiveNotebookProps) {
  
  const cycleMark = (cardName: string, isOwned: boolean) => {
    if (isOwned) return;
    const current = marks[cardName] || 'none';
    const next: Mark = current === 'none' ? 'cross' : current === 'cross' ? 'check' : 'none';
    setMarks({ ...marks, [cardName]: next });
  };

  const renderSection = (title: string, type: CardType) => {
    const items = roomDeck.filter(c => c.type === type).map(c => c.name);
    
    return (
      <div className="flex flex-col h-full bg-white/70 p-3 rounded-lg border border-amber-200/50">
        <h4 className="font-bold text-gray-800 border-b border-amber-300/60 pb-1  uppercase text-20px tracking-widest text-center">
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
                className={`flex justify-between items-center px-2 py-1 rounded-md transition-colors select-none ${
                  isOwned 
                    ? 'bg-gray-400/10 cursor-not-allowed' 
                    : isCross 
                      ? 'bg-yellow-400/20 hover:bg-yellow-400/40 cursor-pointer' 
                      : mark === 'check'
                      ? 'bg-green-400/20 hover:bg-green-400/40 cursor-pointer'
                      : 'hover:bg-amber-900/20 cursor-pointer'
                }`}
              >
                <div className="flex flex-col overflow-hidden mr-2">
                  <span className={`text-[15px] font-medium truncate ${isCross ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                    {item}
                  </span>
                </div>
                <span className="font-bold text-xs shrink-0">
                  {mark === 'cross' ? '❌' : mark === 'check' ? '✅' : '⬜'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#ac9b76] p-3 rounded-xl shadow-xl border border-amber-200 w-full font-sans">
      <h3 className="text-center text-xl font-black mb-6 border-b-2 border-amber-300 pb-2 uppercase tracking-tighter text-white/90">
        📓 Libreta de Pistas
      </h3>
      
      {/* Sistema de 3 columnas para las categorías */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {renderSection('Sospechosos', 'suspect')}
        {renderSection('Armas', 'weapon')}
        {renderSection('Lugares', 'place')}
      </div>
    </div>
  );
}

export default DetectiveNotebook;