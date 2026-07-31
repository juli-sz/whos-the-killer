import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../../../shared/types';
import { registerRequest, loginRequest, meRequest, uploadAvatarRequest, ApiError } from '../api';

const TOKEN_KEY = 'whoIsTheKillerToken';

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    meRequest(token)
      .then(({ user }) => {
        if (!cancelled) setUser(user);
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          localStorage.removeItem(TOKEN_KEY);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const persistSession = (nextToken: string, nextUser: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const register = useCallback(async (username: string, password: string, displayName: string) => {
    setAuthError('');
    try {
      const { token, user } = await registerRequest(username, password, displayName);
      persistSession(token, user);
      return true;
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta');
      return false;
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setAuthError('');
    try {
      const { token, user } = await loginRequest(username, password);
      persistSession(token, user);
      return true;
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión');
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!token) return;
      const { avatarUrl } = await uploadAvatarRequest(token, file);
      setUser(prev => (prev ? { ...prev, avatarUrl } : prev));
    },
    [token]
  );

  return { token, user, isLoading, authError, setAuthError, register, login, logout, uploadAvatar };
}
