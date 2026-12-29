import { useCallback } from 'react';
import { useAuth, useGame, type AuthUser } from '@wtk/shared';
import { MainMenu } from './components/MainMenu';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';
import { AuthScreen } from './components/auth/AuthScreen';
import { ProfileBar } from './components/auth/ProfileBar';
import { clientConfig, gameClient, playSound, webStorage } from './platform';

interface AuthenticatedAppProps {
  token: string;
  user: AuthUser;
  onLogout: () => void;
  onUploadAvatar: (file: File) => Promise<unknown>;
}

function AuthenticatedApp({ token, user, onLogout, onUploadAvatar }: AuthenticatedAppProps) {
  const game = useGame({
    token,
    account: user,
    config: clientConfig,
    storage: webStorage,
    onAuthInvalid: onLogout,
    playSound
  });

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
        onRollDice={game.handleRollDice}
        onMovePawn={game.handleMovePawn}
        onStepPawn={game.handleStepPawn}
        onUsePassage={game.handleUsePassage}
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
        chatMessages={game.chatMessages}
        chatDraft={game.chatDraft}
        setChatDraft={game.setChatDraft}
        sendChatMessage={game.sendChatMessage}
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
          chatMessages={game.chatMessages}
          chatDraft={game.chatDraft}
          setChatDraft={game.setChatDraft}
          sendChatMessage={game.sendChatMessage}
          onUpdateDeck={game.handleUpdateDeck}
          onUpdateMode={game.handleUpdateMode}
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
  const auth = useAuth({ client: gameClient, storage: webStorage });

  // `logout` de shared es async; los componentes esperan un callback sincronico.
  const handleLogout = useCallback(() => {
    void auth.logout();
  }, [auth]);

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
    return (
      <AuthScreen
        authError={auth.authError}
        onLogin={auth.login}
        onRegister={auth.register}
        onClearError={() => auth.setAuthError('')}
      />
    );
  }

  return (
    <AuthenticatedApp
      token={auth.token}
      user={auth.user}
      onLogout={handleLogout}
      onUploadAvatar={auth.uploadAvatar}
    />
  );
}

export default App;
