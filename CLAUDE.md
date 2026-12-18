# Lift Cycle (React Native)

An iPhone reimplementation of the Flutter app
[albertodelviejos/lift_cycle](https://github.com/albertodelviejos/lift_cycle), on the
**same production Supabase project**. Copy the behaviour, not the code.
The full plan, contracts and phases are in [docs/PLAN.md](docs/PLAN.md).

## Commands

Node 22 is required (`.nvmrc`). On this machine it lives in `~/.local/node22`:
prefix commands with `export PATH=/root/.local/node22/bin:$PATH &&`.

| Command                                         | What it does                                                                                                                                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                                 | Everything CI runs on Linux: lint, format check, typecheck, Jest, secrets scan                                                                                                    |
| `npm run lint`                                  | ESLint (type-aware, zero warnings)                                                                                                                                                |
| `npm run typecheck`                             | `tsc --noEmit`                                                                                                                                                                    |
| `npm test`                                      | Jest (jest-expo, iOS preset)                                                                                                                                                      |
| `npm run format`                                | Prettier, writing changes                                                                                                                                                         |
| `npm run check:secrets`                         | Fails if a key, `.env` or signing file is tracked                                                                                                                                 |
| `npx expo-doctor`                               | Dependency and config checks                                                                                                                                                      |
| `npx expo prebuild -p ios --no-install --clean` | Generates `ios/` (ignored) to prove the config plugins work                                                                                                                       |
| `npx expo install <pkg>`                        | Add dependencies (picks SDK-compatible versions). Never plain `npm install <pkg>` for Expo/RN packages                                                                            |
| `scripts/flutter-reference/render.sh`           | Renders the Flutter screens at iPhone 17 Pro size into `artifacts/flutter-reference/` (`FLUTTER=/opt/flutter/bin/flutter` here)                                                   |
| `scripts/web-gallery/render.sh`                 | Renders our screens in Chromium at the same size on the test fakes into `artifacts/web-gallery/`, next to the Flutter renders in `compare/` (`FLUTTER_ROOT=/opt/flutter` here)    |
| `scripts/ios-simulator/run-local.sh`            | On a Mac with Xcode: the iOS simulator job (build, Maestro flows in light, dark and large text) into `artifacts/ios-simulator/`, without CI; `--flows-only` reuses the last build |
| `python3 scripts/icon-font/build.py`            | Rebuilds the icon font after adding a Flutter icon name to `scripts/icon-font/icons.txt`                                                                                          |

Run `npm run check` before every commit. This machine has no Xcode: the iOS
simulator runs in GitHub Actions (`.github/workflows/ios-simulator.yml`, macOS,
Maestro flows in `.maestro/`), or on the user's Mac with
`scripts/ios-simulator/run-local.sh`, which does the same steps. Download the
job's `ios-simulator` artifact to review the screenshots. Keep the two in step
when changing either (the script reads Maestro's pinned version from the
workflow).

## Rules

- **Reference repo** `../lift_cycle-flutter` is read-only: never commit, push or
  open PRs there.
- **Database:** never create or change tables, policies, SQL functions or the
  edge function, and never run SQL against production. If something needs a
  database change, stop and ask.
- **Keys:** only the public anon key, in `.env` as `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` (template: `.env.example`). Never a service
  role key. `.env` is never committed; `src/config/env.ts` rejects service-role
  and secret keys at startup.
- **Git:** one branch and one PR per phase. Never merge without the user's
  explicit approval. Signed builds and TestFlight are done by the user by hand.
- **Product decisions:** ask instead of inventing. Bundle ID is
  `com.flutterlab.liftcycle.rn` (the Flutter app's `com.flutterlab.liftcycle`
  must not be reused); the watch app will be `com.flutterlab.liftcycle.rn.watchkitapp`.
- **Before each feature:** read its Flutter screen, service and tests, and port
  those test cases to Jest.
- **Language:** UI, code and docs in English.

## Backend contracts

- **Weights** are stored in the user's unit (`users.use_kg`). Units change only
  through the RPC `change_weight_units`; never rewrite weights from the client.
- **Finished workouts** are saved whole with the RPC `save_workout`, with
  client-generated UUIDs; retries are idempotent (the server ignores a workout
  it already has). The payload has no `user_id`. A connection failure (no HTTP
  response or a timeout, `AppError.kind === 'connection'`) queues it; a
  PostgREST error is a server rejection and is not queued.
- **Profile updates** send only `name`, `sex`, `birth_date`, `height_cm` and
  `updated_at`. A trigger protects `email` and `use_kg`.
- **Meals and units:** the database values `Desayuno`, `Comida`, `Cena`,
  `Snacks` and `porción` are shown as Breakfast, Lunch, Dinner, Snacks and
  serving. Only the UI translates; the database values are sent as they are.
- **Delete account:** RPC `delete_user`, then sign out, then wipe that user's
  local data (`wipeUserKeys` and, later, their notifications).
- **Food search and AI** go through the edge function `nutrition-assistant`
  with modes `search`, `barcode`, `plate`, `label`, `meal_chat`, `diet_chat`.
  Request and response formats: docs/PLAN.md §6.3 (copied from `index.ts`,
  `meal_chat.ts`, `diet.ts`).
- **Starter program:** RPC `seed_starter_training` when the user has no
  exercises and no programs.
- **Dates:** nutrition dates are local `YYYY-MM-DD`, weeks start on Monday;
  `body_metrics.date` is written as local midnight without an offset; workout
  times are UTC ISO strings.
- The full table, RPC and edge-function contract is docs/PLAN.md §6. Types are
  hand-written in `src/lib/supabase/database.types.ts` from the Flutter repo's
  migrations (its generated types are outdated); update both together.

## Code map

- `app/`: expo-router routes, kept thin (most re-export a screen from
  `src/features`). `(auth)` and `(app)` groups are guarded by the session.
- `src/root/AppRoot.tsx`: `AppProviders` (services, query cache, session,
  snackbars) and `RootStack` (the session guard). The query cache is cleared
  when a signed-in user leaves.
- Never create `src/app/`: Expo CLI would take it as the routes folder instead
  of `app/` (`src/root/routesDirectory.test.ts` guards this).
- `src/lib/services.tsx`: `ServicesProvider` / `useServices()` give screens the
  Supabase client and the device store, so tests pass fakes.
- `src/config/env.ts`: validated `EXPO_PUBLIC_*` settings.
- `src/lib/supabase/`: client (`getSupabase`, `createSupabaseClient`), encrypted
  session storage (AES-GCM key in the Keychain, ciphertext in SQLite), error
  classifier (`classifyPostgrest`, `classifyFunctionError`, `isRaised`,
  `hasCode`), paging (`selectAll`, pages of 500 ordered by a stable key).
- `src/lib/storage/`: SQLite key-value store; per-user keys
  `{kind}:v1:{userId}[:…]` via `userKey`, removed by `wipeUserKeys`.
- `src/domain/`: pure logic ported from Flutter (no React, no Supabase).
- `src/features/`: feature APIs, hooks and screens. Query keys start with
  `['user', userId]` (`queryKeys` in `features/account/queries.tsx`);
  `useUserId()` works inside `(app)`, where `SignedInUserProvider` pins the id.
- `src/ui/`: theme tokens from Flutter's `theme.dart` and base components.
  `Icon` takes Flutter's `Icons.*` names and draws them from Flutter's own font
  (`assets/fonts/LiftCycleIcons.otf`, a subset); never use `@expo/vector-icons`.
  `TextField`, `SelectField` and `DateField` share `InputDecorator`, Flutter's
  outlined field with the label that floats onto the border.
- `test/`: Jest setup, `fakeSupabase.ts` (fake backend at the `fetch` level,
  behind the real supabase-js), `fixtures.ts` (rows, `signedInClient`),
  `renderApp.tsx` (the real routes and providers on fake services).

## UI

- The UI must look like the Flutter app on an iPhone, not just follow its
  structure. Before building or changing a screen, render the Flutter screen
  with `scripts/flutter-reference/render.sh` (add it to `reference_test.dart`
  if missing) and copy its measurements; check Flutter's widget source in
  `/opt/flutter/packages/flutter/lib/src/material` for defaults theme.dart
  doesn't set.
- Then compare ours with the render: `scripts/web-gallery/render.sh` draws
  our screens with React Native Web, Roboto included, so positions should
  match to within a point (measure them; anti-aliasing accounts for ±0.5 pt).
  Add a new screen's states to `capture.mjs` and, if it needs data, its fake
  routes to `GalleryRoot.tsx`. Compare the colours too, not only positions.
  The web can't show iOS text scaling, native controls or the keyboard, and
  draws translucent gradients (the sign-in header) differently from iOS: check
  those in the simulator screenshots.
- Flutter uses Material widgets on iOS too (switch, dropdown, text fields):
  copy those, not the iOS controls, unless docs/PLAN.md §10 lists a deviation.
- At the accessibility text sizes React Native scales text more than Flutter
  (2.643× against 2.353× at the simulator's large-text mode). `AppText` and
  `TextField` correct it (`src/ui/textScale.ts`); other text must go through
  `AppText` or `correctTextStyle`.

## Testing

- Contract tests use `createFakeBackend()` + `createTestClient()` and assert the
  exact HTTP request (path, query, body), like the Flutter tests' local server.
- React Native Testing Library 14: `render`, `rerender`, `fireEvent` and
  `userEvent` calls are async; `await` them. An un-awaited `fireEvent` leaks
  its `act` scope and the next test renders nothing.
- Screen tests use `renderApp(services, { initialUrl })`. Test query clients
  use `retry: false` and `gcTime: Infinity` so no timers outlive a test.
- Native modules in Jest: AES runs on expo-crypto's WebCrypto implementation
  (mapped in `jest.config.js`), SecureStore is in memory (`test/setup.ts`),
  storage uses `createMemoryStore()`.
