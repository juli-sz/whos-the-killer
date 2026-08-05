import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  FlatList
} from 'react-native';
import type { AccusationResult, CardChoicePrompt } from '@wtk/shared';
import { CARD_TYPE_ICONS, formatAccusationLine } from '@wtk/shared';
import { theme } from '../theme';

interface ModalsOverlayProps {
  showWinnerModal: boolean;
  winnerName: string | null;
  accusationFeedback: AccusationResult | null;
  setAccusationFeedback: (feedback: AccusationResult | null) => void;
  cardChoicePrompt: CardChoicePrompt | null;
  onChooseCard: (cardName: string) => void;
  isTableHost: boolean;
  onRestartGame: () => void;
  onReturnToLobby: () => void;
  showLeaveConfirm: boolean;
  setShowLeaveConfirm: (show: boolean) => void;
}

export function ModalsOverlay({
  showWinnerModal,
  winnerName,
  accusationFeedback,
  setAccusationFeedback,
  cardChoicePrompt,
  onChooseCard,
  isTableHost,
  onRestartGame,
  onReturnToLobby,
  showLeaveConfirm,
  setShowLeaveConfirm
}: ModalsOverlayProps) {
  return (
    <>
      {/* Winner modal */}
      <Modal visible={showWinnerModal} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🏆 ¡Partida terminada!</Text>
            <Text style={styles.resultText}>
              El ganador es <Text style={styles.winnerName}>{winnerName}</Text>
            </Text>

            {isTableHost ? (
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={onRestartGame}
                >
                  <Text style={styles.primaryBtnText}>Nueva partida</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ghostBtn}
                  onPress={onReturnToLobby}
                >
                  <Text style={styles.ghostBtnText}>Volver al lobby</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.muted}>
                Esperando a que el anfitrión elija…
              </Text>
            )}
          </View>
        </View>
      </Modal>

      {/* Accusation feedback modal */}
      <Modal
        visible={Boolean(accusationFeedback) && !showWinnerModal}
        transparent
        animationType="fade"
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Resultado de la Investigación</Text>
            <Text style={styles.resultText}>
              {accusationFeedback?.message}
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setAccusationFeedback(null)}
            >
              <Text style={styles.primaryBtnText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Card choice prompt modal */}
      <Modal
        visible={Boolean(cardChoicePrompt) && !showWinnerModal}
        transparent
        animationType="fade"
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>👁️ Elegí qué carta mostrar</Text>
            {cardChoicePrompt && (
              <>
                <Text style={styles.promptText}>
                  {cardChoicePrompt.accuserName} preguntó por:
                  {'\n'}
                  🕵️ {cardChoicePrompt.suspect} | 🔪{' '}
                  {cardChoicePrompt.weapon} | 📍 {cardChoicePrompt.place}
                </Text>
                <Text style={styles.promptSubtext}>
                  Tenés más de una carta que lo desmiente. Elegí cuál mostrarle.
                </Text>

                <View style={styles.cardChoicesGrid}>
                  {cardChoicePrompt.options.map(card => (
                    <TouchableOpacity
                      key={card.name}
                      style={styles.cardChoice}
                      onPress={() => onChooseCard(card.name)}
                    >
                      <Text style={styles.cardChoiceIcon}>
                        {CARD_TYPE_ICONS[card.type]}
                      </Text>
                      <Text style={styles.cardChoiceText}>{card.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Leave confirmation modal */}
      <Modal visible={showLeaveConfirm} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Volver al lobby?</Text>
            <Text style={styles.promptText}>
              La partida en curso terminará para todos los jugadores de la
              mesa.
            </Text>

            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={styles.ghostBtn}
                onPress={() => setShowLeaveConfirm(false)}
              >
                <Text style={styles.ghostBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  setShowLeaveConfirm(false);
                  onReturnToLobby();
                }}
              >
                <Text style={styles.primaryBtnText}>Sí, volver</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalCard: {
    backgroundColor: theme.mahoganyLight,
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.35)',
    borderRadius: 12,
    padding: 16,
    maxWidth: 320,
    width: '100%'
  },
  modalTitle: {
    color: theme.goldLight,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 12,
    textAlign: 'center'
  },
  resultText: {
    color: theme.cream,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
    textAlign: 'center'
  },
  winnerName: {
    color: theme.gold,
    fontWeight: '800'
  },
  promptText: {
    color: theme.cream,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
    textAlign: 'center'
  },
  promptSubtext: {
    color: theme.muted,
    fontSize: 11,
    marginBottom: 12,
    textAlign: 'center'
  },
  buttonGroup: {
    gap: 8,
    marginTop: 12
  },
  primaryBtn: {
    backgroundColor: theme.gold,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center'
  },
  primaryBtnText: {
    color: '#1a1a1a',
    fontWeight: '900',
    fontSize: 12
  },
  ghostBtn: {
    backgroundColor: 'rgba(201,168,76,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(201,168,76,0.35)',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center'
  },
  ghostBtnText: {
    color: theme.goldLight,
    fontWeight: '800',
    fontSize: 12
  },
  muted: {
    color: theme.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8
  },
  cardChoicesGrid: {
    gap: 8,
    marginTop: 12
  },
  cardChoice: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4
  },
  cardChoiceIcon: {
    fontSize: 20
  },
  cardChoiceText: {
    color: theme.cream,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center'
  }
});
