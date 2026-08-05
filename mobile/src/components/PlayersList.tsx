import React from 'react';
import { View, StyleSheet, Text, ScrollView } from 'react-native';
import type { Player } from '@wtk/shared';
import { theme } from '../theme';
import { Avatar } from './Avatar';

interface PlayersListProps {
  players: Player[];
  turnIndex: number;
  myId: string;
}

export function PlayersList({ players, turnIndex, myId }: PlayersListProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>👥 Jugadores</Text>
      <ScrollView style={styles.list}>
        {players.map((player, index) => (
          <View
            key={player.id}
            style={[
              styles.playerRow,
              index === turnIndex && styles.playerRowActive
            ]}
          >
            <Avatar name={player.name} size={32} isOffline={!player.connected} />
            <View style={styles.playerInfo}>
              <Text style={styles.playerName}>
                {player.name}
                {player.id === myId ? ' (Tú)' : ''}
              </Text>
              <Text style={styles.playerStatus}>
                {!player.connected ? '🔴 Desconectado' : '🟢 Conectado'}
              </Text>
            </View>
            {player.isHost && (
              <Text style={styles.hostIcon}>👑</Text>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  title: {
    color: theme.goldLight,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 10
  },
  list: {
    flex: 1
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 6,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderWidth: 1,
    borderColor: theme.border
  },
  playerRowActive: {
    borderColor: theme.success,
    borderWidth: 2,
    backgroundColor: 'rgba(74,222,128,0.1)'
  },
  playerInfo: {
    flex: 1,
    gap: 2
  },
  playerName: {
    color: theme.cream,
    fontSize: 12,
    fontWeight: '700'
  },
  playerStatus: {
    color: theme.muted,
    fontSize: 10,
    fontWeight: '600'
  },
  hostIcon: {
    fontSize: 14
  }
});
