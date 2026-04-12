import React, { useState, useEffect, useRef } from 'react';
import type { Room, Card } from '../../../shared/types';
import { DetectiveNotebook, type Mark } from './DetectiveNotebook'; 
import type { ActionLog } from '../App';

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

  const [isNotebookOpen, setIsNotebookOpen] = useState(true);
  const [notebookMarks, setNotebookMarks] = useState<Record<string, Mark>>({});
  
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [actionLogs]);

  const getCardTheme = (type: string) => {
    switch (type) {
      case 'suspect': 
        return { bg: 'bg-blue-100 border-blue-400 text-blue-900', icon: '🕵️', label: 'Sospechoso' };
      case 'weapon': 
        return { bg: 'bg-red-100 border-red-400 text-red-900', icon: '🔪', label: 'Arma' };
      case 'place': 
        return { bg: 'bg-emerald-100 border-emerald-400 text-emerald-900', icon: '📍', label: 'Lugar' };
      default: 
        return { bg: 'bg-slate-100 border-slate-400 text-slate-900', icon: '❓', label: 'Desconocido' };
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 font-sans">
      <h1 className="text-3xl font-bold text-white mb-6">Who's the Killer? ✈️</h1>
      
      <div className="flex flex-wrap gap-8 items-start">
        
        <div className="flex-1 min-w-75">
          
          {/* Cartel de Turno */}
          <div className={`p-5 mb-6 rounded-xl border-l-8 shadow-sm ${isMyTurn ? 'bg-white! border-black!' : 'bg-slate-200! border-slate-600!'}`}>
            {isMyTurn ? (
              <h2 className="text-xl font-bold m-0 text-black!">
                🕵️ ¡Es tu turno, Detective {playerName}!
              </h2>
            ) : (
              <h2 className="text-xl font-bold m-0 text-black!">
                ⏳ Esperando a que {currentPlayerName} investigue...
              </h2>
            )}
          </div>

          <div className="flex flex-col gap-4">
            {isMyTurn && (
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowAccuseModal(true)} 
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-md transition-colors"
                >
                  Hacer Acusación
                </button>
                <button 
                  onClick={onNextTurn} 
                  className="px-5 py-2.5 bg-slate-100 border border-slate-300 hover:bg-white text-slate-800 font-bold rounded-lg shadow-sm transition-colors"
                >
                  Pasar Turno
                </button>
              </div>
            )}

            {isTableHost && (
              <div className="flex flex-wrap items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl shadow-sm mt-2">
                <span className="font-bold text-amber-900 mr-2">👑 Controles Admin:</span>
                <button 
                  onClick={onReturnToLobby} 
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg text-sm transition-colors"
                >
                  Volver al Lobby
                </button>
                <button 
                  onClick={onRestartGame} 
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors"
                >
                  Reiniciar Partida
                </button>
              </div>
            )}
          </div>

          <div className="mt-8">
            <h4 className="text-lg font-bold text-slate-200 mb-3">Tu mano:</h4>
            <div className="flex gap-3 flex-wrap">
              {myCards.map((card, i) => {
                const theme = getCardTheme(card.type);
                return (
                  <div 
                    key={i} 
                    className={`px-4 py-3 border-2 rounded-xl min-w-30 shadow-sm flex flex-col items-center justify-center ${theme.bg}`}
                  >
                    <span className="text-[10px] uppercase font-black opacity-70 mb-1 tracking-wider">
                      {theme.icon} {theme.label}
                    </span>
                    <span className="font-bold text-center text-sm">{card.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-10 mb-8">
            <h4 className="text-lg font-bold text-slate-200 mb-3 flex items-center gap-2">
              📜 Historial de Investigación
            </h4>
            <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4 h-64 overflow-y-auto flex flex-col gap-3 shadow-inner backdrop-blur-sm">
              {actionLogs.length === 0 ? (
                <p className="text-slate-400 italic text-sm m-0 text-center mt-auto mb-auto">
                  La investigación acaba de comenzar. Aún no hay pistas reveladas.
                </p>
              ) : (
                actionLogs.map(log => (
                  <div 
                    key={log.id} 
                    className={`p-3 rounded-lg border text-[0.95rem] whitespace-pre-wrap leading-relaxed ${
                      log.type === 'success' 
                        ? 'bg-emerald-900/40 border-emerald-700 text-emerald-100' 
                        : 'bg-slate-800 border-slate-600 text-slate-200'
                    }`}
                  >
                    {log.text}
                  </div>
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          </div>

        </div>

        <div className="w-full max-w-[320px] flex-none">
          <button 
            onClick={() => setIsNotebookOpen(!isNotebookOpen)}
            className="w-full mb-3 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl shadow-md flex justify-between items-center transition-colors border border-slate-600"
          >
            <span className="flex items-center gap-2">📓 {isNotebookOpen ? 'Ocultar Libreta' : 'Mostrar Libreta'}</span>
            <span>{isNotebookOpen ? '▼' : '▶'}</span>
          </button>
          
          <div className={`${isNotebookOpen ? 'block' : 'hidden'}`}>
            <DetectiveNotebook 
              myCards={myCards} 
              marks={notebookMarks} 
              setMarks={setNotebookMarks} 
              roomDeck={currentRoom.deck}
            />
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