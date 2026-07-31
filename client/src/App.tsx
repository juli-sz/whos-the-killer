import { MainMenu } from './components/MainMenu';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';
import { AuthScreen } from './components/auth/AuthScreen';
import { ProfileBar } from './components/auth/ProfileBar';
import { useAuth } from './hooks/useAuth';
import { useGameSocket } from './hooks/useGameSocket';
import type { AuthUser } from '../../shared/types';

interface AuthenticatedAppProps {
  token: string;
  user: AuthUser;
  onLogout: () => void;
  onUploadAvatar: (file: File) => Promise<void>;
}

function AuthenticatedApp({ token, user, onLogout, onUploadAvatar }: AuthenticatedAppProps) {
  const game = useGameSocket(token, user, onLogout);

  if (game.currentRoom?.status === 'playing') {
    return (
      <GameBoard
        currentRoom={game.currentRoom}
        userId={game.userId}
        playerName={game.playerName}
        isMyTurn={game.isMyTurn}
        currentPlayerName={game.currentPlayerName}
        isTableHost={game.isTableHost}
        myCards={game.myCards}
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
        activeAccusation={game.activeAccusation}
        cardChoicePrompt={game.cardChoicePrompt}
        onChooseCard={game.chooseCard}
        turnRemainingMs={game.turnRemainingMs}
        actionLogs={game.actionLogs}
        lobbyChatMessages={game.lobbyChatMessages}
        lobbyChatDraft={game.lobbyChatDraft}
        setLobbyChatDraft={game.setLobbyChatDraft}
        sendLobbyChat={game.sendLobbyChat}
        lobbyChatEndRef={game.lobbyChatEndRef}
      />
    );
  }

  if (game.currentRoom?.status === 'waiting') {
    return (
      <div className="felt-page-bg">
        <ProfileBar user={user} onUploadAvatar={onUploadAvatar} onLogout={onLogout} />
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
          onKickPlayer={game.handleKickPlayer}
        />
      </div>
    );
  }

  return (
    <div className="felt-page-bg">
      <ProfileBar user={user} onUploadAvatar={onUploadAvatar} onLogout={onLogout} />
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
    </div>
  );
}

function App() {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <div className="table-screen felt-page-bg flex items-center justify-center">
        <span className="font-display font-bold uppercase tracking-widest text-sm" style={{ color: 'var(--color-gold-light)' }}>
          Cargando…
        </span>
      </div>
    );
  }

  if (!auth.token || !auth.user) {
    return <AuthScreen authError={auth.authError} onLogin={auth.login} onRegister={auth.register} />;
  }

  return (
    <AuthenticatedApp token={auth.token} user={auth.user} onLogout={auth.logout} onUploadAvatar={auth.uploadAvatar} />
  );
}

export default App;
