import React from 'react';
import { View, StyleSheet, Text, FlatList } from 'react-native';
import type { ActionLog } from '@wtk/shared';
import { theme } from '../theme';

interface HistoryPanelProps {
  logs: ActionLog[];
}

/** Espejo mobile de web/src/components/board/HistoryDrawer.tsx. */
export function HistoryPanel({ logs }: HistoryPanelProps) {
  // Igual que en web: el mas reciente arriba.
  const newestFirst = [...logs].reverse();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📜 Historial de Acusaciones</Text>

      <FlatList
        data={newestFirst}
        keyExtractor={log => String(log.id)}
        style={styles.list}
        contentContainerStyle={newestFirst.length === 0 && styles.emptyContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Sin actividad reciente en la escena del crimen.
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={[styles.entry, item.type === 'success' && styles.entrySuccess]}
          >
            <Text style={styles.entryText}>{item.text}</Text>
          </View>
        )}
      />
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
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  emptyText: {
    color: theme.muted,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center'
  },
  entry: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6
  },
  entrySuccess: {
    backgroundColor: 'rgba(74,222,128,0.12)',
    borderColor: 'rgba(74,222,128,0.35)'
  },
  entryText: {
    color: theme.cream,
    fontSize: 12,
    lineHeight: 18
  }
});
