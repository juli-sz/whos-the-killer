// ─────────────────────────────────────────────────────────────────────────────
// Hook principal del juego: socket, estado de la mesa, turnos, acusaciones y chat.
// Origen: web/src/hooks/useGameSocket.ts (307 lineas).
//
// Cambios respecto del original (ver MIGRATION-AUDIT.md §4):
//   · `localStorage` (6 usos)      → puerto `KeyValueStorage` inyectado (async)
//   · `import.meta.env` (2 usos)   → `config.baseUrl` inyectada
//   · `useRef<HTMLDivElement>`     → eliminado; el scroll del chat es de cada UI
//                                    (web: scrollIntoView / RN: FlatList.scrollToEnd)
//   · socket singleton de modulo   → una instancia por hook, con cleanup
//
// socket.io-client funciona igual en web y en React Native.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  Accusation,
  AccusationResult,
  AccusationStarted,
  ActionLog,
  AuthUser,
  Card,
  CardChoicePrompt,
  ClientConfig,
  GameMode,
  KeyValueStorage,
  LobbyChatMessage,
  Room,
  SoundPlayer,
  StepDirection
} from '../types';
import {
  ACCUSATION_BUBBLE_MS,
  CHAT_HISTORY_LIMIT,
  STORAGE_KEYS,
  TURN_TICK_MS,
  TURN_WARNING_MS
} from '../utils/constants';
import { createIdGenerator, isHost, isPlayersTurn } from '../utils/helpers';
import { safeSoundPlayer } from '../utils/sounds';
import { isAccusationComplete, normalizeRoomCode, validateChatMessage } from '../utils/validators';
import { turnRemainingMs as computeRemaining } from '../gameEngine/gameRules';

export interface UseGameOptions {
  /** JWT del usuario ya autenticado. */
  token: string;
  account: AuthUser;
  config: ClientConfig;
  storage: KeyValueStorage;
  /** Se llama si el server rechaza el token (hay que volver al login). */
  onAuthInvalid: () => void;
  playSound?: SoundPlayer;
}

const emptySelection: Accusation = { suspect: '', weapon: '', place: '' };

export function useGame({
  token,
  account,
  config,
  storage,
  onAuthInvalid,
  playSound
}: UseGameOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [playerName, setPlayerName] = useState(account.displayName);
  const [roomInput, setRoomInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [error, setError] = useState('');
  const [myCards, setMyCards] = useState<Card[]>([]);

  const [selection, setSelection] = useState<Accusation>(emptySelection);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  const [accusationFeedback, setAccusationFeedback] = useState<AccusationResult | null>(null);
  const [activeAccusation, setActiveAccusation] = useState<AccusationStarted | null>(null);
  const [cardChoicePrompt, setCardChoicePrompt] = useState<CardChoicePrompt | null>(null);
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([]);

  const [chatMessages, setChatMessages] = useState<LobbyChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');

  const [turnRemainingMs, setTurnRemainingMs] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const hasAttemptedRejoin = useRef(false);
  const timerWarningPlayedForTurn = useRef<string | null>(null);
  const previousTurnPlayerId = useRef<string | null>(null);
  const nextLogId = useRef(createIdGenerator());

  // Valores que cambian entre renders pero no deben re-suscribir los listeners.
  const latest = useRef({ account, storage, onAuthInvalid, playSound, playerName });
  latest.current = { account, storage, onAuthInvalid, playSound, playerName };

  const userId = account.id;
  const players = currentRoom?.players ?? [];
  const isMyTurn = currentRoom ? isPlayersTurn(players, currentRoom.turnIndex, userId) : false;
  const currentPlayerName = currentRoom ? (players[currentRoom.turnIndex]?.name ?? '') : '';
  const isTableHost = isHost(players, userId);

  const resetRoundState = useCallback(() => {
    setAccusationFeedback(null);
    setActiveAccusation(null);
    setCardChoicePrompt(null);
    setActionLogs([]);
  }, []);

  // ── Ciclo de vida del socket + listeners ──────────────────────────────────
  // Todo en un solo efecto para que no haya carrera entre crear el socket y
  // suscribir los handlers.
  useEffect(() => {
    const socket = io(config.baseUrl, { autoConnect: false, auth: { token } });
    socketRef.current = socket;

    /** Reconecta a la mesa guardada tras un refresh / reapertura de la app. */
    const attemptRejoin = async () => {
      if (hasAttemptedRejoin.current) return;
      const savedRoomId = await latest.current.storage.getItem(STORAGE_KEYS.roomId);
      if (!savedRoomId) return;
      hasAttemptedRejoin.current = true;
      const savedName =
        (await latest.current.storage.getItem(STORAGE_KEYS.playerName)) ??
        latest.current.account.displayName;

      socket.emit(
        'joinRoom',
        { playerName: savedName, roomId: savedRoomId },
        (response: { error?: string; room: Room }) => {
          if (response.error) {
            void latest.current.storage.removeItem(STORAGE_KEYS.roomId);
            return;
          }
          setCurrentRoom(response.room);
        }
      );
    };

    const handleConnect = () => {
      setIsConnected(true);
      void attemptRejoin();
    };
    const handleDisconnect = () => setIsConnected(false);
    const handleConnectError = (err: Error) => {
      setIsConnected(false);
      if (err.message === 'unauthorized') latest.current.onAuthInvalid();
    };

    const handleRoomUpdated = (updatedRoom: Room) => {
      setCurrentRoom(updatedRoom);
      if (updatedRoom.status === 'waiting') {
        setShowWinnerModal(false);
        setWinnerName(null);
        setMyCards([]);
        resetRoundState();
      }
    };

    const handleGameStarted = (data: { room: Room; myCards: Card[] }) => {
      setCurrentRoom({ ...data.room, turnIndex: data.room.turnIndex ?? 0 });
      setMyCards(data.myCards);
      setShowWinnerModal(false);
      setWinnerName(null);
      // El chat sobrevive del lobby a la partida: no se limpia aca.
      resetRoundState();
      safeSoundPlayer(latest.current.playSound)('cardFlip');
    };

    const handleChatMessage = (msg: LobbyChatMessage) => {
      setChatMessages(prev => {
        const next = [...prev, msg];
        return next.length > CHAT_HISTORY_LIMIT ? next.slice(-CHAT_HISTORY_LIMIT) : next;
      });
    };

    const handleAccusationStarted = (payload: AccusationStarted) => {
      setActiveAccusation(payload);
      safeSoundPlayer(latest.current.playSound)('accusation');
      setTimeout(() => {
        setActiveAccusation(prev => (prev === payload ? null : prev));
      }, ACCUSATION_BUBBLE_MS);
    };

    const handleAccusationResult = (result: AccusationResult) => {
      setAccusationFeedback(result);
      setCardChoicePrompt(null);
      setActionLogs(prev => [
        ...prev,
        {
          id: nextLogId.current(),
          text: result.message,
          type: result.victorious ? 'success' : 'info'
        }
      ]);
    };

    const handleChooseCardToShow = (payload: CardChoicePrompt) => {
      setCardChoicePrompt(payload);
    };

    const handleGameOver = (data: { winner: string }) => {
      setWinnerName(data.winner);
      setShowWinnerModal(true);
      safeSoundPlayer(latest.current.playSound)('roleReveal');
    };

    const handleKicked = (data: { message: string }) => {
      void latest.current.storage.removeItem(STORAGE_KEYS.roomId);
      setCurrentRoom(null);
      setMyCards([]);
      setWinnerName(null);
      setShowWinnerModal(false);
      setChatMessages([]);
      resetRoundState();
      setError(data.message);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('roomUpdated', handleRoomUpdated);
    socket.on('gameStarted', handleGameStarted);
    socket.on('lobbyChatMessage', handleChatMessage);
    socket.on('accusationStarted', handleAccusationStarted);
    socket.on('accusationResult', handleAccusationResult);
    socket.on('chooseCardToShow', handleChooseCardToShow);
    socket.on('gameOver', handleGameOver);
    socket.on('kicked', handleKicked);

    socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('roomUpdated', handleRoomUpdated);
      socket.off('gameStarted', handleGameStarted);
      socket.off('lobbyChatMessage', handleChatMessage);
      socket.off('accusationStarted', handleAccusationStarted);
      socket.off('accusationResult', handleAccusationResult);
      socket.off('chooseCardToShow', handleChooseCardToShow);
      socket.off('gameOver', handleGameOver);
      socket.off('kicked', handleKicked);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, config.baseUrl, resetRoundState]);

  // ── Persistimos la mesa activa para poder reconectar ──────────────────────
  useEffect(() => {
    if (!currentRoom?.id) return;
    void storage.setItem(STORAGE_KEYS.roomId, currentRoom.id);
    void storage.setItem(STORAGE_KEYS.playerName, playerName || account.displayName);
  }, [currentRoom?.id, playerName, account.displayName, storage]);

  // ── Cronometro de turno + aviso a los 5s ──────────────────────────────────
  useEffect(() => {
    if (!currentRoom || currentRoom.status !== 'playing' || !currentRoom.turnStartedAt) {
      setTurnRemainingMs(0);
      return;
    }

    const turnPlayerId = currentRoom.players[currentRoom.turnIndex]?.id ?? null;
    if (turnPlayerId !== previousTurnPlayerId.current) {
      previousTurnPlayerId.current = turnPlayerId;
      timerWarningPlayedForTurn.current = null;
      safeSoundPlayer(latest.current.playSound)('turnStart');
    }

    const startedAt = currentRoom.turnStartedAt;
    const duration = currentRoom.turnDurationMs;

    const tick = () => {
      const remaining = computeRemaining(startedAt, duration, Date.now());
      setTurnRemainingMs(remaining);
      if (
        remaining <= TURN_WARNING_MS &&
        remaining > 0 &&
        timerWarningPlayedForTurn.current !== turnPlayerId
      ) {
        timerWarningPlayedForTurn.current = turnPlayerId;
        safeSoundPlayer(latest.current.playSound)('timerWarning');
      }
    };

    tick();
    const interval = setInterval(tick, TURN_TICK_MS);
    return () => clearInterval(interval);
  }, [
    currentRoom?.turnStartedAt,
    currentRoom?.turnIndex,
    currentRoom?.status,
    currentRoom?.turnDurationMs,
    currentRoom
  ]);

  // ── Acciones ──────────────────────────────────────────────────────────────

  const handleCreateRoom = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    setError('');
    socket.emit(
      'createRoom',
      { playerName: playerName || account.displayName },
      (response: { room: Room }) => {
        hasAttemptedRejoin.current = true;
        setChatMessages([]);
        setCurrentRoom(response.room);
      }
    );
  }, [playerName, account.displayName]);

  const handleJoinRoom = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const roomId = normalizeRoomCode(roomInput);
    if (!roomId) {
      setError('Ingresa el codigo de la mesa');
      return;
    }
    setError('');
    socket.emit(
      'joinRoom',
      { playerName: playerName || account.displayName, roomId },
      (response: { error?: string; room: Room }) => {
        if (response.error) {
          setError(response.error);
          return;
        }
        hasAttemptedRejoin.current = true;
        setChatMessages([]);
        setCurrentRoom(response.room);
      }
    );
  }, [roomInput, playerName, account.displayName]);

  /** Emite un evento simple que solo necesita el id de la mesa. */
  const emitRoomEvent = useCallback(
    (event: string) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit(event, currentRoom.id);
    },
    [currentRoom]
  );

  const handleStartGame = useCallback(() => emitRoomEvent('startGame'), [emitRoomEvent]);
  const handleNextTurn = useCallback(() => emitRoomEvent('nextTurn'), [emitRoomEvent]);
  const handleRestartGame = useCallback(() => emitRoomEvent('restartGame'), [emitRoomEvent]);
  const handleReturnToLobby = useCallback(() => emitRoomEvent('returnToLobby'), [emitRoomEvent]);

  const sendAccusation = useCallback(() => {
    const socket = socketRef.current;
    if (!socket || !currentRoom) return;
    if (!isAccusationComplete(selection)) {
      setError('Debes elegir sospechoso, arma y lugar');
      return;
    }
    socket.emit('makeAccusation', { roomId: currentRoom.id, ...selection });
    setSelection(emptySelection);
  }, [currentRoom, selection]);

  const chooseCard = useCallback(
    (cardName: string) => {
      const socket = socketRef.current;
      if (!socket || !currentRoom) return;
      socket.emit('cardChosen', { roomId: currentRoom.id, cardName });
      setCardChoicePrompt(null);
    },
    [currentRoom]
  );

  const sendChatMessage = useCallback(() => {
    const socket = socketRef.current;
    if (!socket || !currentRoom) return;
    if (!validateChatMessage(chatDraft).valid) return;
    socket.emit('lobbyChat', { roomId: currentRoom.id, text: chatDraft.trim() });
    setChatDraft('');
  }, [currentRoom, chatDraft]);

  const handleUpdateDeck = useCallback(
    (newDeck: Card[]) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('updateDeck', { roomId: currentRoom.id, newDeck });
    },
    [currentRoom]
  );

  // ── Movimiento en el tablero ──────────────────────────────────────────────
  const handleRollDice = useCallback(() => emitRoomEvent('rollDice'), [emitRoomEvent]);

  /** Solo el anfitrión, en el lobby: cambia entre modo cartas y modo tablero. */
  const handleUpdateMode = useCallback(
    (mode: GameMode) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('updateMode', { roomId: currentRoom.id, mode });
    },
    [currentRoom]
  );
  const handleUsePassage = useCallback(() => emitRoomEvent('usePassage'), [emitRoomEvent]);

  const handleMovePawn = useCallback(
    (target: string) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('movePawn', { roomId: currentRoom.id, target });
    },
    [currentRoom]
  );

  /** Avanza una casilla con el teclado; el servidor decide si el paso es válido. */
  const handleStepPawn = useCallback(
    (dir: StepDirection) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('stepPawn', { roomId: currentRoom.id, dir });
    },
    [currentRoom]
  );

  const handleAddBot = useCallback(() => emitRoomEvent('addBot'), [emitRoomEvent]);

  const handleRemoveBot = useCallback(
    (botId: string) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('removeBot', { roomId: currentRoom.id, botId });
    },
    [currentRoom]
  );

  const handleKickPlayer = useCallback(
    (playerId: string) => {
      const socket = socketRef.current;
      if (socket && currentRoom) socket.emit('kickPlayer', { roomId: currentRoom.id, playerId });
    },
    [currentRoom]
  );

  return {
    // conexion
    isConnected,
    error,
    setError,
    // identidad / mesa
    userId,
    playerName,
    setPlayerName,
    roomInput,
    setRoomInput,
    currentRoom,
    myCards,
    isMyTurn,
    currentPlayerName,
    isTableHost,
    // acusaciones
    selection,
    setSelection,
    sendAccusation,
    accusationFeedback,
    setAccusationFeedback,
    activeAccusation,
    cardChoicePrompt,
    chooseCard,
    actionLogs,
    // fin de partida
    winnerName,
    showWinnerModal,
    // turnos
    turnRemainingMs,
    // chat (el ref de scroll lo maneja cada plataforma)
    chatMessages,
    chatDraft,
    setChatDraft,
    sendChatMessage,
    // acciones de mesa
    handleCreateRoom,
    handleJoinRoom,
    handleStartGame,
    handleNextTurn,
    handleRestartGame,
    handleReturnToLobby,
    handleUpdateDeck,
    handleRollDice,
    handleUpdateMode,
    handleMovePawn,
    handleStepPawn,
    handleUsePassage,
    handleAddBot,
    handleRemoveBot,
    handleKickPlayer
  };
}

export type UseGameReturn = ReturnType<typeof useGame>;
