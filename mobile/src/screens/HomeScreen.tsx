import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useGameContext } from '../context/GameProvider';
import { theme } from '../theme';

/**
 * Crear mesa / unirse por codigo.
 *
 * Nota: el juego NO tiene un endpoint que liste mesas publicas — se entra con un
 * codigo de 4 caracteres, igual que en la web. Por eso no hay un listado.
 */
export function HomeScreen() {
  const {
    isConnected,
    error,
    playerName,
    setPlayerName,
    roomInput,
    setRoomInput,
    handleCreateRoom,
    handleJoinRoom
  } = useGameContext();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Who's the Killer? 🕵️</Text>
        <Text style={styles.subtitle}>Resuelve el misterio antes que los demás.</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Tu Nombre de Detective</Text>
        <TextInput
          style={styles.input}
          value={playerName}
          onChangeText={setPlayerName}
          placeholder="Ej: Juli"
          placeholderTextColor={theme.muted}
          maxLength={20}
        />

        <TouchableOpacity
          style={[styles.primary, (!isConnected || !playerName) && styles.disabled]}
          onPress={handleCreateRoom}
          disabled={!isConnected || !playerName}
        >
          <Text style={styles.primaryText}>Crear Nueva Mesa</Text>
        </TouchableOpacity>

        <Text style={styles.divider}>o únete a una</Text>

        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.codeInput]}
            value={roomInput}
            onChangeText={t => setRoomInput(t.toUpperCase())}
            placeholder="CÓDIGO"
            placeholderTextColor={theme.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={4}
          />
          <TouchableOpacity
            style={[styles.secondary, (!isConnected || !roomInput) && styles.disabled]}
            onPress={handleJoinRoom}
            disabled={!isConnected || !roomInput}
          >
            <Text style={styles.secondaryText}>Entrar</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statusRow}>
          <View
            style={[styles.dot, { backgroundColor: isConnected ? theme.success : theme.dangerLight }]}
          />
          <Text style={styles.statusText}>
            {isConnected ? 'Conectado al servidor' : 'Desconectado'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.mahogany, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: theme.mahoganyLight,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    padding: 24
  },
  title: { color: theme.goldLight, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  subtitle: { color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 16 },
  label: {
    color: 'rgba(201,168,76,0.7)',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 10
  },
  input: {
    backgroundColor: theme.inputBg,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 14,
    color: theme.cream,
    fontWeight: '700'
  },
  codeInput: { flex: 1.4, textAlign: 'center', letterSpacing: 4 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  primary: {
    backgroundColor: theme.gold,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 20
  },
  primaryText: {
    color: '#1a1a1a',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  secondary: {
    flex: 1,
    backgroundColor: 'rgba(201,168,76,0.15)',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryText: {
    color: theme.goldLight,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  disabled: { opacity: 0.4 },
  divider: {
    color: 'rgba(201,168,76,0.5)',
    textAlign: 'center',
    marginVertical: 16,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  statusText: {
    color: theme.muted,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  errorBox: {
    backgroundColor: 'rgba(176,32,32,0.15)',
    borderLeftWidth: 4,
    borderLeftColor: theme.danger,
    borderRadius: 8,
    padding: 12,
    marginBottom: 4
  },
  errorText: { color: theme.dangerLight, fontWeight: '700', fontSize: 13 }
});
