import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { theme } from '../theme';

interface TurnTimerProps {
  remainingMs: number;
  totalMs: number;
  size?: number;
}

export function TurnTimer({
  remainingMs,
  totalMs,
  size = 56
}: TurnTimerProps) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  const isWarning = remainingMs < 10000 && remainingMs > 0;
  const progress = Math.min(1, remainingMs / totalMs);

  const formattedTime = `${minutes}:${secs.toString().padStart(2, '0')}`;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Text
        style={[
          styles.time,
          {
            fontSize: size * 0.35,
            color: isWarning ? theme.dangerLight : theme.goldLight
          }
        ]}
      >
        {formattedTime}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: theme.goldLight
  },
  time: {
    fontWeight: '900',
    textAlign: 'center'
  }
});
