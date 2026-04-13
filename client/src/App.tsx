import { MainMenu } from './components/MainMenu';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';
import { useGameSocket } from './hooks/useGameSocket';

function App() {
  const game = useGameSocket();

  if (game.currentRoom?.status === 'playing') {
    return (
      <GameBoard 
        currentRoom={game.currentRoom}
        playerName={game.playerName}
        isMyTurn={game.isMyTurn}
        currentPlayerName={game.currentPlayerName}
        isTableHost={game.isTableHost}
        myCards={game.myCards}
        showAccuseModal={game.showAccuseModal}
        setShowAccuseModal={game.setShowAccuseModal}
        selection={game.selection}
        setSelection={game.setSelection}
        onSendAccusation={game.sendAccusation}
        onNextTurn={game.handleNextTurn}
        showWinnerModal={game.showWinnerModal}
        winnerName={game.winnerName}
        onRestartGame={game.handleRestartGame}
        onReturnToLobby={game.handleReturnToLobby}
        accusationFeedback={game.accusationFeedback}
        setAccusationFeedback={game.setAccusationFeedback}
        actionLogs={game.actionLogs} 
      />
    );
  }

  if (game.currentRoom?.status === 'waiting') {
    return (
      <Lobby 
        currentRoom={game.currentRoom}
        userId={game.userId}
        isTableHost={game.isTableHost}
        onStartGame={game.handleStartGame}
        lobbyChatMessages={game.lobbyChatMessages}
        lobbyChatDraft={game.lobbyChatDraft}
        setLobbyChatDraft={game.setLobbyChatDraft}
        sendLobbyChat={game.sendLobbyChat}
        lobbyChatEndRef={game.lobbyChatEndRef}
        onUpdateDeck={game.handleUpdateDeck}
        onAddBot={game.handleAddBot}
        onRemoveBot={game.handleRemoveBot}
        onKickPlayer={game.handleKickPlayer} // <--- NUEVA LÍNEA
      />
    );
  }

  return (
    <MainMenu 
      isConnected={game.isConnected}
      error={game.error}
      playerName={game.playerName}
      setPlayerName={game.setPlayerName}
      roomInput={game.roomInput}
      setRoomInput={game.setRoomInput}
      onCreateRoom={game.handleCreateRoom}
      onJoinRoom={game.handleJoinRoom}
    />
  );
}

export default App;