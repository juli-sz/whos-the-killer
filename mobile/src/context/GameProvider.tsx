// useGame se llama UNA sola vez (abre el socket) y se comparte por contexto.
// Solo se monta cuando ya hay sesion, porque necesita token + cuenta.
import React, { createContext, useContext, type ReactNode } from 'react';
import { useGame, type AuthUser, type UseGameReturn } from '@wtk/shared';
import { clientConfig, mobileStorage, playSound } from '../platform';

const GameContext = createContext<UseGameReturn | null>(null);

interface GameProviderProps {
  token: string;
  account: AuthUser;
  onAuthInvalid: () => void;
  children: ReactNode;
}

export function GameProvider({ token, account, onAuthInvalid, children }: GameProviderProps) {
  const game = useGame({
    token,
    account,
    config: clientConfig,
    storage: mobileStorage,
    onAuthInvalid,
    playSound
  });
  return <GameContext.Provider value={game}>{children}</GameContext.Provider>;
}

export function useGameContext(): UseGameReturn {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameContext debe usarse dentro de <GameProvider>');
  return ctx;
}
