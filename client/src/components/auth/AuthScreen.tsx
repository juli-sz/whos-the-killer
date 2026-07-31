import React, { useState } from 'react';

interface AuthScreenProps {
  authError: string;
  onLogin: (username: string, password: string) => Promise<boolean>;
  onRegister: (username: string, password: string, displayName: string) => Promise<boolean>;
}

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
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-2xl border border-slate-200">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">
            Who's the Killer? <span className="inline-block hover:rotate-12 transition-transform">🕵️‍♂️</span>
          </h1>
          <p className="text-slate-500 font-medium">
            {mode === 'login' ? 'Inicia sesión para investigar.' : 'Crea tu cuenta de detective.'}
          </p>
        </div>

        {authError && (
          <div className="mb-6 p-4 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl shadow-sm">
            <div className="flex items-center gap-3">
              <span className="text-rose-500 text-xl">⚠️</span>
              <p className="text-rose-700 font-bold text-sm">{authError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Usuario</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="detective_juli"
              className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-bold text-slate-800 transition-all shadow-inner"
              maxLength={20}
              required
            />
          </div>

          {mode === 'register' && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                Nombre de Detective
              </label>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Ej: Juli"
                className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-bold text-slate-800 transition-all shadow-inner"
                maxLength={20}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-bold text-slate-800 transition-all shadow-inner"
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !username || !password}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black rounded-xl shadow-md transition-colors uppercase tracking-widest mt-2"
          >
            {mode === 'login' ? 'Entrar' : 'Crear Cuenta'}
          </button>
        </form>

        <div className="relative flex items-center py-6">
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="w-full text-center text-sm font-bold text-sky-600 hover:text-sky-700 transition-colors"
        >
          {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Inicia sesión'}
        </button>
      </div>
    </div>
  );
};
