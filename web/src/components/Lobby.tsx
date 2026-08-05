import React, { useEffect, useRef, useState } from 'react';
import type { Room, LobbyChatMessage, Card, CardType } from '@wtk/shared';
import { Avatar } from './Avatar';

interface LobbyProps {
  currentRoom: Room;
  userId: string;
  isTableHost: boolean;
  onStartGame: () => void;
  chatMessages: LobbyChatMessage[];
  chatDraft: string;
  setChatDraft: (text: string) => void;
  sendChatMessage: () => void;
  onUpdateDeck: (newDeck: Card[]) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
}

const goldText = { color: 'var(--color-gold-light)' } as const;
const panelStyle = { background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(201,168,76,0.2)' } as const;

export const Lobby: React.FC<LobbyProps> = ({
  currentRoom,
  userId,
  isTableHost,
  onStartGame,
  chatMessages,
  chatDraft,
  setChatDraft,
  sendChatMessage,
  onUpdateDeck,
  onAddBot,
  onRemoveBot,
  onKickPlayer
}) => {
  const [showDeckEditor, setShowDeckEditor] = useState(false);
  const [localDeck, setLocalDeck] = useState<Card[]>([]);

  // El scroll del chat es cosa del DOM, no del hook compartido.
  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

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
    <div className="rounded-xl p-5 flex flex-col h-full" style={panelStyle}>
      <div className="flex justify-between items-center border-b pb-3 mb-4" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
        <h4 className="font-display font-bold uppercase tracking-wider text-sm" style={goldText}>
          {title}
        </h4>
        <button
          onClick={() => addCard(type)}
          className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
          style={{ background: 'rgba(201,168,76,0.15)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.3)' }}
        >
          + Agregar
        </button>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto pr-1 max-h-100">
        {localDeck.filter(c => c.type === type).length === 0 ? (
          <p className="text-center text-sm italic py-4" style={{ color: 'rgba(245,237,216,0.4)' }}>No hay cartas en esta categoría.</p>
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
                  className="flex-1 p-2.5 rounded-lg outline-none text-sm font-medium transition-all"
                  style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(201,168,76,0.25)', color: 'var(--color-cream)' }}
                />
                <button
                  onClick={() => removeCard(i)}
                  className="p-2.5 rounded-lg transition-colors shrink-0"
                  style={{ background: 'rgba(176,32,32,0.15)', border: '1px solid rgba(176,32,32,0.3)', color: '#f87171' }}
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
    <div className="table-screen">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
          <h1 className="font-display text-2xl font-black tracking-tight m-0" style={goldText}>🕵️ Who's the Killer?</h1>
          <span
            className="font-display text-sm font-bold px-3 py-1 rounded-lg tracking-widest"
            style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.3)', color: 'var(--color-gold-light)' }}
          >
            MESA: {currentRoom.id}
          </span>
        </div>

        <p
          className="mb-6 p-3 rounded-xl text-sm"
          style={{ background: 'rgba(201,168,76,0.08)', borderLeft: '4px solid var(--color-gold)', color: 'rgba(245,237,216,0.8)' }}
        >
          Esperando a que todos los viajeros aborden...
        </p>

        <div className="flex flex-wrap gap-6 items-start">
          <div className="flex-1 min-w-65 rounded-xl p-5" style={panelStyle}>
            <h3
              className="font-display text-sm uppercase tracking-widest border-b pb-3 mb-3 flex justify-between items-center"
              style={{ ...goldText, borderColor: 'rgba(201,168,76,0.2)' }}
            >
              Pasajeros
              {isTableHost && currentRoom.players.length < 10 && (
                <button
                  onClick={onAddBot}
                  className="text-xs px-2.5 py-1.5 rounded-lg transition-colors font-bold flex items-center gap-1 normal-case tracking-normal"
                  style={{ background: 'rgba(201,168,76,0.12)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.3)' }}
                >
                  <span>🤖</span> + Bot
                </button>
              )}
            </h3>

            <ul className="flex flex-col gap-2">
              {currentRoom.players.map(p => (
                <li key={p.id} className="flex items-center gap-2 p-2 rounded group" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <Avatar avatarUrl={p.avatarUrl} name={p.name} sizeClassName="w-8 h-8" />
                  <span className="font-medium" style={{ color: 'var(--color-cream)' }}>{p.name}</span>
                  {p.id === userId && (
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-bold"
                      style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
                    >
                      Tú
                    </span>
                  )}
                  {p.isHost && <span title="Anfitrión">👑</span>}

                  {!p.connected && !p.isBot && (
                    <span className="text-xs font-bold ml-auto" style={{ color: '#f87171' }}>🔴 Desconectado</span>
                  )}

                  {isTableHost && p.id !== userId && (
                    <button
                      onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                      className="ml-auto text-xs p-1.5 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      style={{ background: 'rgba(176,32,32,0.15)', color: '#f87171' }}
                      title={p.isBot ? 'Eliminar Bot' : 'Expulsar Jugador'}
                    >
                      {p.isBot ? '❌' : '👢'}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {isTableHost && (
              <div className="flex flex-col gap-3 mt-6">
                <button
                  onClick={handleOpenDeckEditor}
                  className="w-full py-2.5 rounded-lg font-bold text-sm transition-colors flex justify-center items-center gap-2"
                  style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.3)' }}
                >
                  ⚙️ Personalizar Mazo
                </button>
                <button
                  onClick={onStartGame}
                  className="w-full py-3 rounded-lg font-bold transition-colors flex justify-center items-center gap-2"
                  style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#1a1a1a' }}
                >
                  ▶️ Iniciar Partida
                </button>
              </div>
            )}
          </div>

          <div className="flex-[1.5] min-w-70 flex flex-col rounded-xl overflow-hidden" style={panelStyle}>
            <div
              className="px-4 py-3 font-display font-semibold text-sm uppercase tracking-widest"
              style={{ background: 'rgba(0,0,0,0.25)', color: 'var(--color-gold-light)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}
            >
              💬 Chat de la mesa
            </div>
            <div className="h-72 overflow-y-auto p-4 flex flex-col gap-3">
              {chatMessages.length === 0 ? (
                <p className="m-0 text-sm text-center mt-auto mb-auto" style={{ color: 'rgba(245,237,216,0.4)' }}>
                  Aún no hay mensajes. ¡Saluda a tu equipo!
                </p>
              ) : (
                chatMessages.map((m, i) => {
                  const isMe = m.senderId === userId;
                  return (
                    <div
                      key={`${m.ts}-${i}`}
                      className="max-w-[85%] px-3 py-2 rounded-xl text-[0.95rem]"
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        background: isMe ? 'rgba(201,168,76,0.18)' : 'rgba(255,255,255,0.06)',
                        color: 'var(--color-cream)'
                      }}
                    >
                      <div className="text-xs mb-1 font-medium" style={{ color: 'rgba(201,168,76,0.6)' }}>
                        {m.senderName} {isMe && '(Tú)'}
                      </div>
                      <div className="whitespace-pre-wrap wrap-break-word">{m.text}</div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="flex gap-2 p-3 border-t" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                placeholder="Escribe un mensaje…"
                aria-label="Mensaje del chat"
                className="flex-1 px-3 py-2.5 rounded-lg text-sm outline-none"
                style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(201,168,76,0.25)', color: 'var(--color-cream)' }}
                maxLength={500}
              />
              <button
                type="button"
                onClick={sendChatMessage}
                className="px-5 py-2.5 rounded-lg font-bold text-sm transition-colors"
                style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
              >
                Enviar
              </button>
            </div>
          </div>
        </div>
      </div>

      {showDeckEditor && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div
            className="rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
          >
            <div
              className="px-6 py-4 flex justify-between items-center"
              style={{ background: 'rgba(0,0,0,0.25)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}
            >
              <div>
                <h2 className="font-display text-2xl font-bold" style={goldText}>⚙️ Personalizar Mazo</h2>
                <p className="text-sm mt-1" style={{ color: 'rgba(245,237,216,0.6)' }}>
                  Modifica las cartas a tu gusto. Los cambios solo afectarán a esta mesa.
                </p>
              </div>
              <button
                onClick={() => setShowDeckEditor(false)}
                className="w-8 h-8 flex justify-center items-center rounded-full font-bold transition-colors"
                style={{ background: 'rgba(201,168,76,0.12)', color: 'var(--color-gold-light)' }}
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {renderDeckSection('🕵️ Sospechosos', 'suspect')}
                {renderDeckSection('🔪 Armas', 'weapon')}
                {renderDeckSection('📍 Lugares', 'place')}
              </div>
            </div>

            <div className="px-6 py-4 flex gap-4" style={{ borderTop: '1px solid rgba(201,168,76,0.2)' }}>
              <button
                onClick={handleSaveDeck}
                className="flex-1 py-3 rounded-xl font-bold transition-colors text-lg"
                style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
              >
                Guardar Mazo
              </button>
              <button
                onClick={() => setShowDeckEditor(false)}
                className="flex-1 py-3 rounded-xl font-bold transition-colors text-lg"
                style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.3)' }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
