import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import type { AccusationStarted, Player } from '@wtk/shared';
import { formatAccusationLine } from '@wtk/shared';
import { theme } from '../theme';
import { Avatar } from './Avatar';

/**
 * Medidas fijas del asiento. OvalTable las necesita para calcular el radio de
 * la elipse sin que ningun asiento quede cortado por el borde.
 */
export const SEAT_WIDTH = 64;
export const SEAT_HEIGHT = 66;

const AVATAR_SIZE = 40;

interface PlayerSeatProps {
  player: Player;
  isCurrentTurn: boolean;
  isMe: boolean;
  position: { x: number; y: number };
  accusation: AccusationStarted | null;
}

export function PlayerSeat({
  player,
  isCurrentTurn,
  isMe,
  position,
  accusation
}: PlayerSeatProps) {
  const isOffline = !player.connected && !player.isBot;

  return (
    <View
      style={[
        styles.seat,
        {
          // position es el centro del asiento -> se corre medio asiento.
          left: position.x - SEAT_WIDTH / 2,
          top: position.y - SEAT_HEIGHT / 2
        }
      ]}
    >
      {accusation && (
        <View style={styles.bubble}>
          <Text style={styles.bubbleText} numberOfLines={2}>
            {formatAccusationLine(accusation)}
          </Text>
        </View>
      )}

      <View
        style={[
          styles.avatarContainer,
          isCurrentTurn && styles.avatarContainerActive
        ]}
      >
        <Avatar name={player.name} size={AVATAR_SIZE} isOffline={isOffline} />
        {player.isHost && <Text style={styles.hostBadge}>👑</Text>}
        {isOffline && <View style={styles.offlineDot} />}
      </View>

      <View style={[styles.nameBadge, isMe && styles.nameBadgeMe]}>
        <Text
          style={[styles.nameText, isMe && styles.nameTextMe]}
          numberOfLines={1}
        >
          {player.name}
          {isMe ? ' (Tú)' : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    position: 'absolute',
    width: SEAT_WIDTH,
    height: SEAT_HEIGHT,
    alignItems: 'center'
  },
  avatarContainer: {
    position: 'relative',
    borderRadius: 999,
    marginBottom: 4
  },
  avatarContainerActive: {
    borderWidth: 3,
    borderColor: theme.success,
    shadowColor: theme.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 6,
    elevation: 6
  },
  hostBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    fontSize: 12
  },
  offlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.dangerLight,
    borderWidth: 2,
    borderColor: theme.mahogany
  },
  nameBadge: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: SEAT_WIDTH
  },
  nameBadgeMe: {
    backgroundColor: theme.gold,
    borderColor: theme.gold
  },
  nameText: {
    color: theme.goldLight,
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center'
  },
  nameTextMe: {
    color: '#1a1a1a'
  },
  bubble: {
    position: 'absolute',
    bottom: SEAT_HEIGHT - 4,
    width: 140,
    backgroundColor: theme.mahoganyLight,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    zIndex: 10
  },
  bubbleText: {
    color: theme.cream,
    fontSize: 9,
    lineHeight: 13,
    textAlign: 'center'
  }
});
