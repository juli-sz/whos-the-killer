import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { theme } from '../theme';

interface AvatarProps {
  name: string;
  size?: number;
  isOffline?: boolean;
}

export function Avatar({ name, size = 40, isOffline = false }: AvatarProps) {
  // Simple avatar with initials and color
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

  // Consistent color based on name
  const colors = [theme.gold, '#ff6b6b', '#51cf66', '#4ecdc4', '#ffd93d', '#a78bfa'];
  const colorIndex = name.charCodeAt(0) % colors.length;
  const bgColor = colors[colorIndex];

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColor,
          opacity: isOffline ? 0.5 : 1
        }
      ]}
    >
      <Text
        style={[
          styles.initials,
          { fontSize: size * 0.4 }
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff'
  },
  initials: {
    color: '#fff',
    fontWeight: '800',
    textAlign: 'center'
  }
});
