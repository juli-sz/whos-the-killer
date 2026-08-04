# Who's the Killer?

Juego de deduccion multijugador (estilo Cluedo) en tiempo real.

## Estructura

```
whos-the-killer/
├─ web/       Web app — React 19 + Vite 8 + Tailwind v4
├─ mobile/    App movil — Expo SDK 57 + React Native 0.86
├─ server/    Express + Socket.io + SQLite (autoridad del juego)
└─ shared/    @wtk/shared — logica reutilizable (web + mobile)
```

| Doc | Contenido |
|---|---|
| [`MIGRATION-AUDIT.md`](./MIGRATION-AUDIT.md) | Auditoria: que es portable y que no |
| [`shared/README.md`](./shared/README.md) | API de `@wtk/shared` y puertos de plataforma |

## Como correr

```bash
# terminal 1 — backend en :3002
npm run dev --prefix server

# terminal 2 — web en :5173
npm run dev -w web
```

La web se sirve en `http://localhost:5173`. El backend **no** sirve el front en dev:
`http://localhost:3002` solo expone `/api/*` y `/uploads/*`.

Scripts de la raiz:

```bash
npm install            # instala web + mobile + shared y crea el symlink @wtk/shared
npm run type-check     # tsc en shared, web y mobile
npm run check-purity   # verifica que shared/ no use APIs de plataforma
npm run build          # build de web + server
npm run dev:mobile     # expo start
```

---

# Workspaces y resolucion de `@wtk/shared`

## Como esta cableado

```
package.json (raiz)          workspaces: ["web", "shared", "mobile"]
├─ shared/package.json       name: "@wtk/shared"  ·  exports: "./src/index.ts"
├─ web/package.json          dependencies: { "@wtk/shared": "*" }
├─ mobile/package.json       dependencies: { "@wtk/shared": "*" }
└─ node_modules/@wtk/shared  → symlink a ../../shared   (lo crea npm)
```

`npm install` en la raiz crea el symlink. A partir de ahi **cualquier** herramienta que use
resolucion de Node encuentra el paquete sin configuracion extra:

```ts
import { createIdGenerator, useGame, shuffleDeck } from '@wtk/shared';
```

| Herramienta | Como lo resuelve | Config extra |
|---|---|---|
| `tsc` | `node_modules/@wtk/shared` + campos `exports` / `types` | **ninguna** |
| Vite | sigue el symlink; el `.ts` queda fuera de `node_modules`, asi que lo transpila | **ninguna** |
| Metro (mobile) | igual, pero necesita `watchFolders` apuntando a la raiz del monorepo | `metro.config.js` |

**No hay `paths` en ningun tsconfig ni `resolve.alias` en Vite** — a proposito. Un alias seria
un segundo mecanismo de resolucion que hay que mantener en sincronia en tres lugares
(tsconfig + Vite + Metro) y que solo existiria para renombrar lo que el symlink ya resuelve.

## Detalles que importan

- **El nombre del paquete es `@wtk/shared`, no `@shared`.** `@shared` es un nombre invalido
  para npm (los scoped names necesitan `@scope/nombre`): `npm install` corta con
  `EINVALIDPACKAGENAME`.
- **La dependencia se declara `"*"`, no `"workspace:*"`.** El protocolo `workspace:` es de
  pnpm/yarn; npm 11 responde `EUNSUPPORTEDPROTOCOL`. Con `"*"` npm lo linkea igual.
- **Hay un solo lockfile, en la raiz.** Los lockfiles por paquete se borraron: con workspaces
  npm mantiene uno solo. Por eso el workflow de Pages ahora corre `npm ci` en la raiz y
  `npm run build -w web` (antes corria `npm ci` dentro de la carpeta de la web, que ya no
  tiene lockfile propio).
- **`server/` no es workspace.** Queda con su propio `node_modules` y lockfile porque
  `better-sqlite3` es un modulo nativo y el hoisting puede romper el binario precompilado.
  El server no importa nada de `shared/` todavia (nota de `nodenext` en `shared/README.md`).
- **`mobile/` si es workspace**, y necesita ademas `mobile/metro.config.js` (ver mas abajo).

---

# Fase 3 completada: la web consume `@wtk/shared`

Los duplicados **ya no existen**. Se borraron de la web:

| Borrado | Reemplazado por |
|---|---|
| `web/src/api.ts` | `createGameClient()` de `@wtk/shared` |
| `web/src/hooks/useAuth.ts` | `useAuth()` de `@wtk/shared` |
| `web/src/hooks/useGameSocket.ts` | `useGame()` de `@wtk/shared` |
| `web/src/utils/sounds.ts` | puerto `SoundPlayer` |
| `web/src/utils/idGenerator.ts` | `createIdGenerator()` de `@wtk/shared` |
| `shared/types.ts` (shim) | `@wtk/shared` directo |
| logica de libreta dentro de `GameBoard.tsx` | `useDetectiveNotebook()` de `@wtk/shared` |

Ahora **web y mobile comparten exactamente la misma logica de juego**. La UI es lo unico
propio de cada plataforma.

## Puertos de plataforma

`shared/` no toca APIs de ningun entorno; cada app inyecta su implementacion.

| Puerto | web (`web/src/platform/`) | mobile (`mobile/src/platform/`) |
|---|---|---|
| `ClientConfig` | `import.meta.env` de Vite | `Constants.expoConfig.hostUri` / `EXPO_PUBLIC_API_URL` |
| `KeyValueStorage` | `localStorage` en promesas | `@react-native-async-storage/async-storage` |
| `SoundPlayer` | stub (para `new Audio()`) | stub (para `expo-av`) |

El scroll del chat **no** esta en shared: es del DOM. Cada plataforma lo resuelve
(`scrollIntoView` en web, `FlatList` en mobile).

---

# Mobile (Expo)

```bash
npm run dev:mobile      # expo start  (Expo Go / emulador)
npm run dev:mobile -- --web   # correr la app RN en el navegador
cd mobile && npx tsc --noEmit
```

## Pantallas

| Pantalla | Que hace |
|---|---|
| `AuthScreen` | login / registro |
| `HomeScreen` | crear mesa o entrar con codigo |
| `LobbyScreen` | sala de espera, bots, iniciar |
| `GameScreen` | turno + cronometro, mano, acusacion, libreta, modales |
| `ProfileScreen` | perfil y cerrar sesion |

Notas de diseno:

- **`useAuth` y `useGame` se llaman UNA vez** y se comparten por contexto
  (`AuthProvider` / `GameProvider`). Si cada pantalla los llamara por su cuenta tendria su
  propio socket y su propia sesion.
- **La navegacion la manda el estado del servidor**, no `navigation.replace()`: que pantalla
  se ve depende de `currentRoom.status`. Asi la UI no puede quedar desincronizada de la mesa.
- **No hay listado de mesas publicas** porque el juego no tiene ese endpoint: se entra por
  codigo de 4 caracteres.

## `metro.config.js`: por que es necesario

1. `watchFolders` → Metro ve `shared/` fuera de `mobile/`.
2. `nodeModulesPaths` → resuelve paquetes hoisteados en la raiz.
3. `extraNodeModules` para `react` / `react-native` → **una sola instancia de React**.
   npm deja `react@19.2.3` en `mobile/node_modules` (Expo lo pinea exacto) y otra version en
   la raiz. Como `@wtk/shared` declara react como peer *opcional*, sus hooks resolverian el
   React de la raiz mientras la app usa el de mobile → `Invalid hook call`.

## Backend desde el telefono

`localhost` en un dispositivo es el dispositivo, no tu PC. `mobile/src/platform` resuelve la
IP de la LAN desde `hostUri` de Expo (por eso Expo Go funciona sin configurar nada).

Estado verificado de esta maquina:

| Chequeo | Resultado |
|---|---|
| IP de LAN (Wi-Fi) | `192.168.100.37` — ya puesta en `eas.json` |
| Backend escuchando | `0.0.0.0:3002` (todas las interfaces, no solo localhost) |
| `GET http://192.168.100.37:3002/api/health` | responde `ok` |
| Perfil de red del Wi-Fi | `Public` |
| Regla de firewall de entrada para Node | existe, perfil `Public` → **coincide** |

- El backend acepta `http://localhost:8081` en CORS (Expo en target web).
- La IP es DHCP: si cambia, hay que actualizar `eas.json` y recompilar el APK.
- Android bloquea HTTP en claro en release; para `http://` hay que habilitar
  `usesCleartextTraffic` (o usar HTTPS).

---

# APK: lo que falta

El proyecto esta listo para compilar, pero **el build no se pudo ejecutar acá**:

| Requisito | Estado |
|---|---|
| `eas.json` | ✅ creado (perfiles `development` / `preview` / `production`) |
| `app.json` con `android.package` | ✅ `com.julisz.whosthekiller` |
| Bundle de Metro para Android | ✅ verificado (878 modulos, 2 MB `.hbc`) |
| Cuenta de Expo | ⛔ hace falta login interactivo |
| JDK / Android SDK / Gradle | ⛔ no instalados en esta maquina |
| emulador / `adb` | ⛔ no instalados |

Para sacar el APK:

```bash
npm install -g eas-cli
cd mobile
eas login                                   # tu cuenta de Expo
eas build --platform android --profile preview
```

EAS compila en la nube (no necesita Android SDK local) y al terminar da un link de descarga.
Antes de compilar, poner la IP real de tu backend en `eas.json` → `preview.env.EXPO_PUBLIC_API_URL`,
porque un APK instalado en el telefono no puede ver `localhost`.

Alternativa 100% local (requiere instalar Android Studio + JDK 17):

```bash
cd mobile
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

---

## Estado de la migracion

| Fase | Estado |
|---|---|
| 1 — Auditoria | ✅ `MIGRATION-AUDIT.md` |
| 2 — Crear `shared/` | ✅ type-check + purity + 40 asserts de runtime |
| 2.5 — `isLoading` en la web | ✅ ya estaba |
| 2.6 — 2 defectos de la web | ✅ colision de ids + `logout` sin limpiar `roomId` |
| 2.7 — Workspaces + `@wtk/shared` | ✅ symlink, un solo lockfile, CI arreglada |
| 2.8 — `client/` → `web/` | ✅ con `git mv` (historial preservado) |
| 3 — Repuntar la web a shared | ✅ duplicados borrados, juego verificado en el browser |
| 4 — Scaffold mobile (Expo SDK 57) | ✅ 5 pantallas, corre y juega contra el backend real |
| 5 — APK | ⛔ bloqueado: necesita cuenta de Expo o Android SDK local |
| 6 — Proximo | integrar chat + avatar (expo-image-picker) en mobile |
