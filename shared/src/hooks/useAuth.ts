// ─────────────────────────────────────────────────────────────────────────────
// Sesion del usuario: token, perfil, registro/login/logout y avatar.
// Origen: web/src/hooks/useAuth.ts.
//
// Cambios respecto del original (ver MIGRATION-AUDIT.md §4):
//   · `localStorage` (4 usos) → puerto `KeyValueStorage` inyectado
//   · el token se leia SINCRONICAMENTE en el useState inicial; con storage async
//     eso no se puede, asi que ahora hay un arranque explicito con `isLoading`
//   · `File` del DOM → `UploadableFile`
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, KeyValueStorage, UploadableFile } from '../types';
import { ApiError, type GameClient } from '../api/gameClient';
import { STORAGE_KEYS } from '../utils/constants';

export interface UseAuthOptions {
  client: GameClient;
  storage: KeyValueStorage;
}

export function useAuth({ client, storage }: UseAuthOptions) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Arranque: recupera el token guardado y lo valida contra /api/auth/me.
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const savedToken = await storage.getItem(STORAGE_KEYS.token);
        if (!savedToken) return;

        const { user: me } = await client.me(savedToken);
        if (cancelled) return;
        setToken(savedToken);
        setUser(me);
      } catch {
        // Token vencido o invalido: se descarta y se vuelve al login.
        if (!cancelled) await storage.removeItem(STORAGE_KEYS.token);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [client, storage]);

  const persistSession = useCallback(
    async (nextToken: string, nextUser: AuthUser) => {
      await storage.setItem(STORAGE_KEYS.token, nextToken);
      setToken(nextToken);
      setUser(nextUser);
    },
    [storage]
  );

  const register = useCallback(
    async (username: string, password: string, displayName: string) => {
      setAuthError('');
      try {
        const res = await client.register(username, password, displayName);
        await persistSession(res.token, res.user);
        return true;
      } catch (err) {
        setAuthError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta');
        return false;
      }
    },
    [client, persistSession]
  );

  const login = useCallback(
    async (username: string, password: string) => {
      setAuthError('');
      try {
        const res = await client.login(username, password);
        await persistSession(res.token, res.user);
        return true;
      } catch (err) {
        setAuthError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesion');
        return false;
      }
    },
    [client, persistSession]
  );

  const logout = useCallback(async () => {
    await storage.removeItem(STORAGE_KEYS.token);
    // La mesa guardada tambien se descarta: pertenece a la sesion anterior.
    await storage.removeItem(STORAGE_KEYS.roomId);
    setToken(null);
    setUser(null);
  }, [storage]);

  const uploadAvatar = useCallback(
    async (file: UploadableFile) => {
      if (!token) return;
      const { avatarUrl } = await client.uploadAvatar(token, file);
      setUser(prev => (prev ? { ...prev, avatarUrl } : prev));
      return avatarUrl;
    },
    [client, token]
  );

  return {
    token,
    user,
    isLoading,
    isAuthenticated: Boolean(token && user),
    authError,
    setAuthError,
    register,
    login,
    logout,
    uploadAvatar
  };
}

export type UseAuthReturn = ReturnType<typeof useAuth>;
