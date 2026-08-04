import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import {
  CARD_TYPE_ICONS,
  CARD_TYPE_LABELS_PLURAL_ES,
  formatAccusationLine,
  formatTurnSeconds,
  isAccusationComplete,
  TURN_WARNING_MS,
  type Card,
  type CardType
} from '@wtk/shared';
import { useGameContext } from '../context/GameProvider';
import { useDetectiveNotebook } from '@wtk/shared';
import { mobileStorage } from '../platform';
import { theme } from '../theme';

const SLOTS: { key: 'suspect' | 'weapon' | 'place'; type: CardType; label: string }[] = [
  { key: 'suspect', type: 'suspect', label: 'Sospechoso' },
  { key: 'weapon', type: 'weapon', label: 'Arma' },
  { key: 'place', type: 'place', label: 'Lugar' }
];

export function GameScreen() {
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
    cardChoicePrompt,
    chooseCard,
    winnerName,
    showWinnerModal,
    isTableHost,
    handleRestartGame,
    handleReturnToLobby
  } = useGameContext();

  const [picker, setPicker] = useState<CardType | null>(null);

  const notebook = useDetectiveNotebook({
    roomId: currentRoom?.id ?? '',
    userId,
    storage: mobileStorage,
    myCards,
    revealedCard: accusationFeedback?.revealedCard
  });

  if (!currentRoom) return null;

  const seconds = formatTurnSeconds(turnRemainingMs);
  const warning = turnRemainingMs <= TURN_WARNING_MS && turnRemainingMs > 0;
  const ready = isAccusationComplete(selection);

  const pickable = (type: CardType): Card[] =>
    currentRoom.deck.filter(c => c.type === type && !myCards.some(m => m.name === c.name));

  return (
    <View style={styles.container}>
      {/* Turno + cronometro */}
      <View style={styles.turnBar}>
        <Text style={styles.turnText}>
          {isMyTurn ? '🕵️ ¡Tu turno!' : `Turno de ${currentPlayerName}`}
        </Text>
        <Text style={[styles.timer, warning && styles.timerWarning]}>{seconds}s</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Jugadores */}
        <Text style={styles.sectionTitle}>Mesa</Text>
        <View style={styles.playersRow}>
          {currentRoom.players.map((p, i) => (
            <View
              key={p.id}
              style={[styles.playerChip, i === currentRoom.turnIndex && styles.playerChipActive]}
            >
              <Text style={styles.playerChipText}>
                {p.name}
                {p.id === userId ? ' (Tú)' : ''}
              </Text>
            </View>
          ))}
        </View>

        {/* Mi mano */}
        <Text style={styles.sectionTitle}>Mi Mano ({myCards.length})</Text>
        <View style={styles.cardsRow}>
          {myCards.map(card => (
            <View key={card.name} style={styles.card}>
              <Text style={styles.cardIcon}>{CARD_TYPE_ICONS[card.type]}</Text>
              <Text style={styles.cardName}>{card.name}</Text>
            </View>
          ))}
        </View>

        {/* Acusacion */}
        <Text style={styles.sectionTitle}>Tu Teoría</Text>
        {isMyTurn ? (
          <>
            <View style={styles.slotsRow}>
              {SLOTS.map(slot => (
                <TouchableOpacity
                  key={slot.key}
                  style={styles.slot}
                  onPress={() => setPicker(slot.type)}
                >
                  <Text style={styles.slotIcon}>{CARD_TYPE_ICONS[slot.type]}</Text>
                  <Text style={styles.slotText} numberOfLines={2}>
                    {selection[slot.key] || slot.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.primary, !ready && styles.disabled]}
                onPress={sendAccusation}
                disabled={!ready}
              >
                <Text style={styles.primaryText}>🔎 Acusar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghost} onPress={handleNextTurn}>
                <Text style={styles.ghostText}>Pasar Turno</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <Text style={styles.muted}>Espera tu turno para acusar.</Text>
        )}

        {/* Libreta */}
        <Text style={styles.sectionTitle}>Libreta de Pistas</Text>
        {(['suspect', 'weapon', 'place'] as CardType[]).map(type => (
          <View key={type} style={styles.notebookBlock}>
            <Text style={styles.notebookHeader}>
              {CARD_TYPE_ICONS[type]} {CARD_TYPE_LABELS_PLURAL_ES[type]}
            </Text>
            {currentRoom.deck
              .filter(c => c.type === type)
              .map(c => {
                const discarded = notebook.isDiscarded(c.name);
                return (
                  <TouchableOpacity
                    key={c.name}
                    style={styles.notebookRow}
                    onPress={() => notebook.cycleMark(c.name)}
                  >
                    <Text style={[styles.notebookName, discarded && styles.notebookNameOut]}>
                      {c.name}
                    </Text>
                    <Text>
                      {discarded ? '❌' : notebook.marks[c.name] === 'check' ? '✅' : '⬜'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        ))}

        {isTableHost ? (
          <View style={styles.hostRow}>
            <TouchableOpacity style={styles.ghost} onPress={handleRestartGame}>
              <Text style={styles.ghostText}>🔄 Reiniciar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ghost} onPress={handleReturnToLobby}>
              <Text style={styles.ghostText}>🚪 Lobby</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      {/* Selector de carta */}
      <Modal visible={picker !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Elegí una carta</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {picker
                ? pickable(picker).map(c => {
                    const out = notebook.isDiscarded(c.name);
                    return (
                      <TouchableOpacity
                        key={c.name}
                        style={styles.pickRow}
                        disabled={out}
                        onPress={() => {
                          const slot = SLOTS.find(s => s.type === picker);
                          if (slot) setSelection(prev => ({ ...prev, [slot.key]: c.name }));
                          setPicker(null);
                        }}
                      >
                        <Text style={[styles.pickText, out && styles.notebookNameOut]}>{c.name}</Text>
                      </TouchableOpacity>
                    );
                  })
                : null}
            </ScrollView>
            <TouchableOpacity style={styles.ghost} onPress={() => setPicker(null)}>
              <Text style={styles.ghostText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Elegir carta a mostrar cuando desmentís */}
      <Modal visible={Boolean(cardChoicePrompt)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>👁️ Elegí qué carta mostrar</Text>
            {cardChoicePrompt ? (
              <>
                <Text style={styles.muted}>
                  {cardChoicePrompt.accuserName} preguntó por{'\n'}
                  {formatAccusationLine(cardChoicePrompt)}
                </Text>
                {cardChoicePrompt.options.map(c => (
                  <TouchableOpacity
                    key={c.name}
                    style={styles.pickRow}
                    onPress={() => chooseCard(c.name)}
                  >
                    <Text style={styles.pickText}>
                      {CARD_TYPE_ICONS[c.type]} {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Resultado */}
      <Modal visible={Boolean(accusationFeedback) && !showWinnerModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Resultado</Text>
            <Text style={styles.resultText}>{accusationFeedback?.message}</Text>
            <TouchableOpacity style={styles.primary} onPress={() => setAccusationFeedback(null)}>
              <Text style={styles.primaryText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Fin de partida */}
      <Modal visible={showWinnerModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🏆 ¡Partida terminada!</Text>
            <Text style={styles.resultText}>Ganador: {winnerName}</Text>
            {isTableHost ? (
              <>
                <TouchableOpacity style={styles.primary} onPress={handleRestartGame}>
                  <Text style={styles.primaryText}>Nueva partida</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.ghost} onPress={handleReturnToLobby}>
                  <Text style={styles.ghostText}>Volver al lobby</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.muted}>Esperando al anfitrión…</Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.mahogany },
  turnBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.panel,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  turnText: { color: theme.goldLight, fontWeight: '900' },
  timer: { color: theme.goldLight, fontWeight: '900', fontSize: 18 },
  timerWarning: { color: theme.dangerLight },
  body: { padding: 16, paddingBottom: 40 },
  sectionTitle: {
    color: theme.goldLight,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 18,
    marginBottom: 8
  },
  playersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  playerChip: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  playerChipActive: { borderColor: theme.success, borderWidth: 2 },
  playerChipText: { color: theme.cream, fontSize: 12, fontWeight: '600' },
  cardsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    backgroundColor: theme.cream,
    borderRadius: 10,
    padding: 8,
    width: 92,
    alignItems: 'center'
  },
  cardIcon: { fontSize: 20 },
  cardName: { fontSize: 10, fontWeight: '700', textAlign: 'center', color: '#1e3a5f', marginTop: 4 },
  slotsRow: { flexDirection: 'row', gap: 8 },
  slot: {
    flex: 1,
    minHeight: 78,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.borderStrong,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6
  },
  slotIcon: { fontSize: 18 },
  slotText: { color: theme.goldLight, fontSize: 10, textAlign: 'center', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  primary: {
    flex: 1,
    backgroundColor: theme.gold,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 10
  },
  primaryText: { color: '#1a1a1a', fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 },
  ghost: {
    flex: 1,
    backgroundColor: 'rgba(201,168,76,0.1)',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 10
  },
  ghostText: { color: theme.goldLight, fontWeight: '800', fontSize: 12 },
  disabled: { opacity: 0.4 },
  muted: { color: theme.muted, fontSize: 13, marginBottom: 6 },
  notebookBlock: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8
  },
  notebookHeader: {
    color: theme.goldLight,
    fontWeight: '900',
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 6
  },
  notebookRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7
  },
  notebookName: { color: theme.cream, fontSize: 13 },
  notebookNameOut: { color: theme.muted, textDecorationLine: 'line-through' },
  hostRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 24
  },
  modalCard: {
    backgroundColor: theme.mahoganyLight,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 18,
    padding: 20
  },
  modalTitle: {
    color: theme.goldLight,
    fontWeight: '900',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12
  },
  pickRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border
  },
  pickText: { color: theme.cream, fontSize: 14 },
  resultText: { color: theme.cream, fontSize: 14, lineHeight: 21, marginBottom: 8 }
});
