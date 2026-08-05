import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  FlatList
} from 'react-native';
import type { Card, CardType, Mark } from '@wtk/shared';
import { CARD_TYPE_ICONS } from '@wtk/shared';
import { theme } from '../theme';

interface SelectionSlotsProps {
  deck: Card[];
  myCards: Card[];
  notebookMarks: Record<string, Mark>;
  selection: { suspect: string; weapon: string; place: string };
  setSelection: React.Dispatch<React.SetStateAction<{ suspect: string; weapon: string; place: string }>>;
  onConfirm: () => void;
  isMyTurn: boolean;
}

const SLOTS: { type: CardType; key: 'suspect' | 'weapon' | 'place'; label: string }[] = [
  { type: 'suspect', key: 'suspect', label: 'Sospechoso' },
  { type: 'weapon', key: 'weapon', label: 'Arma' },
  { type: 'place', key: 'place', label: 'Lugar' }
];

export function SelectionSlots({
  deck,
  myCards,
  notebookMarks,
  selection,
  setSelection,
  onConfirm,
  isMyTurn
}: SelectionSlotsProps) {
  const [pickerOpen, setPickerOpen] = useState<CardType | null>(null);

  if (!isMyTurn) {
    return (
      <View style={styles.waitingContainer}>
        <Text style={styles.waitingText}>Espera tu turno para acusar</Text>
      </View>
    );
  }

  const allFilled = Boolean(selection.suspect && selection.weapon && selection.place);
  const myCardNames = myCards.map(c => c.name);

  const getPickableCards = (type: CardType): Card[] =>
    deck.filter(c => c.type === type && !myCardNames.includes(c.name));

  const handlePickCard = (key: 'suspect' | 'weapon' | 'place', cardName: string) => {
    setSelection(prev => ({ ...prev, [key]: cardName }));
    setPickerOpen(null);
  };

  return (
    <>
      <View style={styles.container}>
        <Text style={styles.title}>Tu Teoría</Text>

        {/* Slots row */}
        <View style={styles.slotsRow}>
          {SLOTS.map(slot => {
            const chosen = selection[slot.key];
            const chosenCard = deck.find(c => c.name === chosen);
            const isDiscarded = chosen && notebookMarks[chosen] === 'cross';

            return (
              <TouchableOpacity
                key={slot.key}
                style={[
                  styles.slot,
                  chosenCard && styles.slotFilled,
                  isDiscarded && styles.slotDiscarded
                ]}
                onPress={() => setPickerOpen(slot.type)}
              >
                {chosenCard ? (
                  <>
                    <Text style={styles.slotCardIcon}>
                      {CARD_TYPE_ICONS[slot.type]}
                    </Text>
                    <Text style={styles.slotCardName} numberOfLines={2}>
                      {chosenCard.name}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.slotIcon}>
                      {CARD_TYPE_ICONS[slot.type]}
                    </Text>
                    <Text style={styles.slotLabel}>{slot.label}</Text>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Accuse button */}
        <TouchableOpacity
          style={[styles.accuseBtn, !allFilled && styles.accuseBtnDisabled]}
          onPress={onConfirm}
          disabled={!allFilled}
        >
          <Text style={styles.accuseBtnText}>🔎 Acusar</Text>
        </TouchableOpacity>
      </View>

      {/* Card picker modal */}
      <Modal
        visible={pickerOpen !== null}
        transparent
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.pickerBackdrop}
          onPress={() => setPickerOpen(null)}
          activeOpacity={1}
        >
          <View style={styles.pickerContent}>
            {pickerOpen && (
              <>
                <Text style={styles.pickerTitle}>Elegí una carta</Text>
                <FlatList
                  data={getPickableCards(pickerOpen)}
                  keyExtractor={item => item.name}
                  scrollEnabled
                  style={styles.pickerList}
                  renderItem={({ item }) => {
                    const isDiscarded = notebookMarks[item.name] === 'cross';
                    const slotKey = SLOTS.find(s => s.type === pickerOpen)?.key;

                    return (
                      <TouchableOpacity
                        style={[
                          styles.pickerItem,
                          isDiscarded && styles.pickerItemDiscarded
                        ]}
                        onPress={() => slotKey && handlePickCard(slotKey, item.name)}
                        disabled={isDiscarded}
                      >
                        <Text style={styles.pickerItemIcon}>
                          {CARD_TYPE_ICONS[item.type]}
                        </Text>
                        <Text
                          style={[
                            styles.pickerItemText,
                            isDiscarded && styles.pickerItemTextDiscarded
                          ]}
                        >
                          {item.name}
                        </Text>
                        <Text style={styles.pickerItemMark}>
                          {isDiscarded ? '❌' : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
                <TouchableOpacity
                  style={styles.pickerClose}
                  onPress={() => setPickerOpen(null)}
                >
                  <Text style={styles.pickerCloseText}>Cancelar</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 8,
    gap: 8
  },
  title: {
    color: theme.goldLight,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase'
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 6
  },
  slot: {
    flex: 1,
    minHeight: 70,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.border,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 4
  },
  slotFilled: {
    borderColor: theme.gold,
    borderStyle: 'solid',
    backgroundColor: 'transparent'
  },
  slotDiscarded: {
    opacity: 0.5
  },
  slotIcon: {
    fontSize: 18,
    marginBottom: 2
  },
  slotCardIcon: {
    fontSize: 14,
    marginBottom: 2
  },
  slotLabel: {
    color: theme.goldLight,
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center',
    textTransform: 'uppercase'
  },
  slotCardName: {
    color: theme.cream,
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center'
  },
  accuseBtn: {
    backgroundColor: theme.gold,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4
  },
  accuseBtnDisabled: {
    opacity: 0.4
  },
  accuseBtnText: {
    color: '#1a1a1a',
    fontWeight: '900',
    fontSize: 12
  },
  waitingContainer: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.border,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    minHeight: 70,
    justifyContent: 'center'
  },
  waitingText: {
    color: theme.muted,
    fontSize: 11,
    textAlign: 'center'
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end'
  },
  pickerContent: {
    backgroundColor: theme.mahoganyLight,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    maxHeight: '70%',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16
  },
  pickerTitle: {
    color: theme.goldLight,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
    textAlign: 'center'
  },
  pickerList: {
    maxHeight: 300,
    marginBottom: 12
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    gap: 10
  },
  pickerItemDiscarded: {
    opacity: 0.5
  },
  pickerItemIcon: {
    fontSize: 14,
    minWidth: 24
  },
  pickerItemText: {
    color: theme.cream,
    fontSize: 13,
    flex: 1
  },
  pickerItemTextDiscarded: {
    textDecorationLine: 'line-through',
    color: theme.muted
  },
  pickerItemMark: {
    fontSize: 14
  },
  pickerClose: {
    backgroundColor: 'rgba(201,168,76,0.1)',
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center'
  },
  pickerCloseText: {
    color: theme.goldLight,
    fontWeight: '800',
    fontSize: 12
  }
});
