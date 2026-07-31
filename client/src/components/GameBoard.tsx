import React, { useState, useEffect, useCallback } from 'react';
import type { AccusationResult, AccusationStarted, CardChoicePrompt, Room } from '../../../shared/types';
import { DetectiveNotebook, type Mark } from './DetectiveNotebook';
import { OvalTable } from './board/OvalTable';
import { GameCard } from './board/GameCard';
import { SelectionSlots } from './board/SelectionSlots';
import { Drawer } from './board/Drawer';
import { ChatDrawer } from './board/ChatDrawer';
import { HistoryDrawer } from './board/HistoryDrawer';
import type { ActionLog } from '../hooks/useGameSocket';
import type { LobbyChatMessage } from '../../../shared/types';

interface GameBoardProps {
  currentRoom: Room;
  userId: string;
  playerName: string;
  isMyTurn: boolean;
  currentPlayerName: string;
  isTableHost: boolean;
  myCards: { name: string; type: string }[];
  selection: { suspect: string; weapon: string; place: string };
  setSelection: React.Dispatch<React.SetStateAction<{ suspect: string; weapon: string; place: string; }>>;
  onSendAccusation: () => void;
  onNextTurn: () => void;
  showWinnerModal: boolean;
  winnerName: string | null;
  onRestartGame: () => void;
  onReturnToLobby: () => void;
  accusationFeedback: AccusationResult | null;
  setAccusationFeedback: (feedback: AccusationResult | null) => void;
  activeAccusation: AccusationStarted | null;
  cardChoicePrompt: CardChoicePrompt | null;
  onChooseCard: (cardName: string) => void;
  turnRemainingMs: number;
  actionLogs: ActionLog[];
  lobbyChatMessages: LobbyChatMessage[];
  lobbyChatDraft: string;
  setLobbyChatDraft: (text: string) => void;
  sendLobbyChat: () => void;
  lobbyChatEndRef: React.RefObject<HTMLDivElement | null>;
}

function notebookStorageKey(roomId: string, userId: string) {
  return `whoIsTheKillerNotebook:${roomId}:${userId}`;
}

type PanelName = 'chat' | 'history' | 'notebook' | null;

export const GameBoard: React.FC<GameBoardProps> = ({
  currentRoom,
  userId,
  playerName,
  isMyTurn,
  currentPlayerName,
  isTableHost,
  myCards,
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
  activeAccusation,
  cardChoicePrompt,
  onChooseCard,
  turnRemainingMs,
  actionLogs,
  lobbyChatMessages,
  lobbyChatDraft,
  setLobbyChatDraft,
  sendLobbyChat,
  lobbyChatEndRef
}) => {
  const [openPanel, setOpenPanel] = useState<PanelName>(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [notebookMarks, setNotebookMarksState] = useState<Record<string, Mark>>({});
  const storageKey = notebookStorageKey(currentRoom.id, userId);

  // Persiste cada cambio de inmediato (en vez de un efecto separado) para no
  // pisar los datos recién cargados con un valor todavía no actualizado.
  const setNotebookMarks = useCallback((update: React.SetStateAction<Record<string, Mark>>) => {
    setNotebookMarksState(prev => {
      const next = typeof update === 'function' ? (update as (p: Record<string, Mark>) => Record<string, Mark>)(prev) : update;
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }, [storageKey]);

  // Carga las notas guardadas de esta mesa (permite reconectar sin perder la libreta)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setNotebookMarksState(saved ? JSON.parse(saved) : {});
    } catch {
      setNotebookMarksState({});
    }
  }, [storageKey]);

  // Auto-tacha la carta que te mostraron al desmentir tu acusación
  useEffect(() => {
    const revealed = accusationFeedback?.revealedCard;
    if (!revealed) return;
    setNotebookMarks(prev => (prev[revealed] === 'cross' ? prev : { ...prev, [revealed]: 'cross' }));
  }, [accusationFeedback, setNotebookMarks]);

  const togglePanel = (panel: Exclude<PanelName, null>) => setOpenPanel(prev => (prev === panel ? null : panel));

  return (
    <div className="table-screen felt-page-bg">
      <div className="max-w-6xl mx-auto p-6">
        {/* ── Toolbar (z-50: por encima del fondo oscuro de los drawers) ── */}
        <div className="relative z-50 flex flex-wrap justify-between items-center gap-3 mb-6">
          <h1 className="font-display text-2xl font-black tracking-tight m-0" style={{ color: 'var(--color-gold-light)' }}>
            🕵️ Who's the Killer?
          </h1>
          <div className="flex flex-wrap gap-2">
            <ToolbarButton icon="📓" label="Libreta" active={openPanel === 'notebook'} onClick={() => togglePanel('notebook')} />
            <ToolbarButton icon="📜" label="Historial" active={openPanel === 'history'} onClick={() => togglePanel('history')} />
            <ToolbarButton icon="💬" label="Chat" active={openPanel === 'chat'} onClick={() => togglePanel('chat')} />
            {isTableHost && (
              <>
                <ToolbarButton icon="🚪" label="Lobby" onClick={() => setShowLeaveConfirm(true)} />
                <ToolbarButton icon="🔄" label="Reiniciar" onClick={onRestartGame} />
              </>
            )}
          </div>
        </div>

        {/* ── Mesa ovalada ── */}
        <div
          className="rounded-3xl p-6 mb-6 shadow-xl"
          style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(201,168,76,0.2)' }}
        >
          <OvalTable
            players={currentRoom.players}
            turnIndex={currentRoom.turnIndex}
            myId={userId}
            activeAccusation={activeAccusation}
            turnRemainingMs={turnRemainingMs}
            turnDurationMs={currentRoom.turnDurationMs}
            currentPlayerName={currentPlayerName}
          />
        </div>

        {isMyTurn && (
          <div
            className="p-4 mb-6 rounded-2xl text-center animate-card-deal font-display uppercase tracking-widest"
            style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid var(--color-gold)', color: 'var(--color-gold-light)' }}
          >
            🕵️ ¡Tu turno, Detective {playerName}!
          </div>
        )}

        {/* ── Zona inferior: Mi Mano | Slots de selección | Acciones ── */}
        <div
          className="rounded-3xl p-6 flex flex-col md:flex-row gap-6 items-stretch"
          style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(201,168,76,0.2)' }}
        >
          {/* Bottom-left: Mi Mano */}
          <div className="flex flex-col gap-3 shrink-0">
            <span className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--color-gold-light)' }}>
              Mi Mano
            </span>
            <div className="flex gap-2 flex-wrap max-w-xs">
              {myCards.map((card, i) => (
                <GameCard key={card.name} card={{ name: card.name, type: card.type as 'suspect' | 'weapon' | 'place' }} size="md" style={{ animationDelay: `${i * 60}ms` }} className="animate-deal-card" />
              ))}
            </div>
          </div>

          {/* Right of hand: slots de selección para la pregunta/acusación */}
          <SelectionSlots
            deck={currentRoom.deck}
            myCards={myCards}
            notebookMarks={notebookMarks}
            selection={selection}
            setSelection={setSelection}
            onConfirm={onSendAccusation}
            isMyTurn={isMyTurn}
          />

          {/* Pasar turno */}
          {isMyTurn && (
            <div className="flex items-end">
              <button
                onClick={onNextTurn}
                className="px-6 py-3 rounded-xl font-display text-xs font-bold uppercase tracking-widest transition-all"
                style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.4)', color: 'var(--color-gold-light)' }}
              >
                Pasar Turno
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Drawers (slide-over) ── */}
      <Drawer open={openPanel === 'notebook'} onClose={() => setOpenPanel(null)} title="Libreta de Pistas" icon="📓">
        <div className="p-4">
          <DetectiveNotebook myCards={myCards} marks={notebookMarks} setMarks={setNotebookMarks} roomDeck={currentRoom.deck} />
        </div>
      </Drawer>

      <HistoryDrawer open={openPanel === 'history'} onClose={() => setOpenPanel(null)} logs={actionLogs} />

      <ChatDrawer
        open={openPanel === 'chat'}
        onClose={() => setOpenPanel(null)}
        messages={lobbyChatMessages}
        draft={lobbyChatDraft}
        setDraft={setLobbyChatDraft}
        onSend={sendLobbyChat}
        endRef={lobbyChatEndRef}
        userId={userId}
      />

      {/* ── Modales ── */}
      {showWinnerModal && winnerName && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div
            className="p-8 rounded-2xl max-w-md w-full text-center shadow-2xl"
            style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
          >
            <h2 className="font-display text-3xl font-bold mb-2" style={{ color: 'var(--color-gold-light)' }}>🏆 ¡Partida terminada!</h2>
            <p className="text-lg my-4" style={{ color: 'var(--color-cream)' }}>
              El ganador es <strong style={{ color: 'var(--color-gold)' }}>{winnerName}</strong>.
            </p>
            {isTableHost ? (
              <div className="flex flex-col gap-3 mt-6">
                <button onClick={onRestartGame} className="p-3 rounded-xl font-bold transition-colors" style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}>
                  Empezar una nueva partida
                </button>
                <button onClick={onReturnToLobby} className="p-3 rounded-xl font-bold transition-colors" style={{ background: 'rgba(201,168,76,0.15)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.35)' }}>
                  Volver al lobby
                </button>
              </div>
            ) : (
              <p className="mt-6 text-sm" style={{ color: 'rgba(245,237,216,0.6)' }}>
                Esperando a que el anfitrión de la mesa elija el siguiente paso…
              </p>
            )}
          </div>
        </div>
      )}

      {accusationFeedback && !showWinnerModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div
            className="p-6 rounded-2xl w-full max-w-md flex flex-col gap-4 shadow-2xl"
            style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
          >
            <h3 className="font-display text-xl font-bold m-0 border-b pb-2 text-center" style={{ color: 'var(--color-gold-light)', borderColor: 'rgba(201,168,76,0.2)' }}>
              Resultado de la Investigación
            </h3>

            <div
              className="whitespace-pre-wrap text-[1.05rem] my-2 p-4 rounded-xl"
              style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--color-cream)' }}
            >
              {accusationFeedback.message}
            </div>

            <button
              onClick={() => setAccusationFeedback(null)}
              className="w-full py-3 rounded-xl font-bold transition-colors mt-2"
              style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {cardChoicePrompt && !showWinnerModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div
            className="p-6 rounded-2xl w-full max-w-md flex flex-col gap-4 shadow-2xl text-center"
            style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
          >
            <h3 className="font-display text-lg font-bold m-0" style={{ color: 'var(--color-gold-light)' }}>
              👁️ Elige qué carta mostrar
            </h3>
            <p className="text-sm" style={{ color: 'rgba(245,237,216,0.75)' }}>
              {cardChoicePrompt.accuserName} preguntó por:
              <br />
              🕵️ {cardChoicePrompt.suspect} | 🔪 {cardChoicePrompt.weapon} | 📍 {cardChoicePrompt.place}
              <br />
              Tenés más de una carta que lo desmiente. Elegí cuál mostrarle.
            </p>
            <div className="flex gap-3 justify-center flex-wrap py-2">
              {cardChoicePrompt.options.map(card => (
                <GameCard key={card.name} card={card} size="md" onClick={() => onChooseCard(card.name)} />
              ))}
            </div>
          </div>
        </div>
      )}

      {showLeaveConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div
            className="p-6 rounded-2xl w-full max-w-sm flex flex-col gap-4 shadow-2xl text-center"
            style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
          >
            <h3 className="font-display text-lg font-bold m-0" style={{ color: 'var(--color-gold-light)' }}>
              ¿Volver al lobby?
            </h3>
            <p className="text-sm" style={{ color: 'rgba(245,237,216,0.75)' }}>
              La partida en curso terminará para todos los jugadores de la mesa.
            </p>
            <div className="flex gap-3 mt-2">
              <button
                onClick={() => setShowLeaveConfirm(false)}
                className="flex-1 py-2.5 rounded-xl font-bold transition-colors"
                style={{ background: 'rgba(201,168,76,0.12)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.3)' }}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setShowLeaveConfirm(false);
                  onReturnToLobby();
                }}
                className="flex-1 py-2.5 rounded-xl font-bold transition-colors"
                style={{ background: 'var(--color-gold)', color: '#1a1a1a' }}
              >
                Sí, volver
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function ToolbarButton({ icon, label, active = false, onClick }: { icon: string; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 rounded-xl font-display text-xs font-bold uppercase tracking-widest transition-colors"
      style={
        active
          ? { background: 'var(--color-gold)', color: '#1a1a1a' }
          : { background: 'rgba(0,0,0,0.3)', color: 'var(--color-gold-light)', border: '1px solid rgba(201,168,76,0.25)' }
      }
    >
      <span>{icon}</span>
      {label}
    </button>
  );
}
