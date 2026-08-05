# Monorepo / React Native Migration Audit

**Project:** `whos-the-killer`
**Audited path:** `web/src` (+ `shared/`, with `server/` cross-referenced)
**Stack:** React 19 + Vite 8 + Tailwind CSS v4 · Socket.io client 4.8
**Backend:** Express + Socket.io + SQLite at `http://localhost:3002`
**Runtime deps (client):** `react`, `react-dom`, `socket.io-client` — that's all three.

---

## 0. Headline findings (read this first)

1. **There is no client-side game engine.** Every game rule — dealing, turn order, accusation
   resolution, disprove selection, win detection — lives on the **server**. The client is a thin
   view layer over socket events. This is the single most important fact for the migration: mobile
   does **not** need a ported rules engine, it just needs to speak the same socket protocol.
   *(The audit template assumed an engine in `src/`; it isn't there. That's good news.)*

2. **Only 3 files carry portable logic**: `api.ts`, `hooks/useAuth.ts`, `hooks/useGameSocket.ts`.
   Everything else is either pure types (already shared) or DOM/Tailwind rendering (stays in web).

3. **Four blockers** stand between those 3 files and `shared/`, all mechanical:
   `localStorage` (11 call sites), `import.meta.env` (5), the DOM `File` type (4), and one
   `useRef<HTMLDivElement>` leaking a web concern into a hook.

4. **Two domain types are trapped in the wrong files** — `Mark` inside a *component* and
   `ActionLog` inside a *hook*. Mobile would have to import a web component to get a type.
   Fix before splitting packages.

5. **Business logic is hiding in `GameBoard.tsx`** — notebook persistence + auto-strikeout
   (lines 80–104). That's shared behaviour living in a web component; mobile would have to
   reimplement it. Extract to a shared hook.

**Rough reuse estimate:** ~30% of `web/src` lines are portable today (types + hooks + api +
utils ≈ 500 of ~1,700 non-CSS lines); ~70% is presentation that needs a React Native rewrite.

---

## 1. [GameEngine]

Not present in `web/src`. The engine is server-authoritative:

| Piece | Current path | Main logic | External deps | → `shared/`? |
|---|---|---|---|---|
| `shuffleDeck()` | `server/game.ts:5` | Fisher–Yates shuffle | none (pure) | ✅ **Yes, as-is** |
| `defaultDeck` | `server/store.ts` | 21-card default deck data | none (pure data) | ✅ **Yes, as-is** |
| `buildSafeRoomInfo()` | `server/game.ts:15` | Strips envelope + others' cards before broadcast | `Room` type only | ✅ Yes (pure mapper) |
| `dealAndBroadcastGame()` | `server/game.ts:27` | Picks envelope, deals round-robin, emits `gameStarted` | **`socket.io` Server** | ❌ Server-only (I/O-coupled) |
| Accusation / disprove / turn rules | `server/socketHandlers.ts` (465 ln) | `makeAccusation`, `cardChosen`, `advanceTurnAndHandleBots`, pending-disprove map + 20s timeout | `socket.io`, in-memory `rooms` | ❌ Server-only — **and should stay** (anti-cheat) |

**Note:** `dealAndBroadcastGame` mixes pure dealing with broadcasting. Splitting out a pure
`dealCards(deck, playerCount)` would make dealing unit-testable and let a future offline/bot
mode run on-device. Optional, not required for the migration.

---

## 2. [Types]

| Type(s) | Current path | External deps | → `shared/`? |
|---|---|---|---|
| `CardType`, `Card`, `Player`, `Room`, `LobbyChatMessage`, `AuthUser`, `AccusationStarted`, `AccusationResult`, `CardChoicePrompt`, `TURN_DURATION_MS` | `shared/types.ts` (64 ln) | **none** | ✅ **Yes — zero changes.** Already platform-agnostic. |
| `Mark` (`'none' \| 'cross' \| 'check'`) | ⚠️ `web/src/components/DetectiveNotebook.tsx:4` | file imports `react` | ⚠️ **Move the type to `shared/types.ts`** — it's domain data, not UI. `SelectionSlots.tsx:3` already imports it *from a component*, which is a smell. |
| `ActionLog` (`{id, text, type}`) | ⚠️ `web/src/hooks/useGameSocket.ts:10` | — | ⚠️ **Move to `shared/types.ts`.** `HistoryDrawer.tsx:2` and `GameBoard.tsx:10` import it from a hook. |
| `Card`, `Player`, `Room`, `AuthUser`, `SocketData`, `TURN_DURATION_MS` | ⚠️ `server/types.ts` (42 ln) | — | ⚠️ **Near-duplicate of `shared/types.ts`.** Deduplicate: keep `SocketData` server-side, import the rest from shared. Two sources of truth for `Room`/`Player` will drift. |

**Also worth fixing while you're in here:** several component props type the player's hand as
`{ name: string; type: string }[]` instead of `Card[]` (`GameBoard.tsx:20`,
`DetectiveNotebook.tsx:7`). The loose `type: string` forces casts like
`card.type as 'suspect' \| 'weapon' \| 'place'` in `GameBoard.tsx`. Tighten to `Card[]`.

**Import-path note:** everything currently reaches shared types via brittle relative paths
(`'../../../../shared/types'`, up to 4 levels). In the monorepo make this a real workspace
package (`@wtk/shared`) — otherwise mobile ends up with its own `../../../` spaghetti.

---

## 3. [API Client]

**Path:** `web/src/api.ts` (64 ln) — REST wrapper for the auth endpoints.

| Export | Purpose |
|---|---|
| `API_BASE` | Resolved backend origin |
| `ApiError` | Error subclass carrying HTTP status |
| `request()` (private) | fetch + JSON + Bearer header + error mapping |
| `registerRequest`, `loginRequest`, `meRequest` | Auth endpoints |
| `uploadAvatarRequest` | Multipart avatar upload |
| `resolveAssetUrl` | Prefixes relative `/uploads/...` paths with `API_BASE` |

**External deps:** `shared/types` (`AuthUser`) only — no npm deps.

**→ `shared/`? ⚠️ Yes, but needs changes.** Three blockers:

| Blocker | Lines | Fix |
|---|---|---|
| `import.meta.env.VITE_*` / `import.meta.env.DEV` | `3`, `4`, `6` | Vite-only; crashes Metro. Inject config instead: `createApiClient({ baseUrl })`, or read from a platform-provided `config` module. |
| `File` in `uploadAvatarRequest(token, file: File)` | `54` | `File` is DOM-only. RN sends `{ uri, name, type }`. Widen to a `type UploadableFile = File \| { uri: string; name: string; type: string }`. |
| `FormData` construction | `18`, `55` | RN *has* `FormData`, but appends the `{uri,...}` object rather than a `File`. Works once the type above is widened. |

`fetch` itself is fine — available in RN.

**Recommendation:** split into `packages/shared/src/api/` (pure request/endpoint logic, config
injected) + a thin per-platform `uploadAvatar` adapter. `resolveAssetUrl` is pure — move it to
`utils/`, since `Avatar.tsx` importing it from the *API client* is a layering smell.

---

## 4. [Hooks]

### `useAuth` — `web/src/hooks/useAuth.ts` (83 ln)
Token + user state, session restore via `/api/auth/me`, register/login/logout, avatar upload.

**External deps:** `react`, `./api`, `shared/types`.

**→ `shared/`? ⚠️ Yes, with a storage adapter.**

| Blocker | Lines | Fix |
|---|---|---|
| `localStorage` | `8`, `26`, `38`, `68` | RN has none. Inject a `Storage` port (`getItem/setItem/removeItem`, async) — web binds `localStorage`, mobile binds `AsyncStorage` or **`expo-secure-store`** (preferred: it's an auth token). Note line `8` reads storage **synchronously** in a `useState` initialiser — RN storage is async, so this needs an `isLoading` bootstrap instead. |
| `File` type | `74` | Same widening as §3. |

No DOM rendering — otherwise fully portable.

### `useGameSocket` — `web/src/hooks/useGameSocket.ts` (307 ln)
The heart of the client: socket lifecycle, all 8 event listeners, room/turn/accusation/chat state,
session reconnection, turn countdown + 5s warning, and every emitter.

**External deps:** `react`, **`socket.io-client`** (✅ works in RN), `shared/types`, `../utils/sounds`.

**→ `shared/`? ⚠️ Yes — highest-value move, but the most blockers.**

| Blocker | Lines | Fix |
|---|---|---|
| `localStorage` (room id + player name persistence) | `63`, `66`, `69`, `155`, `186`, `187` | Same injected storage port as `useAuth`. |
| `import.meta.env` | `6`, `7` | Same config injection as §3. |
| `useRef<HTMLDivElement>` (`lobbyChatEndRef`) | `38` | A **web scroll concern** leaking into shared logic — it exists only so `ChatDrawer` can call `scrollIntoView`. Remove from the hook; let each platform own its scroll ref (RN uses `FlatList.scrollToEnd`). |
| Module-level socket singleton | `8` | Created at import time. Fine for one app, awkward for RN fast-refresh/multi-instance. Consider a factory. |
| `playSound` no-op | `4` | Fine today (stub), but see §5. |

Everything else — the reducer-ish state, the 250ms countdown `setInterval`, all emitters — is
platform-neutral and ports unchanged. **This is the file that makes a mobile client cheap.**

---

## 5. [Utilities]

| Utility | Current path | External deps | → `shared/`? |
|---|---|---|---|
| `playSound(name)`, `SoundName` | `web/src/utils/sounds.ts` (8 ln) | **none** — deliberate no-op stub | ✅ **Move as-is.** Keep the shared *interface*; when you implement it, split per platform: web `new Audio()` vs mobile `expo-av`. The stub is already the right seam. |
| `resolveAssetUrl()` | `web/src/api.ts` (last fn) | none (pure string) | ✅ Pure — **relocate to `shared/utils/`**, out of the API client. |
| `colorFor()` + `COLORS` (avatar initials colour hash) | `web/src/components/Avatar.tsx:12-16` | none (pure) | ✅ Pure hash — **extract to `shared/utils/`** so web and mobile give the same player the same colour. Currently buried in a web component. |
| `notebookStorageKey()` | `web/src/components/GameBoard.tsx:41` | none (pure) | ✅ Extract alongside the notebook hook below. |

**Missing seam — extract this:** `GameBoard.tsx:80-104` holds the notebook's
persist-on-write logic and the auto-strikeout effect (cross out a card the moment it's revealed
to you). That is **shared game behaviour**, not presentation. Pull it into
`useDetectiveNotebook(roomId, userId, storage)` in shared; both platforms then get identical
notebook semantics for free.

---

## 6. [Web Components] — stay in `apps/web/`

All render DOM + Tailwind classes → **none are portable**; each needs a React Native counterpart.
Listed with the logic worth salvaging.

| Component | Path | Lines | Notes for the RN rewrite |
|---|---|---|---|
| `App` | `src/App.tsx` | 116 | Router-by-state (`playing`/`waiting`/menu). **Logic is portable** — mobile can reuse this exact branching. |
| `GameBoard` | `src/components/GameBoard.tsx` | 357 | Largest file. **Contains shared logic to extract first** (see §5). Rest is layout + 4 modals. |
| `Lobby` | `src/components/Lobby.tsx` | 324 | Includes the whole deck editor. Consider splitting `DeckEditor` out — it's ~half the file. |
| `MainMenu` | `src/components/MainMenu.tsx` | 127 | Create/join form. |
| `AuthScreen` | `src/components/auth/AuthScreen.tsx` | 133 | Login/register form. |
| `ProfileBar` | `src/components/auth/ProfileBar.tsx` | 66 | Uses `<input type="file">` (`:12`, `:16`) → RN needs `expo-image-picker`. |
| `DetectiveNotebook` | `src/components/DetectiveNotebook.tsx` | 81 | ⚠️ **Exports the `Mark` type — move it out first** (§2). Still on the old light theme, unlike the rest of the app. |
| `SelectionSlots` | `src/components/board/SelectionSlots.tsx` | 131 | Accusation builder + inline card pickers. Imports `Mark` from a sibling component (§2). |
| `OvalTable` | `src/components/board/OvalTable.tsx` | 59 | **Trig seat placement is pure maths** — the `cos/sin` layout port maths is reusable even though the JSX isn't. |
| `PlayerSeat` | `src/components/board/PlayerSeat.tsx` | 58 | Turn glow ring, host crown, offline dot. |
| `GameCard` | `src/components/board/GameCard.tsx` | 57 | Poker-style card face; `THEME`/`DIMS` maps are portable data. |
| `TurnTimer` | `src/components/board/TurnTimer.tsx` | 42 | **SVG** circular countdown → `react-native-svg` (near 1:1 port). |
| `Drawer` | `src/components/board/Drawer.tsx` | 54 | CSS-transition slide-over → RN `Animated`/Reanimated. |
| `ChatDrawer` | `src/components/board/ChatDrawer.tsx` | 69 | `HTMLDivElement` ref (`:12`) → `FlatList`. |
| `HistoryDrawer` | `src/components/board/HistoryDrawer.tsx` | 35 | Imports `ActionLog` from a hook (§2). |
| `SpeechBubble` | `src/components/board/SpeechBubble.tsx` | 19 | CSS-triangle tail needs an RN workaround. |
| `Avatar` | `src/components/Avatar.tsx` | 40 | ⚠️ **Contains the pure `colorFor` hash — extract** (§5). |

### Web-only assets / entrypoints (do not move)
| File | Lines | Note |
|---|---|---|
| `src/index.css` | 259 | Tailwind + the felt/gold theme tokens, `@keyframes`, `.game-card*` classes. **The design tokens (colours) are worth duplicating into a shared JS theme object** so mobile matches. |
| `src/main.tsx` | 10 | `document.getElementById` (`:6`) — web bootstrap. |
| `src/vite-env.d.ts` | 9 | Vite types. |
| `src/App.css` | 184 | 🗑️ **Dead file — imported by nothing.** Delete. |
| `src/assets/*` (hero.png, react.svg, vite.svg) | — | 🗑️ Referenced by no code. Likely deletable. |

---

## 7. Proposed monorepo layout

Already on npm with `lockfileVersion 3` → **npm workspaces** needs no new tooling.

```
whos-the-killer/
├─ package.json              # workspaces: ["apps/*", "packages/*", "server"]
├─ apps/
│  ├─ web/                   # ← today's web/ (Vite + Tailwind, components stay)
│  └─ mobile/                # ← new (Expo recommended)
├─ packages/
│  └─ shared/                # @wtk/shared
│     ├─ types/              # shared/types.ts + Mark + ActionLog
│     ├─ api/                # api.ts, config injected
│     ├─ hooks/              # useAuth, useGameSocket, useDetectiveNotebook
│     ├─ utils/              # sounds (iface), resolveAssetUrl, colorFor
│     ├─ game/               # shuffleDeck, defaultDeck (shared w/ server)
│     └─ platform/           # Storage + FilePicker + Sound port interfaces
└─ server/                   # unchanged; imports @wtk/shared for types + game
```

RN caveat: Metro needs `watchFolders` pointed at the workspace root to resolve symlinked
packages, and `packages/shared` should ship **TypeScript source** (not a build step) to keep
Metro/Vite both happy.

---

## 8. Suggested order of work

| # | Step | Why first |
|---|---|---|
| 1 | Delete `App.css` + unused `assets/`; move `Mark` & `ActionLog` into `shared/types.ts`; dedupe `server/types.ts` | Pure cleanup, zero risk, shrinks everything downstream |
| 2 | Extract pure utils (`colorFor`, `resolveAssetUrl`) and `useDetectiveNotebook` out of components | Recovers shared logic before it gets duplicated into mobile |
| 3 | Define `platform/` ports (Storage, FilePicker, Sound) and refactor the 3 logic files to accept them — **web keeps working throughout** | The only real refactor; verifiable against the existing app |
| 4 | Introduce workspaces; move `web/` → `apps/web/`, logic → `packages/shared/` | Mechanical once step 3 is done |
| 5 | Scaffold `apps/mobile/` and bind the ports to `expo-secure-store` / `expo-image-picker` / `expo-av` | Business logic already works at this point |
| 6 | Build RN screens, reusing `App.tsx`'s state branching and `OvalTable`'s seat maths | Pure presentation work |

**Backend note for step 5:** mobile devices can't reach `http://localhost:3002`. You'll need the
LAN IP (or a tunnel), and `resolveCorsOrigin()` in `server/index.ts:20` plus the Socket.io CORS
list will need that origin added. Android also blocks cleartext HTTP by default.

---

*Audit is read-only — no source files were modified.*
