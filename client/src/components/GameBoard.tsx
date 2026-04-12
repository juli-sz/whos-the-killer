import React, { useState, useEffect, useRef } from 'react';
import type { Room, Card } from '../../../shared/types';
import { DetectiveNotebook, type Mark } from './DetectiveNotebook'; 
import type { ActionLog } from '../hooks/useGameSocket';

interface GameBoardProps {
  currentRoom: Room;
  playerName: string;
  isMyTurn: boolean;
  currentPlayerName: string;
  isTableHost: boolean;
  myCards: { name: string; type: string }[];
  showAccuseModal: boolean;
  setShowAccuseModal: (show: boolean) => void;
  selection: { suspect: string; weapon: string; place: string };
  setSelection: React.Dispatch<React.SetStateAction<{ suspect: string; weapon: string; place: string; }>>;
  onSendAccusation: () => void;
  onNextTurn: () => void;
  showWinnerModal: boolean;
  winnerName: string | null;
  onRestartGame: () => void;
  onReturnToLobby: () => void;
  accusationFeedback: { message: string; victorious: boolean } | null;
  setAccusationFeedback: (feedback: { message: string; victorious: boolean } | null) => void;
  actionLogs: ActionLog[];
}

export const GameBoard: React.FC<GameBoardProps> = ({
  currentRoom,
  playerName,
  isMyTurn,
  currentPlayerName,
  isTableHost,
  myCards,
  showAccuseModal,
  setShowAccuseModal,
  selection,
  setSelection,
  onSendAccusation,
  onNextTurn,
  showWinnerModal,
  winnerName,
  onRestartGame,
  onReturnToLobby,
  accusationFeedback,
  setAccusationFeedback,
  actionLogs
}) => {

  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [notebookMarks, setNotebookMarks] = useState<Record<string, Mark>>({});
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [actionLogs]);

  const getCardTheme = (type: string) => {
    switch (type) {
      case 'suspect': return { bg: 'bg-blue-100 border-blue-400 text-blue-900', icon: '🕵️', label: 'Sospechoso' };
      case 'weapon': return { bg: 'bg-red-100 border-red-400 text-red-900', icon: '🔪', label: 'Arma' };
      case 'place': return { bg: 'bg-emerald-100 border-emerald-400 text-emerald-900', icon: '📍', label: 'Lugar' };
      default: return { bg: 'bg-slate-100 border-slate-400 text-slate-900', icon: '❓', label: 'Desconocido' };
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 font-sans">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-black text-white tracking-tighter">Who's the Killer? ✈️</h1>
        
        
      </div>
      
      <div className="flex flex-col gap-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="flex flex-col gap-6">
            <div className={`p-6 rounded-2xl border-l-12 shadow-lg ${isMyTurn ? 'bg-white! border-black!' : 'bg-slate-200! border-slate-600!'}`}>
              {isMyTurn ? (
                <h2 className="text-2xl font-black m-0 text-black! uppercase">🕵️ ¡Tu turno, Detective {playerName}!</h2>
              ) : (
                <h2 className="text-2xl font-bold m-0 text-black!">⏳ Turno de {currentPlayerName}...</h2>
              )}
            </div>

            <div className="flex flex-wrap gap-4">
              <button 
          onClick={() => setIsNotebookOpen(!isNotebookOpen)}
          className="py-2 px-6 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl shadow-md transition-all border border-slate-600 flex items-center gap-3"
        >
          <span>{isNotebookOpen ? 'Ocultar Libreta' : 'Ver Libreta'}</span>
          <span className="bg-slate-600 px-2 rounded">{isNotebookOpen ? '▼' : '📓'}</span>
      </button>
              {isMyTurn && (
                <>
                  <button onClick={() => setShowAccuseModal(true)} className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl shadow-xl transition-transform hover:scale-105 active:scale-95 uppercase tracking-widest">Accusation</button>
                  <button onClick={onNextTurn} className="px-8 py-4 bg-white border-2 border-slate-300 hover:bg-slate-50 text-slate-900 font-black rounded-2xl shadow-md transition-all uppercase tracking-widest">Pasar Turno</button>
                </>
              )}
              {isTableHost && (
                <div className="flex gap-2 p-2 bg-amber-50 rounded-2xl border border-amber-200">
                  <button onClick={onReturnToLobby} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs uppercase">Lobby</button>
                  <button onClick={onRestartGame} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs uppercase">Reiniciar</button>
                  
                </div>
              )}
            </div>
            
            

          <div className="flex flex-col h-full">
            <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Archivo de Pistas:</h4>
            <div className="bg-slate-900/40 border border-slate-700/50 rounded-3xl p-6 h-75 overflow-y-auto flex flex-col gap-3 shadow-inner backdrop-blur-md">
              {actionLogs.length === 0 ? (
                <p className="text-slate-500 italic text-sm m-auto">Sin actividad reciente en la escena del crimen.</p>
              ) : (
                actionLogs.map(log => (
                  <div key={log.id} className={`p-4 rounded-2xl border text-sm leading-relaxed ${log.type === 'success' ? 'bg-emerald-900/30 border-emerald-700 text-emerald-100' : 'bg-slate-800/80 border-slate-700 text-slate-200'}`}>{log.text}</div>
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        </div>
        

        <div className={`transition-all duration-500 ease-in-out ${isNotebookOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10 pointer-events-none hidden'}`}>
          <DetectiveNotebook 
            myCards={myCards} 
            marks={notebookMarks} 
            setMarks={setNotebookMarks} 
            roomDeck={currentRoom.deck}
          />
        </div>

        <div className="mt-4">
              <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Tu mano de cartas:</h4>
              <div className="flex gap-4 flex-wrap">
                {myCards.map((card, i) => {
                  const theme = getCardTheme(card.type);
                  return (
                    <div key={i} className={`px-4 py-4 border-2 rounded-2xl min-w-32 shadow-md flex flex-col items-center justify-center transition-transform hover:-translate-y-1 ${theme.bg}`}>
                      <span className="text-[9px] uppercase font-black opacity-60 mb-2 tracking-widest">{theme.icon} {theme.label}</span>
                      <span className="font-bold text-center text-sm leading-tight">{card.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
      </div>

      {showWinnerModal && winnerName && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-2xl max-w-md w-full text-center shadow-2xl">
            <h2 className="text-3xl font-bold mb-2 text-slate-800">🏆 ¡Partida terminada!</h2>
            <p className="text-lg my-4 text-slate-600">
              El ganador es <strong className="text-slate-900 text-xl">{winnerName}</strong>.
            </p>
            {isTableHost ? (
              <div className="flex flex-col gap-3 mt-6">
                <button onClick={onRestartGame} className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors">
                  Empezar una nueva partida
                </button>
                <button onClick={onReturnToLobby} className="p-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors">
                  Volver al lobby
                </button>
              </div>
            ) : (
              <p className="text-slate-500 mt-6 text-sm">
                Esperando a que el anfitrión de la mesa elija el siguiente paso…
              </p>
            )}
          </div>
        </div>
      )}

      

      {accusationFeedback && !showWinnerModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md flex flex-col gap-4 shadow-2xl text-slate-800">
            <h3 className="text-xl font-bold m-0 border-b pb-2 text-center">
              Resultado de la Investigación
            </h3>
            
            <div className="whitespace-pre-wrap text-slate-700 text-[1.05rem] my-2 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              {accusationFeedback.message}
            </div>

            <button 
              onClick={() => setAccusationFeedback(null)} 
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-sm transition-colors mt-2"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {showAccuseModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-sm flex flex-col gap-4 shadow-2xl text-slate-800">
            <h3 className="text-xl font-bold m-0 border-b border-slate-200 pb-2">¿Quién es el culpable?</h3>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-sky-600 uppercase tracking-wider">🕵️ Sospechoso</label>
              <select aria-label="Elegir sospechoso" value={selection.suspect} onChange={(e) => setSelection({ ...selection, suspect: e.target.value })} className="p-2.5 border border-sky-200 bg-sky-50/50 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-slate-800 font-medium">
                <option value="">Selecciona Sospechoso</option>
                {currentRoom.deck
                  .filter((card: Card) => card.type === 'suspect' && !myCards.some(myCard => myCard.name === card.name) && notebookMarks[card.name] !== 'cross')
                  .map((card: Card) => (
                    <option key={card.name} value={card.name}>{card.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-rose-600 uppercase tracking-wider">🔪 Arma</label>
              <select aria-label="Elegir arma" value={selection.weapon} onChange={(e) => setSelection({ ...selection, weapon: e.target.value })} className="p-2.5 border border-rose-200 bg-rose-50/50 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none text-slate-800 font-medium">
                <option value="">Selecciona Arma</option>
                {currentRoom.deck
                  .filter((card: Card) => card.type === 'weapon' && !myCards.some(myCard => myCard.name === card.name) && notebookMarks[card.name] !== 'cross')
                  .map((card: Card) => (
                    <option key={card.name} value={card.name}>{card.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black text-emerald-600 uppercase tracking-wider">📍 Lugar</label>
              <select aria-label="Elegir lugar" value={selection.place} onChange={(e) => setSelection({ ...selection, place: e.target.value })} className="p-2.5 border border-emerald-200 bg-emerald-50/50 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-800 font-medium">
                <option value="">Selecciona Lugar</option>
                {currentRoom.deck
                  .filter((card: Card) => card.type === 'place' && !myCards.some(myCard => myCard.name === card.name) && notebookMarks[card.name] !== 'cross')
                  .map((card: Card) => (
                    <option key={card.name} value={card.name}>{card.name}</option>
                ))}
              </select>
            </div>
            
            <div className="flex gap-3 mt-6 pt-2">
              <button onClick={onSendAccusation} className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-sm transition-colors">
                Confirmar
              </button>
              <button onClick={() => setShowAccuseModal(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-bold rounded-xl transition-colors">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};