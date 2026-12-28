import React, { useId, useState } from 'react';
import {
  normalizeUsername,
  validateDisplayName,
  validatePassword,
  validateUsername
} from '@wtk/shared';

// Las reglas salen de @wtk/shared (las mismas que valida el server), asi que
// el usuario ve el error antes de mandar el request.
//
// Espaciado: escala de 8px (múltiplos de 4 solo para ajustes finos).
// Accesibilidad: objetivos táctiles de 44px+, foco visible por teclado,
// errores asociados al campo con aria-describedby y animaciones que respetan
// prefers-reduced-motion.

type Mode = 'login' | 'register';
type FieldKey = 'username' | 'password' | 'displayName';
type FieldErrors = Partial<Record<FieldKey, string>>;

interface AuthScreenProps {
  authError: string;
  onLogin: (username: string, password: string) => Promise<boolean>;
  onRegister: (username: string, password: string, displayName: string) => Promise<boolean>;
  onClearError: () => void;
}

function getErrors(mode: Mode, username: string, password: string, displayName: string): FieldErrors {
  if (mode === 'login') {
    const errors: FieldErrors = {};
    if (!username.trim()) errors.username = 'Escribí tu usuario';
    if (!password) errors.password = 'Escribí tu contraseña';
    return errors;
  }

  const errors: FieldErrors = {};
  const u = validateUsername(username);
  if (!u.valid) errors.username = u.error;
  const p = validatePassword(password);
  if (!p.valid) errors.password = p.error;
  // Si no se escribe nombre de detective, se usa el usuario.
  const d = validateDisplayName(displayName || normalizeUsername(username));
  if (!d.valid) errors.displayName = d.error;
  return errors;
}

/** Puntaje 0-3 para la barra de fuerza. Por debajo del mínimo queda en "Débil". */
function passwordStrength(password: string): number {
  if (!password) return 0;
  if (!validatePassword(password).valid) return 1;
  let score = 1;
  if (password.length >= 10) score++;
  if (/[A-Za-z]/.test(password) && /[^A-Za-z]/.test(password)) score++;
  return score;
}

const STRENGTH_LABEL = ['', 'Débil', 'Aceptable', 'Fuerte'] as const;
const STRENGTH_COLOR = ['', '#f87171', '#ffd60a', '#86efac'] as const;

const INPUT_CLASS =
  'h-12 w-full rounded-xl px-4 text-[15px] font-medium outline-none transition-shadow duration-200 motion-reduce:transition-none placeholder:text-[#8b82a3] focus:shadow-[0_0_0_3px_rgba(255,214,10,0.35)]';

const INPUT_STYLE = {
  background: 'rgba(0,0,0,0.35)',
  border: '1px solid rgba(255,214,10,0.3)',
  color: 'var(--color-cream)'
} as const;

const ERROR_TEXT = { color: '#fca5a5' } as const;
const HINT_TEXT = { color: 'rgba(248,245,255,0.75)' } as const;

interface FieldProps {
  label: string;
  htmlFor: string;
  hintId: string;
  errorId: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

const Field: React.FC<FieldProps> = ({ label, htmlFor, hintId, errorId, error, hint, children }) => (
  <div className="flex flex-col gap-2">
    <label htmlFor={htmlFor} className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--color-gold)' }}>
      {label}
    </label>
    {children}
    {error ? (
      <p id={errorId} role="alert" className="text-sm font-semibold" style={ERROR_TEXT}>
        {error}
      </p>
    ) : hint ? (
      <p id={hintId} className="text-sm" style={HINT_TEXT}>
        {hint}
      </p>
    ) : null}
  </div>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({ authError, onLogin, onRegister, onClearError }) => {
  const ids = useId();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errors = getErrors(mode, username, password, displayName);
  const shownErrors: FieldErrors = submitted ? errors : {};
  const strength = passwordStrength(password);

  const switchMode = (next: Mode) => {
    setMode(next);
    setSubmitted(false);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0 || isSubmitting) return;

    setIsSubmitting(true);
    const cleanUser = normalizeUsername(username);
    if (mode === 'login') {
      await onLogin(cleanUser, password);
    } else {
      await onRegister(cleanUser, password, displayName.trim() || cleanUser);
    }
    setIsSubmitting(false);
  };

  const isLogin = mode === 'login';

  return (
    <div className="table-screen felt-page-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-6">
      {/* Resplandor decorativo detrás de la tarjeta */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,214,10,0.22), transparent 70%)' }}
      />

      <main className="auth-rise relative w-full max-w-md">
        <div
          className="relative overflow-hidden rounded-3xl p-8 shadow-2xl"
          style={{
            background: 'linear-gradient(180deg, rgba(28,16,48,0.96) 0%, rgba(11,6,20,0.98) 100%)',
            border: '1px solid rgba(255,214,10,0.35)'
          }}
        >
          {/* Filete dorado superior */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1"
            style={{ background: 'linear-gradient(90deg, transparent, var(--color-gold), transparent)' }}
          />

          <header className="mb-8 flex flex-col items-center text-center">
            <div
              aria-hidden
              className="mb-6 flex h-16 w-16 items-center justify-center rounded-full text-3xl"
              style={{
                background: 'radial-gradient(circle, rgba(255,214,10,0.3), rgba(0,0,0,0.4))',
                border: '1px solid rgba(255,214,10,0.6)',
                boxShadow: '0 0 24px rgba(255,214,10,0.3)'
              }}
            >
              🔍
            </div>
            <h1 className="font-display text-4xl uppercase leading-none tracking-wide sm:text-5xl" style={{ color: 'var(--color-gold-light)' }}>
              Who's the Killer?
            </h1>
            <p className="mt-4 text-[15px]" style={HINT_TEXT}>
              {isLogin ? 'Inicia sesión para seguir investigando.' : 'Creá tu cuenta de detective y entrá a la mesa.'}
            </p>
          </header>

          {authError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl p-4"
              style={{ background: 'rgba(176,32,32,0.2)', borderLeft: '4px solid #f87171' }}
            >
              <span aria-hidden className="text-lg leading-6">⚠️</span>
              <p className="text-sm font-semibold" style={ERROR_TEXT}>{authError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
            <Field
              label="Usuario"
              htmlFor={`${ids}-user`}
              hintId={`${ids}-user-hint`}
              errorId={`${ids}-user-error`}
              error={shownErrors.username}
              hint={isLogin ? undefined : 'Solo minúsculas, números y _ (3 a 20)'}
            >
              <input
                id={`${ids}-user`}
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="detective_juli"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={20}
                className={INPUT_CLASS}
                style={INPUT_STYLE}
                aria-invalid={Boolean(shownErrors.username)}
                aria-describedby={shownErrors.username ? `${ids}-user-error` : isLogin ? undefined : `${ids}-user-hint`}
              />
            </Field>

            {!isLogin && (
              <Field
                label="Nombre de detective"
                htmlFor={`${ids}-name`}
                hintId={`${ids}-name-hint`}
                errorId={`${ids}-name-error`}
                error={shownErrors.displayName}
                hint="Cómo te ven los demás en la mesa. Si lo dejás vacío, usamos tu usuario."
              >
                <input
                  id={`${ids}-name`}
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Ej: Juli"
                  maxLength={20}
                  className={INPUT_CLASS}
                  style={INPUT_STYLE}
                  aria-invalid={Boolean(shownErrors.displayName)}
                  aria-describedby={shownErrors.displayName ? `${ids}-name-error` : `${ids}-name-hint`}
                />
              </Field>
            )}

            <Field
              label="Contraseña"
              htmlFor={`${ids}-pass`}
              hintId={`${ids}-pass-hint`}
              errorId={`${ids}-pass-error`}
              error={shownErrors.password}
            >
              <div className="relative">
                <input
                  id={`${ids}-pass`}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  className={`${INPUT_CLASS} pr-24`}
                  style={INPUT_STYLE}
                  aria-invalid={Boolean(shownErrors.password)}
                  aria-describedby={shownErrors.password ? `${ids}-pass-error` : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg px-3 text-xs font-bold uppercase tracking-wider transition-colors hover:bg-[rgba(255,214,10,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0]"
                  style={{ color: 'var(--color-gold-light)' }}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>

              {!isLogin && password && (
                <div className="flex items-center gap-4" aria-live="polite">
                  <div className="flex flex-1 gap-2" role="meter" aria-label="Fuerza de la contraseña" aria-valuemin={0} aria-valuemax={3} aria-valuenow={strength}>
                    {[1, 2, 3].map(level => (
                      <span
                        key={level}
                        className="h-2 flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none"
                        style={{ background: level <= strength ? STRENGTH_COLOR[strength] : 'rgba(255,255,255,0.12)' }}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-semibold" style={{ color: STRENGTH_COLOR[strength] }}>
                    {STRENGTH_LABEL[strength]}
                  </span>
                </div>
              )}
            </Field>

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl font-display text-base uppercase tracking-[0.12em] transition-[box-shadow,filter] duration-200 motion-reduce:transition-none hover:brightness-110 hover:shadow-[0_0_28px_rgba(255,214,10,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614] disabled:cursor-wait disabled:opacity-70"
              style={{ background: 'linear-gradient(135deg, var(--color-gold), var(--color-gold-dim))', color: '#0b0614' }}
            >
              {isSubmitting ? 'Un momento…' : isLogin ? 'Entrar a la mesa' : 'Crear mi cuenta'}
            </button>
          </form>

          <footer className="mt-8 text-center text-[15px]" style={HINT_TEXT}>
            {isLogin ? '¿Primera vez acá? ' : '¿Ya tenés cuenta? '}
            <button
              type="button"
              onClick={() => switchMode(isLogin ? 'register' : 'login')}
              className="rounded font-bold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0]"
              style={{ color: 'var(--color-gold-light)' }}
            >
              {isLogin ? 'Registrate' : 'Inicia sesión'}
            </button>
          </footer>
        </div>
      </main>
    </div>
  );
};
