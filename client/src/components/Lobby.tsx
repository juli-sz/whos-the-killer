import React, { useState, type RefObject } from 'react';
import type { Room, LobbyChatMessage, Card, CardType } from '../../../shared/types';

interface LobbyProps {
  currentRoom: Room;
  userId: string;
  isTableHost: boolean;
  onStartGame: () => void;
  lobbyChatMessages: LobbyChatMessage[];
  lobbyChatDraft: string;
  setLobbyChatDraft: (text: string) => void;
  sendLobbyChat: () => void;
  lobbyChatEndRef: RefObject<HTMLDivElement | null>;
  onUpdateDeck: (newDeck: Card[]) => void;
  onAddBot: () => void;                
  onRemoveBot: (botId: string) => void; 
  onKickPlayer: (playerId: string) => void; // <-- NUEVA PROP
}

export const Lobby: React.FC<LobbyProps> = ({
  currentRoom,
  userId,
  isTableHost,
  onStartGame,
  lobbyChatMessages,
  lobbyChatDraft,
  setLobbyChatDraft,
  sendLobbyChat,
  lobbyChatEndRef,
  onUpdateDeck,
  onAddBot,
  onRemoveBot,
  onKickPlayer
}) => {
  const [showDeckEditor, setShowDeckEditor] = useState(false);
  const [localDeck, setLocalDeck] = useState<Card[]>([]);

  const handleOpenDeckEditor = () => {
    if (currentRoom.deck) {
      setLocalDeck([...currentRoom.deck]);
    }
    setShowDeckEditor(true);
  };

  const handleSaveDeck = () => {
    onUpdateDeck(localDeck);
    setShowDeckEditor(false);
  };

  const updateCardName = (index: number, newName: string) => {
    const newDeck = [...localDeck];
    newDeck[index].name = newName;
    setLocalDeck(newDeck);
  };

  const removeCard = (index: number) => {
    const newDeck = [...localDeck];
    newDeck.splice(index, 1);
    setLocalDeck(newDeck);
  };

  const addCard = (type: CardType) => {
    setLocalDeck([...localDeck, { name: 'Nueva Carta', type }]);
  };

  const renderDeckSection = (title: string, type: CardType) => (
    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
      <div className="flex justify-between items-center border-b border-slate-300 pb-3 mb-4">
        <h4 className="font-bold text-slate-800 uppercase tracking-wider text-sm flex items-center gap-2">
          {title}
        </h4>
        <button 
          onClick={() => addCard(type)} 
          className="px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded-lg text-xs transition-colors shadow-sm"
        >
          + Agregar
        </button>
      </div>
      
      <div className="flex flex-col gap-3 overflow-y-auto pr-1 max-h-100">
        {localDeck.filter(c => c.type === type).length === 0 ? (
          <p className="text-center text-slate-400 text-sm italic py-4">No hay cartas en esta categoría.</p>
        ) : (
          localDeck.map((card, i) => {
            if (card.type !== type) return null;
            return (
              <div key={i} className="flex gap-2 items-center">
                <input 
                  type="text" 
                  value={card.name} 
                  onChange={(e) => updateCardName(i, e.target.value)}
                  aria-label={`Editar nombre de carta de tipo ${type}`}
                  placeholder="Nombre de la carta"
                  className="flex-1 p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-sm font-medium transition-all shadow-sm"
                />
                <button 
                  onClick={() => removeCard(i)} 
                  className="p-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors shrink-0 border border-red-100 shadow-sm" 
                  title="Borrar carta"
                  aria-label="Borrar carta"
                >
                  🗑️
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-6 font-sans">
      <h1 className="text-4xl font-bold text-gray-800 mb-2">Who's the Killer? 🕵️‍♂️</h1>
      <h2 className="text-xl text-gray-600 mb-6">Mesa: <strong className="text-gray-900 bg-gray-200 px-2 py-1 rounded tracking-widest">{currentRoom.id}</strong></h2>
      
      <p className="text-gray-700 mb-6 bg-blue-50 border-l-4 border-blue-400 p-3 rounded-r">
        Esperando a que todos los viajeros aborden...
      </p>

      <div className="flex flex-wrap gap-6 items-start">
        <div className="flex-1 min-w-65 bg-white p-5 rounded-xl shadow-sm border border-gray-200">
          
          <h3 className="text-lg font-bold border-b pb-2 mb-3 text-gray-800 flex justify-between items-center">
            Pasajeros:
            {isTableHost && currentRoom.players.length < 10 && (
              <button 
                onClick={onAddBot} 
                className="text-xs bg-sky-100 hover:bg-sky-200 text-sky-700 px-2.5 py-1.5 rounded-lg transition-colors font-bold flex items-center gap-1"
              >
                <span>🤖</span> + Bot
              </button>
            )}
          </h3>

          <ul className="flex flex-col gap-2">
            {currentRoom.players.map(p => (
              <li key={p.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded group">
                <span className="font-medium">{p.name}</span>
                {p.id === userId && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">Tú</span>}
                {p.isHost && <span title="Anfitrión">👑</span>}
                
                {!p.connected && !p.isBot && <span className="text-xs text-red-500 font-bold ml-auto">🔴 Desconectado</span>}
                
                {/* BOTÓN PARA ELIMINAR BOTS O JUGADORES */}
                {isTableHost && p.id !== userId && (
                  <button 
                    onClick={() => p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id)} 
                    className="ml-auto text-xs p-1.5 bg-red-100 hover:bg-red-200 text-red-600 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                    title={p.isBot ? "Eliminar Bot" : "Expulsar Jugador"}
                  >
                    {p.isBot ? '❌' : '👢'}
                  </button>
                )}
              </li>
            ))}
          </ul>

          {isTableHost && (
            <div className="flex flex-col gap-3 mt-6">
              <button onClick={handleOpenDeckEditor} className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold border border-slate-300 rounded-lg shadow-sm transition-colors text-sm flex justify-center items-center gap-2">
                ⚙️ Personalizar Mazo
              </button>
              <button onClick={onStartGame} className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-sm transition-colors flex justify-center items-center gap-2">
                ▶️ Iniciar Partida
              </button>
            </div>
          )}
        </div>

        <div className="flex-[1.5] min-w-70 flex flex-col border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-sm">
          <div className="px-4 py-3 bg-slate-700 text-white font-semibold">
            💬 Chat de la mesa
          </div>
          <div className="h-72 overflow-y-auto p-4 flex flex-col gap-3 bg-white">
            {lobbyChatMessages.length === 0 ? (
              <p className="m-0 text-gray-400 text-sm text-center mt-auto mb-auto">Aún no hay mensajes. ¡Saluda a tu equipo!</p>
            ) : (
              lobbyChatMessages.map((m, i) => {
                const isMe = m.senderId === userId;
                return (
                  <div key={`${m.ts}-${i}`} className={`max-w-[85%] px-3 py-2 rounded-xl text-[0.95rem] ${isMe ? 'self-end bg-blue-100 text-blue-900 rounded-tr-none' : 'self-start bg-gray-100 text-gray-800 rounded-tl-none'}`}>
                    <div className="text-xs text-gray-500 mb-1 font-medium">{m.senderName} {isMe && '(Tú)'}</div>
                    <div className="whitespace-pre-wrap wrap-break-word">{m.text}</div>
                  </div>
                );
              })
            )}
            <div ref={lobbyChatEndRef} />
          </div>
          <div className="flex gap-2 p-3 border-t border-gray-200 bg-gray-50">
            <input 
              type="text" 
              value={lobbyChatDraft} 
              onChange={(e) => setLobbyChatDraft(e.target.value)} 
              onKeyDown={(e) => e.key === 'Enter' && sendLobbyChat()} 
              placeholder="Escribe un mensaje…" 
              aria-label="Mensaje del chat"
              className="flex-1 p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-slate-500" 
              maxLength={500} 
            />
            <button type="button" onClick={sendLobbyChat} className="px-5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-lg transition-colors">Enviar</button>
          </div>
        </div>
      </div>

      {showDeckEditor && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">⚙️ Personalizar Mazo</h2>
                <p className="text-sm text-slate-500 mt-1">Modifica las cartas a tu gusto. Los cambios solo afectarán a esta mesa.</p>
              </div>
              <button 
                onClick={() => setShowDeckEditor(false)} 
                className="w-8 h-8 flex justify-center items-center rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 transition-colors font-bold"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto bg-slate-100/50 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {renderDeckSection('🕵️ Sospechosos', 'suspect')}
                {renderDeckSection('🔪 Armas', 'weapon')}
                {renderDeckSection('📍 Lugares', 'place')}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-white flex gap-4">
              <button onClick={handleSaveDeck} className="flex-1 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-sm transition-colors text-lg">
                Guardar Mazo
              </button>
              <button onClick={() => setShowDeckEditor(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-300 transition-colors text-lg">
                Cancelar
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};