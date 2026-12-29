# Who's the Killer? — contexto del proyecto

> Este archivo lo lee Claude Code al empezar cada sesion. Es el punto de entrada:
> si algo de acá quedó desactualizado, corregilo en el mismo commit que lo cambia.

Juego de deducción multijugador en tiempo real (estilo Cluedo, temática de viajes).
La UI y los mensajes del juego están **en español**; el código y los commits también.

---

## 1. Arquitectura

Monorepo con **npm workspaces** (`web`, `shared`, `mobile`). `server/` **no** es workspace.

```
whos-the-killer/
├─ web/      React 19 + Vite 8 + Tailwind v4      (workspace)
├─ mobile/   Expo SDK 57 + React Native 0.86      (workspace)
├─ shared/   @wtk/shared — lógica compartida      (workspace)
├─ server/   Express + Socket.io + SQLite         (NO workspace)
└─ node_modules/@wtk/shared → symlink a ../shared (lo crea npm)
```

**Regla central: el juego es server-authoritative.** Todas las reglas (repartir, turnos,
resolver acusaciones, elegir quién desmiente, detectar victoria) viven en
`server/socketHandlers.ts`. Los clientes son vistas sobre eventos de socket. **Nunca**
resuelvas una acusación en el cliente: implicaría mandarle el sobre y las cartas ajenas.

### Por qué `server/` no es workspace
`better-sqlite3` es un módulo nativo; el hoisting de npm puede romper el binario
precompilado. Tiene su propio `node_modules` y su propio lockfile.

---

## 2. Cómo correr

```bash
npm install                 # raíz: instala los 3 workspaces + symlink @wtk/shared
npm run dev:server          # backend  → :3002
npm run dev:web             # web      → :5173
npm run dev:mobile          # Expo     → :8081
npm run type-check          # tsc en shared + web + mobile
npm run check-purity        # verifica que shared/ no use APIs de plataforma
npm run build               # build de web + server
```

`server/` se maneja con `--prefix server` (no con `-w`) porque no es workspace.

**Cuenta de prueba:** `juli_test` / `password123` (en la SQLite local).

---

## 3. `@wtk/shared` — el paquete compartido

Web y mobile comparten **toda** la lógica de juego. Lo único propio de cada plataforma
es la UI y los adaptadores de puertos.

```
shared/src/
├─ types/index.ts          tipos de dominio + puertos de plataforma
├─ gameEngine/gameRules.ts reglas puras (shuffle, sobre, reparto, desmentidas)
├─ api/gameClient.ts       createGameClient(config) → REST de auth/perfil
├─ hooks/
│  ├─ useGame.ts             socket + mesa + turnos + acusaciones + chat
│  ├─ useAuth.ts             sesión, login/registro, avatar
│  └─ useDetectiveNotebook.ts marcas + persistencia + auto-tachado
├─ utils/{validators,formatters,helpers,constants,sounds}.ts
└─ index.ts                barrel: ÚNICO punto de entrada
```

### Tres reglas del paquete (se verifican solas)
1. **Sin estilos.** Ni CSS, ni clases Tailwind, ni `className`.
2. **Sin APIs de una plataforma.** Nada de `localStorage`, `document`, `window`,
   `import.meta.env`, tipos `HTML*Element`. Se inyectan por *puertos*.
3. **React solo en `hooks/`.** El resto es TS puro.

`npm run check-purity` (script en `shared/scripts/check-platform-purity.mjs`) falla el
build si aparece alguna API prohibida. El `tsconfig` incluye la lib `DOM` **solo** por
`fetch`/`FormData`, que existen también en React Native.

### Puertos de plataforma

| Puerto | web (`web/src/platform/`) | mobile (`mobile/src/platform/`) |
|---|---|---|
| `ClientConfig` | `import.meta.env` de Vite | `Constants.expoConfig.hostUri` / `EXPO_PUBLIC_API_URL` |
| `KeyValueStorage` | `localStorage` en promesas | `@react-native-async-storage/async-storage` |
| `SoundPlayer` | stub (falta `new Audio()`) | stub (falta `expo-av`) |
| `UploadableFile` | `File` del DOM | `{ uri, name, type }` de expo-image-picker |

**El storage es async a propósito** (AsyncStorage lo es). Por eso `useAuth` no puede leer
el token sincrónicamente y expone `isLoading` para el arranque.

### Importar
Siempre por el barrel, nunca por subpath:
```ts
import { useGame, useAuth, shuffleDeck, type Card } from '@wtk/shared';  // ✅
import { createIdGenerator } from '@wtk/shared/utils/helpers';           // ❌ no resuelve
```
El `exports` de `shared/package.json` solo expone `.` y `./package.json`.

---

## 4. Protocolo de socket (el contrato crítico)

Vive en **dos** lugares que deben coincidir exactamente:
`server/socketHandlers.ts` ↔ `shared/src/hooks/useGame.ts`.
Renombrar un evento obliga a tocar los dos.

**El cliente emite (18):** `createRoom`, `joinRoom`, `startGame`, `nextTurn`,
`restartGame`, `returnToLobby`, `makeAccusation`, `cardChosen`, `lobbyChat`,
`updateDeck`, `updateMode`, `addBot`, `removeBot`, `kickPlayer`, `rollDice`, `movePawn`, `stepPawn`, `usePassage`

**El cliente escucha (11):** `connect`, `disconnect`, `connect_error`, `roomUpdated`,
`gameStarted`, `lobbyChatMessage`, `accusationStarted`, `accusationResult`,
`chooseCardToShow`, `gameOver`, `kicked`

**Toda mesa que sale del server pasa por `buildSafeRoomInfo`** (`roomUpdated` y
callbacks). Nunca mandes `room` crudo: tiene el sobre y las cartas de todos.

### Modos de juego
Cada mesa tiene `mode`: `'tablero'` (default) o `'cartas'`, lo elige el anfitrión en el
lobby (`updateMode`). En `tablero`: mazo Cluedo fijo (`cluedoDeck`, manual F6420), 2 dados
(suma), casillas ocupadas bloquean el paso, y la deducción solo se hace desde una sala
con esa sala como lugar. En `cartas`: sin peones ni dados, mazo que arma el anfitrión.
Pendiente del manual de cartas: preguntar 2 ítems, eliminación tras acusar mal.

### Movimiento en el tablero (`server/board.ts`)
La grilla de 24×25 sale del plano de referencia (aproximado a ojo). Un paso = entrar a
un pasillo; entrar o salir de una sala no cuenta, y dentro de la sala no se cuentan
pasos. Turno: `rollDice` (2 d6) → `movePawn` a un destino de `movement.reachable`, o
`usePassage` antes de tirar si estás en Estudio/Cocina/Lounge/Conservatorio. Los bots
juegan solos. Los destinos los calcula **solo el server**.
Al pasillo se llega con el número **exacto** del dado (sin repetir casillas); a una sala
se puede entrar aunque sobren pasos, y entrar termina el movimiento.
También se puede caminar de a una casilla con flechas/WASD (`stepPawn`). **Dentro de una
sala no se camina**: solo se sale por una puerta o se usa el pasadizo. Si el turno
termina a mitad de camino, el peón vuelve al origen.

**Sala de acusación** (centro, código `J`, no es una carta): desde una sala común solo
se *pregunta* (nunca gana). La acusación final se hace ahí: acierta y gana; si falla,
queda en `room.eliminated` (no juega turnos, sigue desmintiendo).

### Flujo de una acusación
1. Cliente → `makeAccusation { roomId, suspect, weapon, place }`
2. Server → `accusationStarted` a todos (globo sobre el avatar del acusador)
3. Server busca en sentido horario quién puede desmentir
4. Si esa persona tiene **una** carta → se muestra sola
   Si tiene **varias** → server le manda `chooseCardToShow` y **espera 20 s**
   (si no responde, elige la primera). El que elige responde con `cardChosen`
5. Server → `accusationResult` personalizado a cada jugador
   (solo el acusador recibe `revealedCard`, que dispara el auto-tachado)
6. Pasa el turno

### Auth por socket
El handshake exige JWT: `io(url, { auth: { token } })`. El middleware en
`server/index.ts` valida y deja el usuario en `socket.data.user`. La identidad del
jugador sale **del token**, nunca de lo que manda el cliente.

---

## 5. Backend

- **Puerto 3002.** En dev NO sirve el front; solo `/api/*` y `/uploads/*`.
  En prod (`NODE_ENV=production`) sirve `web/dist`.
- **Auth:** JWT (`server/auth.ts`) + bcrypt. SQLite vía `better-sqlite3`
  (`server/db.ts`, archivo en `server/data/app.db`, gitignoreado).
- **Avatares:** multer → `server/uploads/` (gitignoreado), servidos en `/uploads/`.
- **Estado de las mesas: en memoria** (`server/store.ts`). Se pierde al reiniciar.
- **CORS dev** acepta `:5173` (Vite), `:8081` (Expo web) y `juli-sz.github.io`.
- `server/types.ts` **duplica** tipos de `shared/` — deuda conocida (ver §8).

---

## 6. Frontends

### web/ (`web/src/`)
`App.tsx` decide la vista según `currentRoom.status`: `playing` → `GameBoard`,
`waiting` → `Lobby`, si no → `MainMenu`. Todo bajo `AuthScreen` si no hay sesión.
Componentes en `components/` + `components/board/`.

### mobile/ (`mobile/src/`)
```
screens/     AuthScreen, HomeScreen, LobbyScreen, GameBoardScreen, ProfileScreen
components/  OvalTable, PlayerSeat, Avatar, TurnTimer, MyHand, SelectionSlots,
             PlayersList, ChatPanel, HistoryPanel, ModalsOverlay  (barrel en index.ts)
context/     AuthProvider, GameProvider
platform/    adaptadores de puertos
theme.ts     paleta compartida con la web
```

Dos decisiones importantes:
- **`useAuth` y `useGame` se llaman UNA sola vez**, en `AuthProvider`/`GameProvider`.
  Si cada pantalla los llamara, tendría su propio socket y su propia sesión.
- **La navegación la manda el estado del servidor**, no `navigation.replace()`.
  `RootNavigator` renderiza condicionalmente según `currentRoom.status`, así la UI
  no puede quedar desincronizada de la mesa real.

**No hay listado de mesas públicas**: se entra con un código de 4 caracteres.

### Tema visual
Mesa de póker: caoba `#2a1a0e`, fieltro `#1a3d2b`, dorado `#c9a84c`, crema `#f5edd8`.
Tipografías web: Cinzel (display) + Lora. Las cartas son naipes con marca de agua.

---

## 7. Trampas conocidas (leer antes de tocar)

| Tema | Qué pasa |
|---|---|
| **React duplicado** | Expo SDK 57 pinea `react` en **19.2.3 exacto**. `@wtk/shared` lo declara peer `>=18`, así que npm bajaba otra copia al root → *Invalid hook call*. Resuelto con `overrides` en el `package.json` raíz. **No aflojes ese pin sin volver a verificar con `expo-doctor`.** |
| **`expo-doctor`** | Tiene que dar **20/20**. Correlo después de tocar deps o `metro.config.js`. |
| **Expo Go** | Solo soporta el **último SDK**. El proyecto está en 57. Si dice "incompatible", hay que actualizar Expo Go, **no** bajar el SDK del proyecto. |
| **`localhost` en el teléfono** | Es el teléfono, no la PC. `mobile/src/platform` resuelve la IP de LAN desde `hostUri`. Para un APK: `EXPO_PUBLIC_API_URL` en `eas.json`. |
| **IP de LAN** | `192.168.100.37` (Wi-Fi, DHCP). Está en `mobile/eas.json`. Si cambia, hay que recompilar. |
| **Un solo lockfile** | En la raíz. No crear lockfiles por paquete: rompe el `npm ci` del CI. |
| **CI (GitHub Pages)** | `.github/workflows/deploy-pages.yml` hace `npm ci` en la raíz y `npm run build -w web`. El filtro `paths:` debe incluir `web/**` y `shared/**`. |
| **`nodenext` vs `bundler`** | `server/` usa `nodenext` (exige extensión `.js`); `shared/` usa `bundler`. Por eso el server **todavía no puede importar** de `shared/`. |
| **OneDrive** | El repo está adentro. A veces `sed -i` falla con *Device or resource busy*; usar el tool Edit. |
| **Windows/CRLF** | git avisa de LF→CRLF constantemente. Es ruido, ignoralo. |

---

## 8. Deuda técnica conocida

1. **`server/types.ts` duplica los tipos de `shared/`.** Dos fuentes de verdad para
   `Room`/`Player`: van a divergir. Arreglo: que el server importe de `shared/`
   (necesita resolver lo de `nodenext` primero).
2. **El server duplica lógica que ya está pura en `shared/src/gameEngine/gameRules.ts`:**
   `shuffleDeck` está en `server/game.ts` y `defaultDeck` en `server/store.ts`.
3. **Sonido sin implementar** en las dos plataformas (los puertos ya están).
4. **Subir avatar desde mobile** falta (necesita `expo-image-picker`; el tipo
   `UploadableFile` ya lo contempla).
5. **Sin tests automatizados.** `gameRules` es puro y tiene `RandomFn` inyectable
   justamente para poder testearlo.
6. **El tablero de mobile no se verificó en dispositivo.** `tsc` pasa limpio, pero
   la mesa ovalada calcula su geometría a partir del contenedor medido en runtime:
   conviene mirarla en un teléfono real antes de darla por buena.

---

## 9. Estado actual

| Parte | Estado |
|---|---|
| Backend | ✅ auth JWT, SQLite, socket, bots, timer de turno |
| Web | ✅ consume `@wtk/shared`, sin duplicados, verificada jugando |
| shared | ✅ type-check + purity check (las reglas puras se verificaron a mano una vez; no hay suite) |
| Mobile | ✅ corre y juega contra el backend real (probado vía Expo web) |
| Toolchain Android | ✅ JDK 17 + SDK 36 + build-tools 36 + adb + `mobile/android/` generado |
| **APK** | ⛔ **todavía no compilado** — el toolchain ya está listo |
| Deploy web | GitHub Pages vía Actions (apunta a `localhost:3002`) |

### Compilar el APK (ahora sí es posible localmente)
```bash
cd mobile/android
./gradlew assembleRelease      # queda en app/build/outputs/apk/release/
adb install <ruta-del-apk>
```
Alternativa en la nube: `eas build -p android --profile preview` (pide cuenta de Expo).

---

## 10. Convenciones

- **Español** en UI, comentarios y mensajes de commit.
- Comentar el **por qué**, no el qué. Varios comentarios del repo explican bugs reales
  ya arreglados (la carrera de la libreta, el React duplicado): no los borres.
- Antes de dar algo por terminado: `npm run type-check` + `npm run check-purity`, y si
  tocaste mobile, `npx expo-doctor`.
- Verificar de verdad (correr la app) en vez de asumir que compila = funciona.

### Documentos
| Archivo | Para qué |
|---|---|
| `README.md` | cómo correr, workspaces, mobile, APK |
| `MIGRATION-AUDIT.md` | auditoría original web→monorepo (histórico) |
| `shared/README.md` | API de `@wtk/shared` y puertos |
