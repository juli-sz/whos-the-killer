import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { AccusationResult, AccusationStarted, AuthUser, Card, CardChoicePrompt, LobbyChatMessage, Room } from '../../../shared/types';
import { playSound } from '../utils/sounds';

const socketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;
const resolvedSocketUrl = socketUrl || (import.meta.env.DEV ? 'http://localhost:3002' : undefined);
const socket = resolvedSocketUrl ? io(resolvedSocketUrl, { autoConnect: false }) : io({ autoConnect: false });

export interface ActionLog {
  id: number;
  text: string;
  type: string;
}

const ROOM_STORAGE_KEY = 'whoIsTheKillerRoomId';
const NAME_STORAGE_KEY = 'whoIsTheKillerPlayerName';

export function useGameSocket(token: string, account: AuthUser, onAuthInvalid: () => void) {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [playerName, setPlayerName] = useState(account.displayName);
  const [roomInput, setRoomInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [error, setError] = useState('');
  const [myCards, setMyCards] = useState<Card[]>([]);

  const [selection, setSelection] = useState({ suspect: '', weapon: '', place: '' });
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  const [accusationFeedback, setAccusationFeedback] = useState<AccusationResult | null>(null);
  const [activeAccusation, setActiveAccusation] = useState<AccusationStarted | null>(null);
  const [cardChoicePrompt, setCardChoicePrompt] = useState<CardChoicePrompt | null>(null);
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([]);

  const [lobbyChatMessages, setLobbyChatMessages] = useState<LobbyChatMessage[]>([]);
  const [lobbyChatDraft, setLobbyChatDraft] = useState('');
  const lobbyChatEndRef = useRef<HTMLDivElement>(null);

  const [turnRemainingMs, setTurnRemainingMs] = useState(0);

  const hasAttemptedRejoin = useRef(false);
  const timerWarningPlayedForTurn = useRef<string | null>(null);
  const previousTurnPlayerId = useRef<string | null>(null);

  const userId = account.id;
  const isMyTurn = currentRoom?.players[currentRoom.turnIndex]?.id === userId;
  const currentPlayerName = currentRoom?.players[currentRoom.turnIndex]?.name || '';
  const isTableHost = Boolean(currentRoom?.players.find(p => p.id === userId && p.isHost));

  // --- Conexión autenticada con JWT -----------------------------------------
  useEffect(() => {
    socket.auth = { token };
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [token]);

  // --- Reconexión a la mesa guardada (localStorage) tras un refresh --------
  const attemptRejoin = useCallback(() => {
    if (hasAttemptedRejoin.current) return;
    const savedRoomId = localStorage.getItem(ROOM_STORAGE_KEY);
    if (!savedRoomId) return;
    hasAttemptedRejoin.current = true;
    const savedName = localStorage.getItem(NAME_STORAGE_KEY) || account.displayName;
    socket.emit('joinRoom', { playerName: savedName, roomId: savedRoomId }, (response: { error?: string; room: Room }) => {
      if (response.error) {
        localStorage.removeItem(ROOM_STORAGE_KEY);
        return;
      }
      setCurrentRoom(response.room);
    });
  }, [account.displayName]);

  useEffect(() => {
    function handleConnect() {
      setIsConnected(true);
      attemptRejoin();
    }
    function handleDisconnect() {
      setIsConnected(false);
    }
    function handleConnectError(err: Error) {
      setIsConnected(false);
      if (err.message === 'unauthorized') onAuthInvalid();
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    socket.on('roomUpdated', (updatedRoom: Room) => {
      setCurrentRoom(updatedRoom);
      if (updatedRoom.status === 'waiting') {
        setShowWinnerModal(false);
        setWinnerName(null);
        setMyCards([]);
        setAccusationFeedback(null);
        setActiveAccusation(null);
        setCardChoicePrompt(null);
        setActionLogs([]);
      }
    });

    socket.on('gameStarted', (data: { room: Room; myCards: Card[] }) => {
      setCurrentRoom({ ...data.room, turnIndex: data.room.turnIndex ?? 0 });
      setMyCards(data.myCards);
      setShowWinnerModal(false);
      setWinnerName(null);
      // El chat sigue vivo del lobby a la partida — no se limpia acá.
      setAccusationFeedback(null);
      setActiveAccusation(null);
      setCardChoicePrompt(null);
      setActionLogs([]);
      playSound('cardFlip');
    });

    socket.on('lobbyChatMessage', (msg: LobbyChatMessage) => {
      setLobbyChatMessages(prev => {
        const next = [...prev, msg];
        return next.length > 200 ? next.slice(-200) : next;
      });
    });

    socket.on('accusationStarted', (payload: AccusationStarted) => {
      setActiveAccusation(payload);
      playSound('accusation');
      setTimeout(() => {
        setActiveAccusation(prev => (prev === payload ? null : prev));
      }, 4000);
    });

    socket.on('accusationResult', (result: AccusationResult) => {
      setAccusationFeedback(result);
      setCardChoicePrompt(null);
      setActionLogs(prev => [...prev, {
        id: Date.now(),
        text: result.message,
        type: result.victorious ? 'success' : 'info'
      }]);
    });

    socket.on('chooseCardToShow', (payload: CardChoicePrompt) => {
      setCardChoicePrompt(payload);
    });

    socket.on('gameOver', (data: { winner: string }) => {
      setWinnerName(data.winner);
      setShowWinnerModal(true);
      playSound('roleReveal');
    });

    socket.on('kicked', (data: { message: string }) => {
      localStorage.removeItem(ROOM_STORAGE_KEY);
      setCurrentRoom(null);
      setMyCards([]);
      setWinnerName(null);
      setShowWinnerModal(false);
      setAccusationFeedback(null);
      setActiveAccusation(null);
      setCardChoicePrompt(null);
      setActionLogs([]);
      setLobbyChatMessages([]);
      setError(data.message);
    });

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('roomUpdated');
      socket.off('gameStarted');
      socket.off('accusationStarted');
      socket.off('accusationResult');
      socket.off('chooseCardToShow');
      socket.off('gameOver');
      socket.off('lobbyChatMessage');
      socket.off('kicked');
    };
  }, [attemptRejoin, onAuthInvalid]);

  // --- Persistimos la mesa activa para poder reconectar tras un refresh ----
  useEffect(() => {
    if (currentRoom?.id) {
      localStorage.setItem(ROOM_STORAGE_KEY, currentRoom.id);
      localStorage.setItem(NAME_STORAGE_KEY, playerName || account.displayName);
    }
  }, [currentRoom?.id, playerName, account.displayName]);

  // --- Cronómetro de turno + aviso a los 5s restantes -----------------------
  useEffect(() => {
    if (!currentRoom || currentRoom.status !== 'playing' || !currentRoom.turnStartedAt) {
      setTurnRemainingMs(0);
      return;
    }

    const turnPlayerId = currentRoom.players[currentRoom.turnIndex]?.id ?? null;
    if (turnPlayerId !== previousTurnPlayerId.current) {
      previousTurnPlayerId.current = turnPlayerId;
      timerWarningPlayedForTurn.current = null;
      playSound('turnStart');
    }

    const tick = () => {
      const remaining = Math.max(0, currentRoom.turnStartedAt + currentRoom.turnDurationMs - Date.now());
      setTurnRemainingMs(remaining);
      if (remaining <= 5000 && remaining > 0 && timerWarningPlayedForTurn.current !== turnPlayerId) {
        timerWarningPlayedForTurn.current = turnPlayerId;
        playSound('timerWarning');
      }
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [currentRoom?.turnStartedAt, currentRoom?.turnIndex, currentRoom?.status]);

  const handleCreateRoom = () => {
    setError('');
    socket.emit('createRoom', { playerName: playerName || account.displayName }, (response: { room: Room }) => {
      hasAttemptedRejoin.current = true;
      setLobbyChatMessages([]);
      setCurrentRoom(response.room);
    });
  };

  const handleJoinRoom = () => {
    if (!roomInput) {
      setError('Ingresa el código de la mesa');
      return;
    }
    setError('');
    socket.emit('joinRoom', { playerName: playerName || account.displayName, roomId: roomInput.toUpperCase() }, (response: { error?: string; room: Room }) => {
      if (response.error) {
        setError(response.error);
      } else {
        hasAttemptedRejoin.current = true;
        setLobbyChatMessages([]);
        setCurrentRoom(response.room);
      }
    });
  };

  const handleStartGame = () => currentRoom && socket.emit('startGame', currentRoom.id);
  const handleNextTurn = () => currentRoom && socket.emit('nextTurn', currentRoom.id);
  const handleRestartGame = () => currentRoom && socket.emit('restartGame', currentRoom.id);
  const handleReturnToLobby = () => currentRoom && socket.emit('returnToLobby', currentRoom.id);

  const sendAccusation = () => {
    if (!currentRoom) return;
    if (!selection.suspect || !selection.weapon || !selection.place) {
      setError('Debes elegir sospechoso, arma y lugar');
      return;
    }
    socket.emit('makeAccusation', {
      roomId: currentRoom.id,
      suspect: selection.suspect,
      weapon: selection.weapon,
      place: selection.place
    });
    setSelection({ suspect: '', weapon: '', place: '' });
  };

  const chooseCard = (cardName: string) => {
    if (!currentRoom) return;
    socket.emit('cardChosen', { roomId: currentRoom.id, cardName });
    setCardChoicePrompt(null);
  };

  const sendLobbyChat = () => {
    if (!currentRoom) return;
    const text = lobbyChatDraft.trim();
    if (!text) return;
    socket.emit('lobbyChat', { roomId: currentRoom.id, text });
    setLobbyChatDraft('');
  };

  const handleUpdateDeck = (newDeck: Card[]) => {
    if (currentRoom) socket.emit('updateDeck', { roomId: currentRoom.id, newDeck });
  };

  const handleAddBot = () => {
    if (currentRoom) socket.emit('addBot', currentRoom.id);
  };

  const handleRemoveBot = (botId: string) => {
    if (currentRoom) socket.emit('removeBot', { roomId: currentRoom.id, botId });
  };

  const handleKickPlayer = (playerId: string) => {
    if (currentRoom) socket.emit('kickPlayer', { roomId: currentRoom.id, playerId });
  };

  return {
    isConnected, error, setError, playerName, setPlayerName, roomInput, setRoomInput,
    currentRoom, myCards, isMyTurn, currentPlayerName, isTableHost, userId,
    selection, setSelection,
    winnerName, showWinnerModal, accusationFeedback, setAccusationFeedback, activeAccusation, actionLogs,
    cardChoicePrompt, chooseCard,
    turnRemainingMs,
    lobbyChatMessages, lobbyChatDraft, setLobbyChatDraft, lobbyChatEndRef,
    handleCreateRoom, handleJoinRoom, handleStartGame, handleNextTurn,
    handleRestartGame, handleReturnToLobby, sendAccusation, sendLobbyChat, handleUpdateDeck,
    handleAddBot, handleRemoveBot, handleKickPlayer
  };
}
