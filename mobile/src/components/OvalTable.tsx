import React, { useState } from 'react';
import { View, StyleSheet, Text, type LayoutChangeEvent } from 'react-native';
import type { AccusationStarted, Player } from '@wtk/shared';
import { theme } from '../theme';
import { PlayerSeat, SEAT_WIDTH, SEAT_HEIGHT } from './PlayerSeat';
import { TurnTimer } from './TurnTimer';

interface OvalTableProps {
  players: Player[];
  turnIndex: number;
  myId: string;
  activeAccusation: AccusationStarted | null;
  turnRemainingMs: number;
  turnDurationMs: number;
  currentPlayerName: string;
}

export function OvalTable({
  players,
  turnIndex,
  myId,
  activeAccusation,
  turnRemainingMs,
  turnDurationMs,
  currentPlayerName
}: OvalTableProps) {
  // El tamano sale del contenedor real, no de la ventana: la mesa comparte el
  // ancho con el sidebar y el alto con la mano y los slots, asi que medir la
  // ventana la hacia desbordar y quedar recortada.
  const [box, setBox] = useState({ width: 0, height: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev =>
      prev.width === width && prev.height === height ? prev : { width, height }
    );
  };

  const total = players.length || 1;

  // Radios independientes -> elipse, para aprovechar el alto y el ancho reales.
  // Se descuenta medio asiento para que ninguno quede cortado por el borde.
  const radiusX = Math.max(0, box.width / 2 - SEAT_WIDTH / 2);
  const radiusY = Math.max(0, box.height / 2 - SEAT_HEIGHT / 2);

  // El fieltro central queda dentro de la orbita de los asientos.
  const feltW = Math.max(0, radiusX * 2 - SEAT_WIDTH * 0.9);
  const feltH = Math.max(0, radiusY * 2 - SEAT_HEIGHT * 0.9);
  const ready = box.width > 0 && box.height > 0;

  return (
    <View style={styles.container} onLayout={onLayout}>
      {ready && (
        <>
          {/* Fieltro central: cronometro + turno actual */}
          <View
            style={[
              styles.felt,
              {
                width: feltW,
                height: feltH,
                borderRadius: Math.max(feltW, feltH) / 2,
                left: (box.width - feltW) / 2,
                top: (box.height - feltH) / 2
              }
            ]}
          >
            <TurnTimer
              remainingMs={turnRemainingMs}
              totalMs={turnDurationMs}
              size={Math.max(28, Math.min(56, feltH * 0.42))}
            />
            <Text style={styles.turnLabel} numberOfLines={1}>
              Turno de
            </Text>
            <Text style={styles.turnName} numberOfLines={1}>
              {currentPlayerName}
            </Text>
          </View>

          {/* Asientos repartidos sobre la elipse */}
          {players.map((player, i) => {
            const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
            const x = box.width / 2 + radiusX * Math.cos(angle);
            const y = box.height / 2 + radiusY * Math.sin(angle);

            return (
              <PlayerSeat
                key={player.id}
                player={player}
                isCurrentTurn={i === turnIndex}
                isMe={player.id === myId}
                accusation={
                  activeAccusation?.accuserId === player.id ? activeAccusation : null
                }
                position={{ x, y }}
              />
            );
          })}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignSelf: 'stretch',
    position: 'relative'
  },
  felt: {
    position: 'absolute',
    backgroundColor: theme.felt,
    borderWidth: 3,
    borderColor: theme.goldLight,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 2
  },
  turnLabel: {
    color: theme.goldLight,
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  turnName: {
    color: theme.cream,
    fontSize: 12,
    fontWeight: '800'
  }
});
