// useAuth se llama UNA sola vez y se comparte por contexto.
// (Si cada pantalla llamara useAuth() por su cuenta tendria su propio estado
// de sesion y no se enterarian entre ellas.)
import React, { createContext, useContext, type ReactNode } from 'react';
import { useAuth, type UseAuthReturn } from '@wtk/shared';
import { gameClient, mobileStorage } from '../platform';

const AuthContext = createContext<UseAuthReturn | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth({ client: gameClient, storage: mobileStorage });
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): UseAuthReturn {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext debe usarse dentro de <AuthProvider>');
  return ctx;
}
