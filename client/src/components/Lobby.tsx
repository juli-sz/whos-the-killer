import React, { type RefObject } from 'react';
import type { Room, LobbyChatMessage } from '../../../shared/types';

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
  lobbyChatEndRef
}) => {
  return (
    <div className="max-w-4xl mx-auto p-6 font-sans">
      <h1 className="text-4xl font-bold text-gray-800 mb-2">Who's the Killer? 🕵️‍♂️</h1>
      <h2 className="text-xl text-gray-600 mb-6">Mesa: <strong className="text-gray-900 bg-gray-200 px-2 py-1 rounded tracking-widest">{currentRoom.id}</strong></h2>
      
      <p className="text-gray-700 mb-6 bg-blue-50 border-l-4 border-blue-400 p-3 rounded-r">
        Esperando a que todos los viajeros aborden...
      </p>

      <div className="flex flex-wrap gap-6 items-start mt-8">
        {/* Panel Izquierdo: Lista de Jugadores */}
        <div className="flex-1 min-w-[260px] bg-white p-5 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-lg font-bold border-b pb-2 mb-3 text-gray-800">Pasajeros:</h3>
          <ul className="flex flex-col gap-2">
            {currentRoom.players.map(p => (
              <li key={p.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                <span className="font-medium">{p.name}</span>
                {p.id === userId && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">Tú</span>}
                {p.isHost && <span title="Anfitrión">👑</span>}
                {!p.connected && <span className="text-xs text-red-500 font-bold ml-auto">🔴 Desconectado</span>}
              </li>
            ))}
          </ul>

          {isTableHost && (
            <button 
              onClick={onStartGame} 
              className="w-full mt-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-sm transition-colors"
            >
              ▶️ Iniciar Partida
            </button>
          )}
        </div>

        {/* Panel Derecho: Chat del Lobby */}
        <div className="flex-[1.5] min-w-[280px] flex flex-col border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-sm">
          <div className="px-4 py-3 bg-slate-700 text-white font-semibold">
            💬 Chat de la mesa
          </div>
          
          <div className="h-72 overflow-y-auto p-4 flex flex-col gap-3 bg-white">
            {lobbyChatMessages.length === 0 ? (
              <p className="m-0 text-gray-400 text-sm text-center mt-auto mb-auto">
                Aún no hay mensajes. ¡Saluda a tu equipo!
              </p>
            ) : (
              lobbyChatMessages.map((m, i) => {
                const isMe = m.senderId === userId;
                return (
                  <div 
                    key={`${m.ts}-${i}`} 
                    className={`max-w-[85%] px-3 py-2 rounded-xl text-[0.95rem] ${isMe ? 'self-end bg-blue-100 text-blue-900 rounded-tr-none' : 'self-start bg-gray-100 text-gray-800 rounded-tl-none'}`}
                  >
                    <div className="text-xs text-gray-500 mb-1 font-medium">
                      {m.senderName} {isMe && '(Tú)'}
                    </div>
                    <div className="whitespace-pre-wrap break-words">{m.text}</div>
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
              className="flex-1 p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-slate-500"
              maxLength={500} 
            />
            <button 
              type="button" 
              onClick={sendLobbyChat} 
              className="px-5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-lg transition-colors"
            >
              Enviar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};