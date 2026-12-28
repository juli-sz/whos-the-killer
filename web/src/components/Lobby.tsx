import React, { useEffect, useId, useRef, useState, useCallback } from 'react';
import { createDefaultDeck, type Room, type LobbyChatMessage, type Card, type GameMode } from '@wtk/shared';
import { Avatar } from './Avatar';
import { DeckPicker } from './DeckPicker';
import { BoardPicker } from './BoardPicker';
import { ModePicker } from './ModePicker';

// Espaciado: escala de 8px (gap-2 = 8, gap-4 = 16, gap-6 = 24, p-6 = 24, mb-8 = 32).
// Accesibilidad: botones de 44px mínimo, foco visible por teclado, la lista de
// pasajeros y el chat se anuncian a lectores de pantalla.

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
  onUpdateMode: (mode: GameMode) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (playerId: string) => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]';

const INPUT_CLASS =
  'h-11 w-full rounded-xl px-4 text-[15px] font-medium outline-none transition-shadow duration-200 motion-reduce:transition-none placeholder:text-[#8b82a3] focus:shadow-[0_0_0_3px_rgba(255,214,10,0.35)]';

const INPUT_STYLE = {
  background: 'rgba(0,0,0,0.35)',
  border: '1px solid rgba(255,214,10,0.3)',
  color: 'var(--color-cream)'
} as const;

const GHOST_STYLE = {
  background: 'rgba(255,214,10,0.12)',
  color: 'var(--color-gold-light)',
  border: '1px solid rgba(255,214,10,0.35)'
} as const;

const PRIMARY_STYLE = {
  background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))',
  color: '#0b0614'
} as const;

const PANEL_CLASS = 'rounded-2xl p-6';
const PANEL_STYLE = {
  background: 'linear-gradient(180deg, rgba(28,16,48,0.85) 0%, rgba(11,6,20,0.9) 100%)',
  border: '1px solid rgba(255,214,10,0.25)'
} as const;

const HEADING_STYLE = { color: 'var(--color-gold-light)' } as const;
const MUTED_TEXT = { color: 'rgba(248,245,255,0.75)' } as const;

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
  onUpdateMode,
  onAddBot,
  onRemoveBot,
  onKickPlayer
}) => {
  const ids = useId();
  const [showDeckPicker, setShowDeckPicker] = useState(false);
  const deckButtonRef = useRef<HTMLButtonElement>(null);
  const [showBoardPicker, setShowBoardPicker] = useState(false);
  const [showModePicker, setShowModePicker] = useState(false);
  const modeButtonRef = useRef<HTMLButtonElement>(null);
  const closeModePicker = useCallback(() => {
    setShowModePicker(false);
    modeButtonRef.current?.focus();
  }, []);
  const mode: GameMode = currentRoom.mode ?? 'tablero';
  const boardButtonRef = useRef<HTMLButtonElement>(null);
  const closeBoardPicker = useCallback(() => {
    setShowBoardPicker(false);
    boardButtonRef.current?.focus();
  }, []);

  // El scroll del chat es cosa del DOM, no del hook compartido.
  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Cerrar el selector devuelve el foco al botón que lo abrió.
  const closeDeckPicker = useCallback(() => {
    setShowDeckPicker(false);
    deckButtonRef.current?.focus();
  }, []);

  const saveDeck = useCallback(
    (deck: Card[]) => {
      onUpdateDeck(deck);
      closeDeckPicker();
    },
    [onUpdateDeck, closeDeckPicker]
  );

  const canAddBot = isTableHost && currentRoom.players.length < 10;

  return (
    <div className="table-screen">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
        {/* Encabezado */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-4xl uppercase leading-none tracking-wide sm:text-5xl" style={HEADING_STYLE}>
            <span aria-hidden className="mr-2">🕵️</span>
            Who's the Killer?
          </h1>
          <div
            className="flex flex-col items-end rounded-2xl px-4 py-2"
            style={{ background: 'rgba(255,214,10,0.12)', border: '1px solid rgba(255,214,10,0.4)' }}
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: 'rgba(255,243,160,0.8)' }}>
              Código de mesa
            </span>
            <span className="font-display text-2xl tracking-[0.2em]" style={HEADING_STYLE}>
              {currentRoom.id}
            </span>
          </div>
        </header>

        {/* Estado */}
        <p
          role="status"
          className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px]"
          style={{ background: 'rgba(255,214,10,0.08)', borderLeft: '4px solid var(--color-gold)', ...MUTED_TEXT }}
        >
          <span aria-hidden className="relative flex h-2.5 w-2.5">
            <span className="absolute inset-0 animate-ping rounded-full opacity-75 motion-reduce:hidden" style={{ background: 'var(--color-gold)' }} />
            <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: 'var(--color-gold)' }} />
          </span>
          Esperando a que todos los viajeros aborden…
        </p>

        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          {/* Pasajeros */}
          <section aria-labelledby={`${ids}-pasajeros`} className={`${PANEL_CLASS} flex flex-col gap-6`} style={PANEL_STYLE}>
            <div className="flex items-center justify-between gap-4">
              <h2 id={`${ids}-pasajeros`} className="font-display text-xl uppercase tracking-wide" style={HEADING_STYLE}>
                Pasajeros
                <span className="ml-2 text-sm font-bold normal-case tracking-normal" style={MUTED_TEXT}>
                  ({currentRoom.players.length}/10)
                </span>
              </h2>
              {canAddBot && (
                <button
                  type="button"
                  onClick={onAddBot}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors ${FOCUS_RING}`}
                  style={GHOST_STYLE}
                >
                  <span aria-hidden>🤖</span> Agregar bot
                </button>
              )}
            </div>

            <ul className="flex flex-col gap-2" aria-label="Lista de pasajeros">
              {currentRoom.players.map(p => (
                <li
                  key={p.id}
                  className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                >
                  <Avatar avatarUrl={p.avatarUrl} name={p.name} sizeClassName="w-10 h-10" />
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className="truncate font-semibold" style={{ color: 'var(--color-cream)' }}>{p.name}</span>
                    {p.id === userId && (
                      <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: 'var(--color-gold)', color: '#0b0614' }}>
                        Tú
                      </span>
                    )}
                    {p.isHost && <span role="img" aria-label="Anfitrión" title="Anfitrión">👑</span>}
                    {p.isBot && <span className="text-xs font-bold" style={MUTED_TEXT}>Bot</span>}
                    {!p.connected && !p.isBot && (
                      <span className="text-xs font-bold" style={{ color: '#fca5a5' }}>● Desconectado</span>
                    )}
                  </div>

                  {isTableHost && p.id !== userId && (
                    <button
                      type="button"
                      onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                      className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-base transition-colors ${FOCUS_RING}`}
                      style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.4)' }}
                      title={p.isBot ? 'Eliminar bot' : 'Expulsar jugador'}
                      aria-label={`${p.isBot ? 'Eliminar bot' : 'Expulsar jugador'} ${p.name}`}
                    >
                      <span aria-hidden>{p.isBot ? '❌' : '👢'}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <button
              type="button"
              ref={boardButtonRef}
              onClick={() => setShowBoardPicker(true)}
              className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${FOCUS_RING}`}
              style={GHOST_STYLE}
            >
              <span aria-hidden>🏠</span> Elegir tablero
            </button>

            {isTableHost ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  ref={modeButtonRef}
                  onClick={() => setShowModePicker(true)}
                  className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${FOCUS_RING}`}
                  style={GHOST_STYLE}
                >
                  <span aria-hidden>{mode === 'tablero' ? '🏠' : '🃏'}</span> Modo: {mode === 'tablero' ? 'Tablero' : 'Cartas'}
                </button>
                <button
                  type="button"
                  ref={deckButtonRef}
                  onClick={() => setShowDeckPicker(true)}
                  disabled={mode === 'tablero'}
                  className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 ${FOCUS_RING}`}
                  style={GHOST_STYLE}
                >
                  <span aria-hidden>🃏</span> {mode === 'tablero' ? 'Mazo Cluedo (fijo)' : 'Elegir mazo'}
                </button>
                <button
                  type="button"
                  onClick={onStartGame}
                  className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl font-display text-base uppercase tracking-[0.12em] transition-[box-shadow,filter] duration-200 motion-reduce:transition-none hover:brightness-110 hover:shadow-[0_0_28px_rgba(255,214,10,0.55)] ${FOCUS_RING}`}
                  style={PRIMARY_STYLE}
                >
                  <span aria-hidden>▶️</span> Iniciar partida
                </button>
              </div>
            ) : (
              <p className="text-sm" style={MUTED_TEXT}>Solo el anfitrión puede iniciar la partida.</p>
            )}
          </section>

          {/* Chat */}
          <section aria-labelledby={`${ids}-chat`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl" style={PANEL_STYLE}>
            <h2
              id={`${ids}-chat`}
              className="px-6 py-4 font-display text-lg uppercase tracking-wide"
              style={{ ...HEADING_STYLE, background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid rgba(255,214,10,0.2)' }}
            >
              <span aria-hidden className="mr-2">💬</span>Chat de la mesa
            </h2>

            <div role="log" aria-live="polite" aria-relevant="additions" className="flex h-72 flex-col gap-2 overflow-y-auto p-6">
              {chatMessages.length === 0 ? (
                <p className="m-auto text-center text-sm" style={MUTED_TEXT}>
                  Aún no hay mensajes. ¡Saludá a tu equipo!
                </p>
              ) : (
                chatMessages.map((m, i) => {
                  const isMe = m.senderId === userId;
                  return (
                    <div
                      key={`${m.ts}-${i}`}
                      className="max-w-[85%] rounded-2xl px-4 py-2 text-[15px]"
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        background: isMe ? 'rgba(255,214,10,0.2)' : 'rgba(255,255,255,0.07)',
                        color: 'var(--color-cream)'
                      }}
                    >
                      <div className="mb-1 text-xs font-bold" style={HEADING_STYLE}>
                        {m.senderName}{isMe && ' (Tú)'}
                      </div>
                      <div className="whitespace-pre-wrap break-words">{m.text}</div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              className="flex gap-2 p-4"
              style={{ borderTop: '1px solid rgba(255,214,10,0.2)' }}
              onSubmit={e => {
                e.preventDefault();
                sendChatMessage();
              }}
            >
              <input
                type="text"
                value={chatDraft}
                onChange={e => setChatDraft(e.target.value)}
                placeholder="Escribí un mensaje…"
                aria-label="Mensaje del chat"
                maxLength={500}
                className={`${INPUT_CLASS} flex-1`}
                style={INPUT_STYLE}
              />
              <button
                type="submit"
                className={`inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-bold transition-[filter] hover:brightness-110 ${FOCUS_RING}`}
                style={{ background: 'var(--color-gold)', color: '#0b0614' }}
              >
                Enviar
              </button>
            </form>
          </section>
        </div>
      </div>

      {showBoardPicker && <BoardPicker onClose={closeBoardPicker} />}

      {showModePicker && <ModePicker current={mode} onChoose={onUpdateMode} onClose={closeModePicker} />}

      {showDeckPicker && (
        <DeckPicker
          initialDeck={currentRoom.deck?.length ? currentRoom.deck : createDefaultDeck()}
          onSave={saveDeck}
          onClose={closeDeckPicker}
        />
      )}
    </div>
  );
};
