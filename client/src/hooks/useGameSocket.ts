import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { Room, LobbyChatMessage, Card } from '../../../shared/types';

const socketUrl = import.meta.env.VITE_SOCKET_URL;
const socket = socketUrl
  ? io(socketUrl)
  : import.meta.env.DEV
    ? io('http://localhost:3002')
    : io();

export interface ActionLog {
  id: number;
  text: string;
  type: string;
}

export function useGameSocket() {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [playerName, setPlayerName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [error, setError] = useState('');
  const [myCards, setMyCards] = useState<Card[]>([]);
  
  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [selection, setSelection] = useState({ suspect: '', weapon: '', place: '' });
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  
  const [accusationFeedback, setAccusationFeedback] = useState<{ message: string; victorious: boolean } | null>(null);
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([]);
  
  const [lobbyChatMessages, setLobbyChatMessages] = useState<LobbyChatMessage[]>([]);
  const [lobbyChatDraft, setLobbyChatDraft] = useState('');
  const lobbyChatEndRef = useRef<HTMLDivElement>(null);
  
  const [userId, setUserId] = useState(() => localStorage.getItem('whoIsTheKillerUserId') || '');

  const isMyTurn = currentRoom?.players[currentRoom.turnIndex]?.id === userId;
  const currentPlayerName = currentRoom?.players[currentRoom.turnIndex]?.name || '';
  const isTableHost = Boolean(currentRoom?.players.find(p => p.id === userId && p.isHost));

  useEffect(() => {
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    
    socket.on('roomUpdated', (updatedRoom: Room) => {
      setCurrentRoom(updatedRoom);
      if (updatedRoom.status === 'waiting') {
        setShowWinnerModal(false);
        setWinnerName(null);
        setMyCards([]);
        setAccusationFeedback(null);
        setActionLogs([]); 
      }
    });

    socket.on('gameStarted', (data: { room: Room; myCards: Card[] }) => {
      setCurrentRoom({ ...data.room, turnIndex: data.room.turnIndex ?? 0 });
      setMyCards(data.myCards);
      setShowWinnerModal(false);
      setWinnerName(null);
      setLobbyChatMessages([]);
      setAccusationFeedback(null);
      setActionLogs([]); 
    });

    socket.on('lobbyChatMessage', (msg: LobbyChatMessage) => {
      setLobbyChatMessages(prev => {
        const next = [...prev, msg];
        return next.length > 200 ? next.slice(-200) : next;
      });
    });

    socket.on('accusationResult', (result: { message: string; victorious: boolean }) => {
      setAccusationFeedback(result);
      setShowAccuseModal(false);
      setActionLogs(prev => [...prev, {
        id: Date.now(),
        text: result.message,
        type: result.victorious ? 'success' : 'info'
      }]);
    });

    socket.on('gameOver', (data: { winner: string }) => {
      setWinnerName(data.winner);
      setShowWinnerModal(true);
      setShowAccuseModal(false);
    });

    // NUEVO EVENTO: Si el servidor te expulsa
    socket.on('kicked', (data: { message: string }) => {
      setCurrentRoom(null); // Destruimos la mesa actual para volver al menú
      setMyCards([]);
      setWinnerName(null);
      setShowWinnerModal(false);
      setAccusationFeedback(null);
      setActionLogs([]);
      setLobbyChatMessages([]);
      setError(data.message); // Mostramos el mensaje de error en el MainMenu
    });

    socket.on('kicked', (data: { message: string }) => {
      setCurrentRoom(null); // Destruye la mesa, lo que te devuelve al menú automáticamente
      setError(data.message); // Guarda el mensaje: "Has sido expulsado..."
      // ...
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('roomUpdated');
      socket.off('gameStarted');
      socket.off('accusationResult');
      socket.off('gameOver');
      socket.off('lobbyChatMessage');
      socket.off('kicked'); // Limpieza del nuevo evento
    };
  }, []);

  const handleCreateRoom = () => {
    if (!playerName) return setError("Ingresa tu nombre primero");
    setError('');
    socket.emit("createRoom", { playerName, userId }, (response: { room: Room, userId: string }) => {
      localStorage.setItem('whoIsTheKillerUserId', response.userId);
      setUserId(response.userId);
      setLobbyChatMessages([]);
      setCurrentRoom(response.room);
    });
  };

  const handleJoinRoom = () => {
    if (!playerName || !roomInput) return setError("Ingresa tu nombre y el código");
    setError('');
    socket.emit("joinRoom", { playerName, roomId: roomInput.toUpperCase(), userId }, (response: { error?: string; room: Room; userId: string }) => {
      if (response.error) {
        setError(response.error);
      } else {
        localStorage.setItem('whoIsTheKillerUserId', response.userId);
        setUserId(response.userId);
        setLobbyChatMessages([]);
        setCurrentRoom(response.room);
      }
    });
  };

  const handleStartGame = () => currentRoom && socket.emit("startGame", currentRoom.id);
  const handleNextTurn = () => currentRoom && socket.emit("nextTurn", currentRoom.id);
  const handleRestartGame = () => currentRoom && socket.emit("restartGame", currentRoom.id);
  const handleReturnToLobby = () => currentRoom && socket.emit("returnToLobby", currentRoom.id);

  const sendAccusation = () => {
    if (!currentRoom) return;
    if (!selection.suspect || !selection.weapon || !selection.place) {
      return setError("Debes elegir sospechoso, arma y lugar");
    }
    socket.emit("makeAccusation", {
      roomId: currentRoom.id,
      suspect: selection.suspect,
      weapon: selection.weapon,
      place: selection.place
    });
    setShowAccuseModal(false);
    setSelection({ suspect: '', weapon: '', place: '' });
  };

  const sendLobbyChat = () => {
    if (!currentRoom) return;
    const text = lobbyChatDraft.trim();
    if (!text) return;
    socket.emit("lobbyChat", { roomId: currentRoom.id, text });
    setLobbyChatDraft('');
  };

  const handleUpdateDeck = (newDeck: Card[]) => {
    if (currentRoom) {
      socket.emit("updateDeck", { roomId: currentRoom.id, newDeck });
    }
  };

  const handleAddBot = () => {
    if (currentRoom) socket.emit("addBot", currentRoom.id);
  };

  const handleRemoveBot = (botId: string) => {
    if (currentRoom) socket.emit("removeBot", { roomId: currentRoom.id, botId });
  };

  // NUEVA FUNCIÓN: Para expulsar a un jugador humano
  const handleKickPlayer = (playerId: string) => {
    if (currentRoom) socket.emit("kickPlayer", { roomId: currentRoom.id, playerId });
  };

  return {
    isConnected, error, playerName, setPlayerName, roomInput, setRoomInput,
    currentRoom, myCards, isMyTurn, currentPlayerName, isTableHost, userId,
    showAccuseModal, setShowAccuseModal, selection, setSelection,
    winnerName, showWinnerModal, accusationFeedback, setAccusationFeedback, actionLogs,
    lobbyChatMessages, lobbyChatDraft, setLobbyChatDraft, lobbyChatEndRef,
    handleCreateRoom, handleJoinRoom, handleStartGame, handleNextTurn,
    handleRestartGame, handleReturnToLobby, sendAccusation, sendLobbyChat, handleUpdateDeck,
    handleAddBot, handleRemoveBot, handleKickPlayer // <-- La sumamos a la exportación
  };
}