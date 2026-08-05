# @wtk/shared

Logica reutilizable de **Who's the Killer?** compartida entre web, mobile y server.
Creado a partir de [`../MIGRATION-AUDIT.md`](../MIGRATION-AUDIT.md).

## Reglas del paquete

1. **Sin estilos.** Ni CSS, ni clases de Tailwind, ni `className`.
2. **Sin APIs de una sola plataforma.** Nada de `localStorage`, `document`, `window`,
   `import.meta.env` ni tipos `HTML*Element`. Se inyectan por *puertos*.
3. **React solo en `hooks/`.** `types/`, `gameEngine/`, `api/` y `utils/` son TS puro.

Las reglas 1 y 2 se verifican automaticamente:

```bash
npm run type-check              # tsc --noEmit
npm run check-platform-purity   # falla si aparece una API prohibida
```

## Estructura

```
src/
├─ gameEngine/gameRules.ts   reglas puras (mezclar, sobre, reparto, desmentidas)
├─ types/index.ts            tipos de dominio + puertos de plataforma
├─ api/gameClient.ts         cliente REST (fetch), config inyectada
├─ hooks/
│  ├─ useGame.ts             socket + estado de mesa/turnos/acusaciones/chat
│  ├─ useAuth.ts             sesion, login/registro, avatar
│  └─ useDetectiveNotebook.ts marcas + persistencia + auto-tachado
├─ utils/
│  ├─ validators.ts          reglas de validacion (espejo del server)
│  ├─ formatters.ts          texto para la UI (strings, nunca JSX)
│  ├─ helpers.ts             puros: avatares, geometria de mesa, consultas
│  ├─ constants.ts           tiempos, limites, claves de storage, paleta
│  └─ sounds.ts              contrato de sonido
└─ index.ts                  barrel: unico punto de entrada
```

## Puertos de plataforma

`shared/` define interfaces; cada app provee la implementacion.

| Puerto | Web | Mobile (Expo) |
|---|---|---|
| `KeyValueStorage` | `localStorage` envuelto en promesas | `expo-secure-store` (token) / `AsyncStorage` |
| `UploadableFile` | `File` de `<input type="file">` | `{ uri, name, type }` de `expo-image-picker` |
| `SoundPlayer` | `new Audio(...).play()` | `expo-av` |
| `ClientConfig` | `import.meta.env.VITE_API_URL` | `Constants.expoConfig.extra.apiUrl` |

### Adaptador de storage para web

```ts
import type { KeyValueStorage } from '@wtk/shared';

export const webStorage: KeyValueStorage = {
  getItem: async key => localStorage.getItem(key),
  setItem: async (key, value) => { localStorage.setItem(key, value); },
  removeItem: async key => { localStorage.removeItem(key); }
};
```

### Adaptador de storage para mobile

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStorage } from '@wtk/shared';

export const mobileStorage: KeyValueStorage = {
  getItem: key => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: key => AsyncStorage.removeItem(key)
};
```

## Uso

```ts
import { createGameClient, useAuth, useGame } from '@wtk/shared';

const client = createGameClient({ baseUrl: 'http://localhost:3002' });

function App() {
  const auth = useAuth({ client, storage: webStorage });
  if (auth.isLoading) return <Loading />;
  if (!auth.token || !auth.user) return <AuthScreen {...auth} />;

  return <Game token={auth.token} user={auth.user} />;
}

function Game({ token, user }) {
  const game = useGame({
    token,
    account: user,
    config: { baseUrl: client.baseUrl },
    storage: webStorage,
    onAuthInvalid: auth.logout,
    playSound
  });
  // ...
}
```

## Estado de la integracion

| Consumidor | Estado |
|---|---|
| `shared/` | ✅ type-check limpio, purity check limpio, 40 asserts de runtime OK |
| `server/` | ⚠️ sigue con su propio `types.ts` y su `game.ts`; puede pasar a usar `gameEngine/` |
| `web/` | ✅ consume `@wtk/shared`; sus duplicados se borraron (Fase 3) |
| `mobile/` | ✅ consume `@wtk/shared` (Expo SDK 57) |

> Ya **no hay duplicados**: `useAuth`, `useGame`, `useDetectiveNotebook` y `createGameClient`
> viven solo acá, y las dos apps los consumen. Lo unico propio de cada plataforma son los
> adaptadores de puertos (`web/src/platform/`, `mobile/src/platform/`) y la UI.

## Consumir desde el server

El server usa `moduleResolution: nodenext`, que exige extension en los imports relativos,
mientras que este paquete usa `bundler` (sin extension) para Vite y Metro. Para que el server
importe `gameEngine/` hay que resolver eso primero: o pasar el server a `bundler`, o publicar
`shared` con un paso de build. No es bloqueante para web/mobile.
