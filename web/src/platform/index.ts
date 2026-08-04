// ─────────────────────────────────────────────────────────────────────────────
// Implementaciones web de los puertos que define @wtk/shared.
// shared/ nunca toca APIs del navegador; aca se las inyectamos.
//   · ClientConfig    ← import.meta.env de Vite
//   · KeyValueStorage ← localStorage (envuelto en promesas)
//   · SoundPlayer     ← Web Audio / <audio>  (hoy sigue siendo un stub)
// ─────────────────────────────────────────────────────────────────────────────

import {
  createGameClient,
  type ClientConfig,
  type KeyValueStorage,
  type SoundName,
  type SoundPlayer
} from '@wtk/shared';

// ── Config ───────────────────────────────────────────────────────────────────

const explicitApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const explicitSocketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;

function resolveBaseUrl(): string {
  if (explicitApiUrl) return explicitApiUrl;
  if (explicitSocketUrl) return explicitSocketUrl;
  if (import.meta.env.DEV) return 'http://localhost:3002';
  // En produccion el backend sirve el front, asi que es el mismo origen.
  return window.location.origin;
}

export const clientConfig: ClientConfig = { baseUrl: resolveBaseUrl() };

// ── Cliente HTTP ─────────────────────────────────────────────────────────────
// Singleton: `useAuth` lo tiene en las deps de un efecto, asi que la referencia
// tiene que ser estable entre renders.
export const gameClient = createGameClient(clientConfig);

// ── Storage ──────────────────────────────────────────────────────────────────

export const webStorage: KeyValueStorage = {
  async getItem(key) {
    return localStorage.getItem(key);
  },
  async setItem(key, value) {
    localStorage.setItem(key, value);
  },
  async removeItem(key) {
    localStorage.removeItem(key);
  }
};

// ── Sonido ───────────────────────────────────────────────────────────────────

/**
 * Todavia no hay archivos de audio: se mantiene como stub, igual que antes.
 * Para activarlo, reemplazar el cuerpo por algo como:
 *   new Audio(`/sounds/${name}.mp3`).play()
 */
export const playSound: SoundPlayer = (_name: SoundName) => {};
