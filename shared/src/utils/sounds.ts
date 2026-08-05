// ─────────────────────────────────────────────────────────────────────────────
// Contrato de sonido. shared/ define QUE se reproduce; cada app define COMO.
//   web    → new Audio('/sounds/turn-start.mp3').play()
//   mobile → expo-av
// Origen: web/src/utils/sounds.ts (que ya era un stub a proposito).
// ─────────────────────────────────────────────────────────────────────────────

import type { SoundName, SoundPlayer } from '../types';

/** Momentos del juego que disparan un sonido. */
export const SOUND_NAMES: readonly SoundName[] = [
  'turnStart',
  'cardFlip',
  'accusation',
  'roleReveal',
  'timerWarning'
] as const;

/** Player por defecto: no hace nada. Se usa cuando la app no inyecta uno. */
export const noopSoundPlayer: SoundPlayer = () => {};

/**
 * Envuelve un player para que un error de audio nunca rompa el juego.
 * (Los navegadores rechazan `play()` sin interaccion previa del usuario.)
 */
export function safeSoundPlayer(player: SoundPlayer | undefined): SoundPlayer {
  if (!player) return noopSoundPlayer;
  return name => {
    try {
      player(name);
    } catch {
      // El audio es decorativo: si falla, se ignora.
    }
  };
}
