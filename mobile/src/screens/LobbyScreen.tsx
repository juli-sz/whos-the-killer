import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MAX_PLAYERS, formatPlayerLabel, isOffline } from '@wtk/shared';
import { useGameContext } from '../context/GameProvider';
import { theme } from '../theme';

/** Sala de espera: jugadores, bots y arranque de partida. */
export function LobbyScreen() {
  const {
    currentRoom,
    userId,
    isTableHost,
    handleStartGame,
    handleAddBot,
    handleRemoveBot,
    handleKickPlayer,
    handleReturnToLobby
  } = useGameContext();

  if (!currentRoom) return null;
  const players = currentRoom.players;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sala de espera</Text>
        <View style={styles.codeBadge}>
          <Text style={styles.codeText}>MESA: {currentRoom.id}</Text>
        </View>
      </View>

      <Text style={styles.hint}>Esperando a que todos los viajeros aborden…</Text>

      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>Pasajeros ({players.length})</Text>
          {isTableHost && players.length < MAX_PLAYERS ? (
            <TouchableOpacity style={styles.chip} onPress={handleAddBot}>
              <Text style={styles.chipText}>🤖 + Bot</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <FlatList
          data={players}
          keyExtractor={p => p.id}
          renderItem={({ item }) => (
            <View style={styles.playerRow}>
              <Text style={styles.playerName}>
                {formatPlayerLabel(item, item.id === userId)}
                {item.isHost ? ' 👑' : ''}
              </Text>
              {isOffline(item) ? <Text style={styles.offline}>🔴</Text> : null}
              {isTableHost && item.id !== userId ? (
                <TouchableOpacity
                  onPress={() => (item.isBot ? handleRemoveBot(item.id) : handleKickPlayer(item.id))}
                >
                  <Text style={styles.kick}>{item.isBot ? '❌' : '👢'}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        />
      </View>

      {isTableHost ? (
        <TouchableOpacity style={styles.primary} onPress={handleStartGame}>
          <Text style={styles.primaryText}>▶️ Iniciar Partida</Text>
        </TouchableOpacity>
      ) : (
        <Text style={styles.waiting}>Esperando que el anfitrión inicie la partida…</Text>
      )}

      {isTableHost ? (
        <TouchableOpacity style={styles.ghost} onPress={handleReturnToLobby}>
          <Text style={styles.ghostText}>Reiniciar sala</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.mahogany, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: theme.goldLight, fontSize: 20, fontWeight: '900' },
  codeBadge: {
    backgroundColor: 'rgba(201,168,76,0.15)',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  codeText: { color: theme.goldLight, fontWeight: '900', letterSpacing: 2, fontSize: 12 },
  hint: { color: theme.muted, fontSize: 12, marginTop: 10, marginBottom: 14 },
  panel: {
    flex: 1,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 14
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingBottom: 10,
    marginBottom: 10
  },
  panelTitle: {
    color: theme.goldLight,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  chip: {
    backgroundColor: 'rgba(201,168,76,0.12)',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  chipText: { color: theme.goldLight, fontWeight: '700', fontSize: 12 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(201,168,76,0.12)'
  },
  playerName: { color: theme.cream, flex: 1, fontWeight: '600' },
  offline: { fontSize: 12 },
  kick: { fontSize: 16 },
  primary: {
    backgroundColor: theme.gold,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 14
  },
  primaryText: { color: '#1a1a1a', fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1.2 },
  waiting: { color: theme.muted, textAlign: 'center', marginTop: 16, fontSize: 13 },
  ghost: { padding: 12, alignItems: 'center', marginTop: 6 },
  ghostText: { color: theme.goldLight, fontWeight: '700', fontSize: 12 }
});
