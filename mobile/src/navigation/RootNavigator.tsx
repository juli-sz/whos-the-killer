import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AuthProvider, useAuthContext } from '../context/AuthProvider';
import { GameProvider, useGameContext } from '../context/GameProvider';
import { AuthScreen } from '../screens/AuthScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { LobbyScreen } from '../screens/LobbyScreen';
import { GameScreen } from '../screens/GameScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { theme } from '../theme';

const Stack = createNativeStackNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.mahogany,
    card: theme.mahoganyLight,
    text: theme.goldLight,
    border: theme.border,
    primary: theme.gold
  }
};

const screenOptions = {
  headerStyle: { backgroundColor: theme.mahoganyLight },
  headerTintColor: theme.goldLight,
  headerTitleStyle: { fontWeight: '900' as const },
  contentStyle: { backgroundColor: theme.mahogany }
};

function ProfileButton({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress}>
      <Text style={styles.headerBtn}>👤</Text>
    </TouchableOpacity>
  );
}

/**
 * Stacks para una sesion ya iniciada. Que pantalla se muestra depende del
 * ESTADO DEL SERVIDOR (currentRoom.status), no de navegacion imperativa: asi la
 * UI nunca queda desincronizada de la mesa real.
 */
function AuthenticatedStack() {
  const game = useGameContext();
  const status = game.currentRoom?.status;

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {status === 'playing' ? (
        <Stack.Screen name="Game" options={{ title: `Mesa ${game.currentRoom?.id ?? ''}` }}>
          {() => <GameScreen />}
        </Stack.Screen>
      ) : status === 'waiting' ? (
        <Stack.Screen name="Lobby" options={{ title: 'Sala de espera' }}>
          {() => <LobbyScreen />}
        </Stack.Screen>
      ) : (
        <Stack.Screen
          name="Home"
          options={({ navigation }) => ({
            title: "Who's the Killer?",
            headerRight: () => <ProfileButton onPress={() => navigation.navigate('Profile')} />
          })}
        >
          {() => <HomeScreen />}
        </Stack.Screen>
      )}

      <Stack.Screen name="Profile" options={{ title: 'Perfil' }}>
        {() => <ProfileScreen />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function Routes() {
  const auth = useAuthContext();

  const handleAuthInvalid = useCallback(() => {
    void auth.logout();
  }, [auth]);

  if (auth.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.gold} />
        <Text style={styles.loading}>Cargando…</Text>
      </View>
    );
  }

  if (!auth.token || !auth.user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Auth">{() => <AuthScreen />}</Stack.Screen>
      </Stack.Navigator>
    );
  }

  return (
    <GameProvider token={auth.token} account={auth.user} onAuthInvalid={handleAuthInvalid}>
      <AuthenticatedStack />
    </GameProvider>
  );
}

export function RootNavigator() {
  return (
    <AuthProvider>
      <NavigationContainer theme={navTheme}>
        <Routes />
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.mahogany },
  loading: {
    color: theme.goldLight,
    marginTop: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    fontSize: 12
  },
  headerBtn: { fontSize: 20, paddingHorizontal: 6 }
});
