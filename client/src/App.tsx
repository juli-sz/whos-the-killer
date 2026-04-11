import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import type { Room, LobbyChatMessage, Card } from '../../shared/types';

// Importamos nuestros nuevos componentes modulares
import { MainMenu } from './components/MainMenu';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';

const socketUrl = import.meta.env.VITE_SOCKET_URL;
const socket = socketUrl
  ? io(socketUrl)
  : import.meta.env.DEV
    ? io('http://localhost:3002')
    : io();

function App() {
  // 1. ESTADOS DE LA APLICACIÓN
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [playerName, setPlayerName] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [error, setError] = useState('');
  const [myCards, setMyCards] = useState<Card[]>([]);
  
  // Estados para modales y selecciones
  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [selection, setSelection] = useState({ suspect: '', weapon: '', place: '' });
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  
  // Estados para el Chat del Lobby
  const [lobbyChatMessages, setLobbyChatMessages] = useState<LobbyChatMessage[]>([]);
  const [lobbyChatDraft, setLobbyChatDraft] = useState('');
  const lobbyChatEndRef = useRef<HTMLDivElement>(null);
  
  const [userId, setUserId] = useState(() => localStorage.getItem('whoIsTheKillerUserId') || '');

  // 2. VARIABLES DERIVADAS
  const isMyTurn = currentRoom?.players[currentRoom.turnIndex]?.id === userId;
  const currentPlayerName = currentRoom?.players[currentRoom.turnIndex]?.name || '';
  const isTableHost = Boolean(currentRoom?.players.find(p => p.id === userId && p.isHost));

  // 3. EFECTOS DE SOCKET.IO
  useEffect(() => {
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    
    socket.on('roomUpdated', (updatedRoom: Room) => {
      setCurrentRoom(updatedRoom);
      if (updatedRoom.status === 'waiting') {
        setShowWinnerModal(false);
        setWinnerName(null);
        setMyCards([]);
      }
    });

    socket.on('gameStarted', (data: { room: Room; myCards: Card[] }) => {
      setCurrentRoom({ ...data.room, turnIndex: data.room.turnIndex ?? 0 });
      setMyCards(data.myCards);
      setShowWinnerModal(false);
      setWinnerName(null);
      setLobbyChatMessages([]);
    });

    socket.on('lobbyChatMessage', (msg: LobbyChatMessage) => {
      setLobbyChatMessages(prev => {
        const next = [...prev, msg];
        return next.length > 200 ? next.slice(-200) : next;
      });
    });

    socket.on('accusationResult', (result: { message: string; victorious: boolean }) => {
      if (result.victorious) {
        setError('');
      } else {
        setError(result.message);
        alert(result.message);
      }
      setShowAccuseModal(false);
    });

    socket.on('gameOver', (data: { winner: string }) => {
      setWinnerName(data.winner);
      setShowWinnerModal(true);
      setShowAccuseModal(false);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('roomUpdated');
      socket.off('gameStarted');
      socket.off('accusationResult');
      socket.off('gameOver');
      socket.off('lobbyChatMessage');
    };
  }, []);

  useEffect(() => {
    lobbyChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lobbyChatMessages]);

  // 4. FUNCIONES HANDLERS (Emiten eventos al servidor)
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
    
    // Le decimos a TypeScript exactamente qué nos va a devolver el servidor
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

  // 5. RENDERIZADO CONDICIONAL DE VISTAS
  if (currentRoom?.status === 'playing') {
    return (
      <GameBoard 
        currentRoom={currentRoom}
        playerName={playerName}
        isMyTurn={isMyTurn}
        currentPlayerName={currentPlayerName}
        isTableHost={isTableHost}
        myCards={myCards}
        showAccuseModal={showAccuseModal}
        setShowAccuseModal={setShowAccuseModal}
        selection={selection}
        setSelection={setSelection}
        onSendAccusation={sendAccusation}
        onNextTurn={handleNextTurn}
        showWinnerModal={showWinnerModal}
        winnerName={winnerName}
        onRestartGame={handleRestartGame}
        onReturnToLobby={handleReturnToLobby}
      />
    );
  }

  if (currentRoom?.status === 'waiting') {
    return (
      <Lobby 
        currentRoom={currentRoom}
        userId={userId}
        isTableHost={isTableHost}
        onStartGame={handleStartGame}
        lobbyChatMessages={lobbyChatMessages}
        lobbyChatDraft={lobbyChatDraft}
        setLobbyChatDraft={setLobbyChatDraft}
        sendLobbyChat={sendLobbyChat}
        lobbyChatEndRef={lobbyChatEndRef}
      />
    );
  }

  return (
    <MainMenu 
      isConnected={isConnected}
      error={error}
      playerName={playerName}
      setPlayerName={setPlayerName}
      roomInput={roomInput}
      setRoomInput={setRoomInput}
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
    />
  );
}

export default App;