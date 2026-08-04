import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { avatarColorFor, initialsFor } from '@wtk/shared';
import { useAuthContext } from '../context/AuthProvider';
import { theme } from '../theme';

export function ProfileScreen() {
  const { user, logout } = useAuthContext();

  if (!user) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {/* Mismo hash de color que la web, asi el jugador se ve igual en ambas. */}
        <View style={[styles.avatar, { backgroundColor: avatarColorFor(user.displayName) }]}>
          <Text style={styles.avatarText}>{initialsFor(user.displayName)}</Text>
        </View>

        <Text style={styles.name}>{user.displayName}</Text>
        <Text style={styles.username}>@{user.username}</Text>

        <TouchableOpacity style={styles.logout} onPress={() => void logout()}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Nota: subir foto de perfil necesita expo-image-picker; el puerto
          UploadableFile de shared ya lo soporta ({ uri, name, type }). */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.mahogany, padding: 20, justifyContent: 'center' },
  card: {
    backgroundColor: theme.mahoganyLight,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center'
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff'
  },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 28 },
  name: { color: theme.cream, fontSize: 20, fontWeight: '900', marginTop: 14 },
  username: { color: theme.muted, fontSize: 13, marginTop: 4 },
  logout: {
    backgroundColor: 'rgba(176,32,32,0.2)',
    borderWidth: 1,
    borderColor: theme.danger,
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 13,
    marginTop: 26
  },
  logoutText: { color: theme.dangerLight, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1 }
});
