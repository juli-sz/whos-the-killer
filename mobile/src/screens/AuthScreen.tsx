import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuthContext } from '../context/AuthProvider';
import { theme } from '../theme';

export function AuthScreen() {
  const { login, register, authError, isLoading } = useAuthContext();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    // No navegamos a mano: RootNavigator cambia de stack solo cuando
    // isAuthenticated pasa a true. Si el login falla, se queda aca con el error.
    if (mode === 'login') await login(username, password);
    else await register(username, password, displayName || username);
    setSubmitting(false);
  };

  const busy = submitting || isLoading;
  const canSubmit = Boolean(username && password) && !busy;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Who's the Killer? 🕵️</Text>
        <Text style={styles.subtitle}>
          {mode === 'login' ? 'Inicia sesión para investigar.' : 'Crea tu cuenta de detective.'}
        </Text>

        {authError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ {authError}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Usuario</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="detective_juli"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
        />

        {mode === 'register' ? (
          <>
            <Text style={styles.label}>Nombre de Detective</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Ej: Juli"
              placeholderTextColor={theme.muted}
              editable={!busy}
            />
          </>
        ) : null}

        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor={theme.muted}
          secureTextEntry
          editable={!busy}
        />

        <TouchableOpacity
          style={[styles.button, !canSubmit && styles.buttonDisabled]}
          onPress={submit}
          disabled={!canSubmit}
        >
          {busy ? (
            <ActivityIndicator color="#1a1a1a" />
          ) : (
            <Text style={styles.buttonText}>{mode === 'login' ? 'Entrar' : 'Crear Cuenta'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
          <Text style={styles.switchText}>
            {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Inicia sesión'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.mahogany, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: theme.mahoganyLight,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    padding: 24
  },
  title: { color: theme.goldLight, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  subtitle: { color: theme.muted, fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 20 },
  label: {
    color: 'rgba(201,168,76,0.7)',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 10
  },
  input: {
    backgroundColor: theme.inputBg,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    padding: 14,
    color: theme.cream,
    fontWeight: '700'
  },
  button: {
    backgroundColor: theme.gold,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 24
  },
  buttonDisabled: { backgroundColor: 'rgba(201,168,76,0.2)' },
  buttonText: {
    color: '#1a1a1a',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5
  },
  switchText: { color: theme.goldLight, textAlign: 'center', marginTop: 20, fontWeight: '700' },
  errorBox: {
    backgroundColor: 'rgba(176,32,32,0.15)',
    borderLeftWidth: 4,
    borderLeftColor: theme.danger,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8
  },
  errorText: { color: theme.dangerLight, fontWeight: '700', fontSize: 13 }
});
