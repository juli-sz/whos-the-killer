// ─────────────────────────────────────────────────────────────────────────────
// Implementaciones mobile de los puertos de @wtk/shared.
// Espejo de web/src/platform/index.ts, pero con APIs de React Native.
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  createGameClient,
  type ClientConfig,
  type KeyValueStorage,
  type SoundName,
  type SoundPlayer
} from '@wtk/shared';

// ── Config ───────────────────────────────────────────────────────────────────
//
// OJO: en un dispositivo/emulador "localhost" es el propio telefono, NO tu PC.
// Hay que apuntar a la IP de la maquina en la LAN. Expo ya conoce la IP del
// dev server, asi que la reusamos y solo cambiamos el puerto al del backend.

const BACKEND_PORT = 3002;

function resolveBaseUrl(): string {
  // 1) Override explicito, util para apuntar a un backend desplegado.
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv;

  // 2) Target web (`expo start --web`): el navegador ya esta en el host correcto.
  //    Aca hostUri suele venir undefined, asi que hay que mirar la URL.
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:${BACKEND_PORT}`;
  }

  // 3) Dispositivo real / Expo Go: hostUri es "192.168.0.12:8081", o sea la IP
  //    de la PC en la LAN. "localhost" en un telefono es el telefono mismo.
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${BACKEND_PORT}`;

  // 4) Ultimo recurso: el emulador de Android ve al host como 10.0.2.2.
  return `http://10.0.2.2:${BACKEND_PORT}`;
}

export const clientConfig: ClientConfig = { baseUrl: resolveBaseUrl() };

// ── Cliente HTTP (singleton: useAuth lo tiene en deps de un efecto) ──────────
export const gameClient = createGameClient(clientConfig);

// ── Storage ──────────────────────────────────────────────────────────────────
export const mobileStorage: KeyValueStorage = {
  getItem: key => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: key => AsyncStorage.removeItem(key)
};

// ── Sonido ───────────────────────────────────────────────────────────────────
/** Stub, igual que en web. Para activarlo: expo-av / expo-audio. */
export const playSound: SoundPlayer = (_name: SoundName) => {};
