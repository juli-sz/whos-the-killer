import React from 'react';
import { View, StyleSheet, Text, ScrollView } from 'react-native';
import type { Card } from '@wtk/shared';
import { CARD_TYPE_ICONS } from '@wtk/shared';
import { theme } from '../theme';

interface MyHandProps {
  cards: Card[];
}

export function MyHand({ cards }: MyHandProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mi Mano ({cards.length})</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {cards.map(card => (
          <View key={card.name} style={styles.card}>
            <Text style={styles.cardIcon}>
              {CARD_TYPE_ICONS[card.type]}
            </Text>
            <Text
              style={styles.cardName}
              numberOfLines={2}
            >
              {card.name}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border
  },
  title: {
    color: theme.goldLight,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingHorizontal: 4
  },
  scroll: {
    flex: 0
  },
  scrollContent: {
    gap: 6,
    paddingHorizontal: 4
  },
  card: {
    width: 60,
    height: 85,
    backgroundColor: theme.cream,
    borderRadius: 6,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2
  },
  cardIcon: {
    fontSize: 16
  },
  cardName: {
    color: '#1e3a5f',
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center'
  }
});
