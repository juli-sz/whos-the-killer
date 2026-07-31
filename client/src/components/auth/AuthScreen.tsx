import React, { useState } from 'react';

interface AuthScreenProps {
  authError: string;
  onLogin: (username: string, password: string) => Promise<boolean>;
  onRegister: (username: string, password: string, displayName: string) => Promise<boolean>;
}

const goldText = { color: 'var(--color-gold-light)' } as const;
const inputStyle = { background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(201,168,76,0.25)', color: 'var(--color-cream)' } as const;

export const AuthScreen: React.FC<AuthScreenProps> = ({ authError, onLogin, onRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (mode === 'login') {
      await onLogin(username, password);
    } else {
      await onRegister(username, password, displayName || username);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="table-screen felt-page-bg flex flex-col items-center justify-center p-6">
      <div
        className="max-w-md w-full p-8 rounded-3xl shadow-2xl"
        style={{ background: 'var(--color-mahogany-light)', border: '1px solid rgba(201,168,76,0.35)' }}
      >
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl font-black tracking-tight mb-2" style={goldText}>
            Who's the Killer? <span className="inline-block hover:rotate-12 transition-transform">🕵️‍♂️</span>
          </h1>
          <p className="text-sm" style={{ color: 'rgba(245,237,216,0.7)' }}>
            {mode === 'login' ? 'Inicia sesión para investigar.' : 'Crea tu cuenta de detective.'}
          </p>
        </div>

        {authError && (
          <div className="mb-6 p-4 rounded-xl" style={{ background: 'rgba(176,32,32,0.15)', borderLeft: '4px solid #b02020' }}>
            <div className="flex items-center gap-3">
              <span className="text-xl">⚠️</span>
              <p className="font-bold text-sm" style={{ color: '#f87171' }}>{authError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="font-display text-xs font-black uppercase tracking-widest ml-1" style={{ color: 'rgba(201,168,76,0.7)' }}>
              Usuario
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="detective_juli"
              className="w-full p-4 rounded-xl outline-none font-bold transition-all"
              style={inputStyle}
              maxLength={20}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="flex flex-col gap-2">
              <label className="font-display text-xs font-black uppercase tracking-widest ml-1" style={{ color: 'rgba(201,168,76,0.7)' }}>
                Nombre de Detective
              </label>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Ej: Juli"
                className="w-full p-4 rounded-xl outline-none font-bold transition-all"
                style={inputStyle}
                maxLength={20}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="font-display text-xs font-black uppercase tracking-widest ml-1" style={{ color: 'rgba(201,168,76,0.7)' }}>
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full p-4 rounded-xl outline-none font-bold transition-all"
              style={inputStyle}
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !username || !password}
            className="w-full py-4 rounded-xl font-display font-black uppercase tracking-widest transition-colors mt-2 disabled:cursor-not-allowed"
            style={
              isSubmitting || !username || !password
                ? { background: 'rgba(201,168,76,0.15)', color: 'rgba(245,237,216,0.4)' }
                : { background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#1a1a1a' }
            }
          >
            {mode === 'login' ? 'Entrar' : 'Crear Cuenta'}
          </button>
        </form>

        <div className="relative flex items-center py-6">
          <div className="flex-grow border-t" style={{ borderColor: 'rgba(201,168,76,0.2)' }}></div>
        </div>

        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="w-full text-center text-sm font-bold transition-colors"
          style={goldText}
        >
          {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Inicia sesión'}
        </button>
      </div>
    </div>
  );
};
