import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDetectiveNotebook, type Card, type CardType, type Mark } from '@wtk/shared';
import { CARD_TYPE_ICONS, CARD_TYPE_LABELS_PLURAL_ES } from '@wtk/shared';
import { useGameContext } from '../context/GameProvider';
import { mobileStorage } from '../platform';
import { theme } from '../theme';

import { OvalTable } from '../components/OvalTable';
import { MyHand } from '../components/MyHand';
import { SelectionSlots } from '../components/SelectionSlots';
import { PlayersList } from '../components/PlayersList';
import { ChatPanel } from '../components/ChatPanel';
import { HistoryPanel } from '../components/HistoryPanel';
import { ModalsOverlay } from '../components/ModalsOverlay';

// El sidebar siempre muestra algo: se cambia de pestana, no se cierra.
type PanelName = 'players' | 'chat' | 'history' | 'notebook';

const TABS: { key: PanelName; icon: string }[] = [
  { key: 'players', icon: '👥' },
  { key: 'chat', icon: '💬' },
  { key: 'history', icon: '📜' },
  { key: 'notebook', icon: '📓' }
];

export function GameBoardScreen() {
  const insets = useSafeAreaInsets();
  const {
    currentRoom,
    userId,
    myCards,
    isMyTurn,
    currentPlayerName,
    turnRemainingMs,
    selection,
    setSelection,
    sendAccusation,
    handleNextTurn,
    accusationFeedback,
    setAccusationFeedback,
    activeAccusation,
    cardChoicePrompt,
    chooseCard,
    winnerName,
    showWinnerModal,
    isTableHost,
    handleRestartGame,
    handleReturnToLobby,
    actionLogs,
    chatMessages,
    chatDraft,
    setChatDraft,
    sendChatMessage,
    playerName
  } = useGameContext();

  const [panel, setPanel] = useState<PanelName>('players');
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // La orientacion se fuerza desde app.json ("orientation": "landscape").
  // No se usa expo-screen-orientation: no esta instalado y Metro resuelve los
  // require() en tiempo de build, asi que un import condicional rompe el bundle.

  const notebook = useDetectiveNotebook({
    roomId: currentRoom?.id ?? '',
    userId,
    storage: mobileStorage,
    myCards,
    revealedCard: accusationFeedback?.revealedCard
  });

  if (!currentRoom) return null;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right
        }
      ]}
    >
      {/* ── Barra superior ── */}
      <View style={styles.toolbar}>
        <Text style={styles.title} numberOfLines={1}>
          🕵️ {isMyTurn ? `¡Tu turno, ${playerName}!` : `Turno de ${currentPlayerName}`}
        </Text>

        <View style={styles.toolbarButtons}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.toolBtn, panel === tab.key && styles.toolBtnActive]}
              onPress={() => setPanel(tab.key)}
            >
              <Text style={styles.toolBtnText}>{tab.icon}</Text>
            </TouchableOpacity>
          ))}

          {isMyTurn && (
            <TouchableOpacity style={styles.toolBtn} onPress={handleNextTurn}>
              <Text style={styles.toolBtnText}>⏭️</Text>
            </TouchableOpacity>
          )}

          {isTableHost && (
            <>
              <TouchableOpacity style={styles.toolBtn} onPress={handleRestartGame}>
                <Text style={styles.toolBtnText}>🔄</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.toolBtn}
                onPress={() => setShowLeaveConfirm(true)}
              >
                <Text style={styles.toolBtnText}>🚪</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* ── Cuerpo: mesa (70%) + sidebar (30%) ── */}
      <View style={styles.mainContent}>
        <View style={styles.boardSection}>
          <View style={styles.tableContainer}>
            <OvalTable
              players={currentRoom.players}
              turnIndex={currentRoom.turnIndex}
              myId={userId}
              activeAccusation={activeAccusation}
              turnRemainingMs={turnRemainingMs}
              turnDurationMs={currentRoom.turnDurationMs}
              currentPlayerName={currentPlayerName}
            />
          </View>

          {/* Mano y acusacion lado a lado: en landscape sobra ancho, falta alto */}
          <View style={styles.bottomRow}>
            <View style={styles.handCol}>
              <MyHand cards={myCards} />
            </View>
            <View style={styles.slotsCol}>
              <SelectionSlots
                deck={currentRoom.deck}
                myCards={myCards}
                notebookMarks={notebook.marks}
                selection={selection}
                setSelection={setSelection}
                onConfirm={sendAccusation}
                isMyTurn={isMyTurn}
              />
            </View>
          </View>
        </View>

        <View style={styles.sidePanel}>
          {panel === 'players' && (
            <PlayersList
              players={currentRoom.players}
              turnIndex={currentRoom.turnIndex}
              myId={userId}
            />
          )}
          {panel === 'chat' && (
            <ChatPanel
              messages={chatMessages}
              draft={chatDraft}
              setDraft={setChatDraft}
              onSend={sendChatMessage}
              userId={userId}
            />
          )}
          {panel === 'history' && <HistoryPanel logs={actionLogs} />}
          {panel === 'notebook' && (
            <NotebookPanel
              deck={currentRoom.deck}
              marks={notebook.marks}
              onCycleMark={notebook.cycleMark}
            />
          )}
        </View>
      </View>

      <ModalsOverlay
        showWinnerModal={showWinnerModal}
        winnerName={winnerName}
        accusationFeedback={accusationFeedback}
        setAccusationFeedback={setAccusationFeedback}
        cardChoicePrompt={cardChoicePrompt}
        onChooseCard={chooseCard}
        isTableHost={isTableHost}
        onRestartGame={handleRestartGame}
        onReturnToLobby={handleReturnToLobby}
        showLeaveConfirm={showLeaveConfirm}
        setShowLeaveConfirm={setShowLeaveConfirm}
      />
    </View>
  );
}

interface NotebookPanelProps {
  deck: Card[];
  marks: Record<string, Mark>;
  onCycleMark: (cardName: string) => void;
}

function NotebookPanel({ deck, marks, onCycleMark }: NotebookPanelProps) {
  return (
    <ScrollView style={styles.notebookPanel}>
      <Text style={styles.panelTitle}>📓 Libreta de Pistas</Text>
      {(['suspect', 'weapon', 'place'] as CardType[]).map(type => (
        <View key={type} style={styles.notebookSection}>
          <Text style={styles.notebookSectionTitle}>
            {CARD_TYPE_ICONS[type]} {CARD_TYPE_LABELS_PLURAL_ES[type]}
          </Text>
          {deck
            .filter(c => c.type === type)
            .map(card => (
              <TouchableOpacity
                key={card.name}
                style={styles.notebookRow}
                onPress={() => onCycleMark(card.name)}
              >
                <Text
                  style={[
                    styles.notebookCardName,
                    marks[card.name] === 'cross' && styles.notebookCardCrossed
                  ]}
                  numberOfLines={1}
                >
                  {card.name}
                </Text>
                <Text style={styles.notebookMark}>
                  {marks[card.name] === 'cross'
                    ? '❌'
                    : marks[card.name] === 'check'
                      ? '✅'
                      : '⬜'}
                </Text>
              </TouchableOpacity>
            ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.mahogany
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: theme.border
  },
  title: {
    color: theme.goldLight,
    fontWeight: '900',
    fontSize: 13,
    flexShrink: 1,
    marginRight: 8
  },
  toolbarButtons: {
    flexDirection: 'row',
    gap: 5
  },
  toolBtn: {
    width: 44,
    height: 38,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  toolBtnActive: {
    backgroundColor: theme.gold,
    borderColor: theme.gold
  },
  toolBtnText: {
    fontSize: 16
  },
  mainContent: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    padding: 6
  },
  boardSection: {
    flex: 7,
    gap: 6
  },
  tableContainer: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderWidth: 1,
    borderColor: theme.border,
    padding: 4,
    minHeight: 120
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 6
  },
  handCol: {
    flex: 1
  },
  slotsCol: {
    flex: 1
  },
  sidePanel: {
    flex: 3,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    overflow: 'hidden'
  },
  panelTitle: {
    color: theme.goldLight,
    fontWeight: '900',
    fontSize: 12,
    marginBottom: 8
  },
  notebookPanel: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  notebookSection: {
    marginBottom: 12
  },
  notebookSectionTitle: {
    color: theme.goldLight,
    fontWeight: '800',
    fontSize: 10,
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  notebookRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.2)',
    marginBottom: 4
  },
  notebookCardName: {
    color: theme.cream,
    fontSize: 12,
    flex: 1
  },
  notebookCardCrossed: {
    color: theme.muted,
    textDecorationLine: 'line-through'
  },
  notebookMark: {
    fontSize: 13,
    marginLeft: 8
  }
});
