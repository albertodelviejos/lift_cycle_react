# Lift Cycle for iPhone in React Native: plan

Status: **approved on 2026-12-13.** The open decisions were settled with the rule
"everything the same as the current app" (section 2).

Reference: the Flutter app at
[albertodelviejos/lift_cycle](https://github.com/albertodelviejos/lift_cycle),
commit `6824273`, checked out read-only in `../lift_cycle-flutter`. That repo
is the specification. We copy its behaviour, not its code, and we never commit
to it.

## Contents

1. [Goal and ground rules](#1-goal-and-ground-rules)
2. [Decisions I need from you](#2-decisions-i-need-from-you)
3. [Architecture](#3-architecture)
4. [Screen map](#4-screen-map)
5. [Service and model map](#5-service-and-model-map)
6. [Backend contract](#6-backend-contract)
7. [Libraries](#7-libraries)
8. [Testing](#8-testing)
9. [Phases and acceptance criteria](#9-phases-and-acceptance-criteria)
10. [Deviations from the Flutter app](#10-deviations-from-the-flutter-app)
11. [Risks and notes](#11-risks-and-notes)

---

## 1. Goal and ground rules

Build Lift Cycle as an iPhone app with Expo, TypeScript and expo-router. It
uses the **same Supabase project** as the Flutter app, so accounts and history
are shared. The Apple Watch app stays in SwiftUI and is connected in the last
phase. The UI, code and documentation are in English.

### Contracts with the backend (mandatory)

Workout history is also read by NewAsana, so these are contracts, not style:

1. **Weights are stored in the user's unit** (`users.use_kg`). Only the RPC
   `change_weight_units` changes units, and it converts every stored weight on
   the server. The client never rewrites stored weights.
2. **A finished workout is saved whole with `save_workout`.** Ids are generated
   on the phone (UUID v4), and retrying the same payload is idempotent.
3. **Profile updates send only** `name`, `sex`, `birth_date`, `height_cm` and
   `updated_at`. A trigger rejects changes to `email` and `use_kg`.
4. **Meal and unit values are database values.** Meals are stored as `Desayuno`,
   `Comida`, `Cena` and `Snacks` and shown as Breakfast, Lunch, Dinner and
   Snacks. The unit `porción` is shown as "serving". Only labels are
   translated, in one mapping module; English values never reach the database.
5. **Account deletion:** call RPC `delete_user`, then delete this user's local
   data, then sign out. If the RPC fails, nothing local is touched.
6. **Food search and AI go through the edge function `nutrition-assistant`**,
   using its modes `search`, `barcode`, `plate`, `label`, `meal_chat` and
   `diet_chat`. Request and response formats are copied from `index.ts`,
   `meal_chat.ts` and `diet.ts` (section 6.3).

### What this project never does

- Create or modify tables, policies, SQL functions or the edge function, or
  run SQL against production. If something needs a database change, I stop and
  ask.
- Use a service role key. The app has only the anon key, which is public by
  design; row-level security protects the data.
- Commit secrets. `.env` is ignored; `.env.example` has empty values.
- Commit, push or open PRs in the reference repo.
- Merge any PR without your go-ahead, or produce signed builds and TestFlight
  uploads (you do those by hand).

---

## 2. Decisions

You asked for everything to stay the same as the current app and left the
rest to me. That gives these answers:

| # | Decision | Answer |
| --- | --- | --- |
| 1 | Bundle ID and display name | **`com.flutterlab.liftcycle.rn`**, named **"Lift Cycle"** like the current app. It uses the same prefix as the Flutter app without reusing its ID. The watch app will be `com.flutterlab.liftcycle.rn.watchkitapp`. You register the App ID when you sign a build. |
| 2 | GitHub repository | **`albertodelviejos/lift_cycle_react`**, **public** with the MIT licence, like `lift_cycle`. `main` starts with the docs only; every phase arrives through its own PR. |
| 3 | Simulator testing | **A macOS job in GitHub Actions**, on GitHub-hosted runners like the Flutter release workflow. It builds the app for the iOS simulator, runs [Maestro](https://maestro.mobile.dev) smoke flows and uploads screenshots, which I download and review. Public repos don't pay for these minutes. |
| 4 | Test accounts | Not needed until phase 2. I'll ask then, because signing up needs an email address that can be confirmed, and I won't use your address without asking. |
| 5 | Node 22 | The official Node 22 LTS archive, checksum-verified, unpacked into my user's home. The system Node stays as it is. `.nvmrc` pins 22 for CI. |
| 6 | "Special shortcuts" button | **Kept**, as in the current app. |
| 7 | Offline cold start | **Same as the current app.** Training data is not stored on the phone beyond the draft and the queue. It can be added later if you want it. |

---

## 3. Architecture

### 3.1 Project layout

```text
app/                              expo-router routes (screens are thin)
  _layout.tsx                     providers, theme, session listener, foreground sync
  (auth)/login.tsx, register.tsx
  (app)/_layout.tsx               auth gate, bootstrap (profile, starter program)
  (app)/(tabs)/_layout.tsx        Today · Program · History · Progress · Food
  (app)/(tabs)/index.tsx          Today
  (app)/(tabs)/programs.tsx
  (app)/(tabs)/history.tsx
  (app)/(tabs)/progress.tsx
  (app)/(tabs)/food.tsx           Log / My foods
  (app)/history/[workoutId].tsx
  (app)/workout/[sessionTypeId].tsx   full-screen modal, swipe-to-dismiss off
  (app)/exercises.tsx
  (app)/settings.tsx
  (app)/food/capture.tsx, scan.tsx, review.tsx, chat.tsx, progress.tsx,
             target.tsx, plan.tsx, recipe.tsx, meal/[planId].tsx, diet.tsx
src/
  config/env.ts                   EXPO_PUBLIC_* validated with zod at startup
  lib/supabase/                   client, encrypted session storage, types, errors, paging
  lib/storage/kv.ts               expo-sqlite key-value store, per-user keys, wipeUser()
  lib/dates.ts, units.ts, ids.ts, format.ts
  domain/training/                pure logic: cycle, hints, progression, series, streaks, calories
  domain/body/                    pure logic: weight for date, steps kcal, Health mapping
  domain/nutrition/               pure logic: nutrients, foods, recipes, shopping, labels,
                                  catalog, target, review, health coverage, diet preview
  features/account/               auth, profile, units, delete account, settings UI
  features/training/              queries, workout store, drafts, offline queue, rest timer, UI
  features/nutrition/             queries, assistant client, diary, plan, diet, UI
  features/health/                HealthKit reading and sync (phase 5)
  features/reminders/             local reminders (phase 5)
  features/watch/                 watch bridge (phase 5)
  ui/                             theme tokens, primitives, charts, calendar, sheets
modules/watch-connectivity/       local Expo module in Swift (phase 5)
targets/watch/                    the SwiftUI watch app, via @bacons/apple-targets (phase 5)
test/                             Jest helpers: fake Supabase fetch, render with providers
docs/                             this plan and later docs
```

The project uses Continuous Native Generation: `ios/` is generated by
`expo prebuild` from `app.config.ts` and config plugins, and is not committed.

### 3.2 Data flow

`Screen → hook (TanStack Query / Zustand) → feature api (typed supabase-js calls) → Supabase`

- **Domain logic is pure TypeScript** in `src/domain`, free of React and
  Supabase. Every formula from the Flutter services and models goes there, and
  the Flutter test cases are ported against it.
- **Feature api modules** take the Supabase client as a parameter. They hold
  every table name, column list, filter and `onConflict` key, so the contracts
  live in one place and are tested at the HTTP level.
- **Server state** lives in TanStack Query. Every query key starts with the
  user id, and the whole cache is cleared on sign-out or user change. This
  replaces the Flutter services' "generation" counters and "session changed"
  guards: a late response for an old user can't land in the new user's
  screens.
- **Device state** lives in small Zustand stores: the workout in progress,
  the rest timer, the offline queue status, and the hand-off of an AI result
  to the review screen.

### 3.3 Session

- supabase-js with `persistSession: true`, `autoRefreshToken: true` and
  `detectSessionInUrl: false`. Token refresh starts and stops with `AppState`,
  as recommended for React Native.
- **Session storage is encrypted.** An AES-256-GCM key is kept in the Keychain
  (`expo-secure-store`, this device only, available after first unlock). The
  encrypted session is stored in expo-sqlite. Keychain entries are limited to
  about 2 KB and a Supabase session is larger, so it can't be stored there
  directly.
- Sign-up keeps the Flutter behaviour. If email confirmation returns no
  session, the app shows "Check your email to confirm your account before
  signing in." and goes back to login. No deep links are needed.

### 3.4 Offline training

The rules match `workout_service.dart`:

1. **Starting a workout creates it only on the phone**, with a client UUID, a
   start time and the unit the workout started with.
2. **A draft is saved after every change.** The key is
   `draft:v1:{userId}:{sessionTypeId}`, written synchronously to SQLite. A
   draft older than 12 h, or one that can't be read, is discarded. A restored
   draft shows "Unfinished session restored."
3. **Finishing calls `save_workout`** with every valid set (weight > 0, reps > 0)
   and a 20 s timeout. The workout shows in history right away.
   - A **connection failure** (no HTTP response, or the timeout) appends the
     payload to the per-user queue `queue:v1:{userId}` and shows "Workout
     saved on this phone…".
   - A **server rejection** (any PostgREST error) is not queued. It is removed
     from history and shown to the user; `units_changed` has its own message.
4. **The queue syncs** after bootstrap, when the app returns to the
   foreground, when the network comes back, and from the "Retry" banner in
   History. It sends oldest first and stops at the first connection failure.
   A rejected payload stays queued, and the banner says so. Retrying is safe
   because the server ignores workouts it already has.
5. **Previous marks, suggestions and charts** are computed from the loaded
   history plus queued workouts, as in Flutter.

### 3.5 Local data per user

Every local key includes the user id: drafts, queue, reminder flags and the
"Health requested" flag. `wipeUser(userId)`
removes them all and cancels scheduled notifications. Account deletion runs
`delete_user`, then `wipeUser`, then `signOut` (where a 401 or 404 is
tolerated). Signing out keeps a user's offline queue, so a workout finished
before signing out can still upload after that same user signs in again.

### 3.6 Errors

`lib/supabase/errors.ts` classifies errors so screens never parse raw messages:

- **Connection:** no HTTP response or an aborted request.
- **PostgREST:** code `23503` (has history), `42501` (permission), `P0001`
  with known messages (`units_changed`, `Review already accepted`, …), and
  `PGRST204` (schema mismatch).
- **Edge function:** a `FunctionsHttpError` is unwrapped by reading the
  `{error}` field from the response body, and that text is shown as is.

User-facing messages are copied from the Flutter screens.

### 3.7 Units, dates and time zones

- **Weights** are entered and displayed in the user's unit and sent as typed.
  There are only three conversions, all one-way and in memory:
  - Apple Health imports (kg) become lb when `use_kg` is false (÷ 0.45359237).
  - Calculations that need kg (calorie target, kcal estimates) read lb × 0.45359237.
  - The watch's weight step is 2.5 kg or 5 lb.
- **Nutrition dates** are local `YYYY-MM-DD` and never pass through UTC.
  Weeks start on Monday.
- **Workout times** are sent as UTC ISO strings. Calendar days, the week strip
  and streaks use the local day of `start_time`.
- **`body_metrics.date`** is written as local midnight without an offset
  (`YYYY-MM-DDT00:00:00`). It is read back by its date part, so both apps
  agree on the day.

### 3.8 Theme

Tokens come from `theme.dart`, in light and dark (following the system):

- Seed `#63832B`; ink `#18201C`; lime `#D1F58A`.
- Cards: radius 20 with a 1 px outline. Buttons: radius 16, at least 52 pt tall.
- System font, with tabular figures for numbers.
- The entrance animation (fade in plus a 12 pt rise) is skipped when Reduce
  Motion is on.

Screens copy the Flutter layouts (see `docs/screenshots` in the reference
repo): left-aligned large titles, the bottom bar with five tabs, cards and
bottom sheets with a drag handle.

---

## 4. Screen map

| Flutter (`lib/…`) | Route | RN module | Phase |
| --- | --- | --- | --- |
| `main.dart` (bootstrap, auth listener, resume sync) | `app/_layout.tsx`, `app/(app)/_layout.tsx` | `features/account/bootstrap.ts`, `features/training/offline/sync.ts` | 2, sync in 3 |
| `nav.dart` (go_router and redirect) | file routes, plus redirects in the group layouts | — | 1–2 |
| `screens/main_navigation.dart` | `(app)/(tabs)/_layout.tsx` | — | 2 |
| `screens/login_screen.dart` | `(auth)/login.tsx` | `features/account` | 2 |
| `screens/register_screen.dart` | `(auth)/register.tsx` | `features/account` | 2 |
| `screens/settings_screen.dart` | `(app)/settings.tsx` | `features/account`; reminders and Health rows from `features/reminders`, `features/health` | 2, 5 |
| `screens/home_screen.dart` | `(tabs)/index.tsx` | `features/training/home` | 3 |
| `screens/programs_screen.dart` (create/add/edit sheets) | `(tabs)/programs.tsx` | `features/training/programs` | 3 |
| `screens/exercises_screen.dart` (editor sheet) | `(app)/exercises.tsx` | `features/training/exercises` | 3 |
| `screens/workout_session_screen.dart` | `(app)/workout/[sessionTypeId].tsx` | `features/training/workout` | 3, watch in 5 |
| `screens/history_screen.dart` (and `WorkoutDetailScreen`) | `(tabs)/history.tsx`, `(app)/history/[workoutId].tsx` | `features/training/history` | 3 |
| `screens/progress_screen.dart` | `(tabs)/progress.tsx` | `features/training/progress` | 3 |
| `screens/nutrition_screen.dart` (and `NutritionEditor`) | `(tabs)/food.tsx` | `features/nutrition/diary` | 4 |
| `screens/nutrition_capture_screen.dart` (scanner, `NutritionAiReview`) | `food/capture.tsx`, `food/scan.tsx`, `food/review.tsx` | `features/nutrition/capture` | 4 |
| `screens/meal_chat_screen.dart` | `food/chat.tsx` | `features/nutrition/chat` | 4 |
| `screens/nutrition_progress_screen.dart` | `food/progress.tsx` | `features/nutrition/coaching` | 4 |
| `screens/nutrition_target_screen.dart` | `food/target.tsx` | `features/nutrition/target` | 4, Health button in 5 |
| `screens/meal_plan_screen.dart` (and `RecipeEditor`) | `food/plan.tsx`, `food/recipe.tsx` | `features/nutrition/plan` | 4 |
| `screens/planned_meal_detail_screen.dart` | `food/meal/[planId].tsx` | `features/nutrition/plan` | 4 |
| `screens/diet_screen.dart` | `food/diet.tsx` | `features/nutrition/diet` | 4 |
| `widgets/workout_calendar.dart` | — | `ui/MonthCalendar.tsx` | 3 |
| `widgets/exercise_order_editor.dart` | — | `features/training/components/ExerciseOrderEditor.tsx` | 3 |
| `widgets/youtube_inline_player.dart`, `in_app_webview_sheet.dart` | — | `ui/YouTubePlayer.tsx`, `ui/WebSheet.tsx` | 3 |
| `widgets/entrance.dart` | — | `ui/Entrance.tsx` | 2 |
| `theme.dart` | — | `ui/theme.ts` | 1 |

Notes on navigation:

- **Editor sheets** (food editor, exercise editor, program and session sheets)
  are bottom sheets inside their screen, as in Flutter. They are not routes, so they can
  keep local callbacks, such as the AI review's "replace this item without
  saving".
- **The AI review screen** gets its result from a short-lived store keyed by
  an id in the route. Capture and chat both open it, and it can open chat.
- **The Food tab is mounted fresh** each time it is opened, as in Flutter, so
  the weekly target check runs on every visit.

---

## 5. Service and model map

| Flutter | RN | Notes |
| --- | --- | --- |
| `supabase/supabase_config.dart` (`SupabaseService`) | `lib/supabase/client.ts`, `lib/supabase/paging.ts` | The generic CRUD helper becomes typed queries. A shared `selectAll` pages by 500, ordered by a stable key (`id`). |
| `auth/supabase_auth_manager.dart` | `features/account/auth.ts`, `useSession()` | Sign in, sign up, sign out, delete account. |
| `services/user_service.dart`, `models/user.dart` | `features/account/profile.ts` | `EDITABLE_PROFILE_COLUMNS`; units through the RPC; the returned row replaces the cached profile. |
| `services/exercise_service.dart`, `models/exercise.dart` | `features/training/api/exercises.ts` | Updates send explicit nulls so fields can be cleared. |
| `services/program_service.dart`, `models/program.dart`, `session_type.dart` | `features/training/api/programs.ts`, `domain/training/cycle.ts` | Only one program is active, enforced by the client as in Flutter. Cycle order comes from `session_type_ids`, then `created_at`. |
| `services/workout_service.dart`, `models/workout_log.dart`, `set_log.dart` | `features/training/api/workouts.ts`, `features/training/offline/{draft,queue,sync}.ts`, `domain/training/{nextSession,hints,progression,series,calories}.ts` | Paged history load with `workout_logs!inner(user_id)`. Queue and drafts as in 3.4. |
| `services/rest_timer_service.dart` | `features/training/restTimer.ts` | Absolute end time, 1 s tick, notification. |
| `services/streak_service.dart` | `domain/training/streaks.ts`, `features/training/api/streaks.ts`, `features/reminders` | Streaks in phase 3, reminders in phase 5. |
| `services/body_metrics_service.dart`, `models/body_metric.dart` | `features/body/api.ts`, `domain/body/*`, `features/health/*` | Manual metrics in phase 3, Health in phase 5. |
| `services/watch_bridge.dart` | `features/watch/bridge.ts`, `modules/watch-connectivity` | Phase 5. |
| `services/nutrition_service.dart`, `models/nutrition.dart` | `features/nutrition/api/diary.ts`, `domain/nutrition/{nutrients,foods,labels}.ts` | Upserts by client id. Goals by effective date. |
| `services/nutrition_capture_service.dart` | `features/nutrition/assistant.ts`, `domain/nutrition/catalog.ts`, `lib/image.ts` | One typed client for all six edge-function modes. |
| `services/meal_plan_service.dart` | `features/nutrition/api/plan.ts`, `domain/nutrition/{recipes,shopping}.ts` | |
| `services/nutrition_target_service.dart`, `models/nutrition_target.dart`, `nutrition_review.dart` | `features/nutrition/api/target.ts`, `domain/nutrition/{target,review,healthCoverage}.ts` | |
| `services/diet_service.dart`, `models/diet.dart` | `features/nutrition/api/diet.ts`, `domain/nutrition/dietPreview.ts` | Keeps `request_id` when retrying the same text at the same revision. |
| `supabase/database.types.ts` | `lib/supabase/database.types.ts` | The Flutter copy is out of date (no nutrition tables). I'll write it by hand from the migrations, with no access to production. |

---

## 6. Backend contract

Sources: `lib/supabase/supabase_tables.sql`, `supabase_policies.sql`, the 15
migrations in `lib/supabase/migrations/` (the latest definition of each
function wins), and `supabase/functions/nutrition-assistant/`. Every table has
RLS limited to its owner (`auth.uid()`) and cascades on account deletion.

### 6.1 Tables

**Account and training**

| Table | Columns that matter | App reads | App writes |
| --- | --- | --- | --- |
| `users` | `id` (= auth uid), `name`, `email`, `use_kg` (default true), `sex` (`male`/`female`/`other`/`unspecified`), `birth_date` (DATE), `height_cm`, timestamps | `select * where id` | `update` with **only** `name, sex, birth_date, height_cm, updated_at`. The row is created by the `create_liftcycle_profile` trigger on sign-up. `guard_user_profile` rejects `email`/`use_kg` changes. |
| `exercises` | `name`, `muscle_group` (default "General"), `equipment`, `video_url`, `last_set_intensity_technique`, `warmup_sets`, `working_sets`, `reps_min`, `reps_max`, `early_set_rpe`/`last_set_rpe` (numeric 3,1), `rest_seconds`, `notes` | all for user, by `name` | insert, update (explicit nulls), delete. A delete fails with `23503` if history references it. |
| `programs` | `id` (client UUID), `name`, `session_type_ids` (text[], cycle order), `max_cycles` (null = infinite), `is_active` | all for user, `created_at desc` | insert, update (rename, order, active flag), delete. A delete cascades to sessions and fails with `23503` if there is history. |
| `session_types` | `id` (client UUID), `program_id`, `name`, `label`, `exercise_ids` (text[], order) | all for user | insert (and append its id to `programs.session_type_ids`), update, delete (and remove the id). |
| `workout_logs` | `id` (client UUID), `session_type_id`, `program_id`, `start_time`, `end_time`, `notes`, `is_completed` | paged by 500, `start_time desc, id`; streaks read `start_time` of completed workouts from the last 400 days | **only through `save_workout`**. Flutter's history detail has no delete button, so the app doesn't delete either. |
| `set_logs` | `id` (client UUID), `workout_log_id`, `exercise_id`, `set_number`, `weight` (user unit), `reps`, `rpe` (1–10 or null), `rest_seconds`, `notes`, timestamps | paged by 500: `select *, workout_logs!inner(user_id)` with `workout_logs.user_id = eq.{uid}`, ordered by `id` | **only through `save_workout`**. |
| `body_metrics` | `date` (timestamptz, local midnight), `weight` (user unit), `body_fat` (%), `steps`, `source` (`manual`/`apple_health`) | all for user, `date desc` | insert or update of today's row (manual), and per-day upserts from Health (phase 5). |

**Nutrition**

| Table | Columns that matter | App reads | App writes |
| --- | --- | --- | --- |
| `nutrition_foods` | `id`, `name` (1–200), `unit` ∈ {`g`,`ml`,`porción`}, `base_quantity` > 0, `calories/protein/carbs/fat` 0–1e6 (for `base_quantity`) | all, paged | upsert by `id`, delete |
| `nutrition_entries` | `id` (client UUID), `date` (DATE, local), `meal` ∈ {`Desayuno`,`Comida`,`Cena`,`Snacks`}, `name`, `unit`, `quantity` > 0, nutrient **totals** for the quantity, `source` ∈ {`manual`,`photo_ai`,`label_ai`,`catalog`,`chat_ai`} | by day; by week (meal plan "consumed"); streak dates (400 days); 21–28 day windows for target and progress | upsert by `id` (single and bulk), delete. Any change re-opens the day (trigger). |
| `nutrition_goals` | PK (`user_id`,`date`), `calories` > 0, `protein`, `carbs`, `fat` | the latest goal with `date <= day` | upsert `onConflict: user_id,date` (manual goals); otherwise written by RPCs |
| `nutrition_days` | PK (`user_id`,`date`), `is_complete` | by day; 21–28 day windows | upsert `onConflict: user_id,date` |
| `nutrition_recipes` | `id`, `name`, `servings` (0–10000], `cooked_weight`, `instructions` (≤ 10000), `ingredients` JSONB (1–100 of `{name, unit, quantity>0, calories, protein, carbs, fat}`) | all, paged | upsert by `id`, delete |
| `nutrition_plans` | `id`, `date`, `meal`, `name`, `servings`, `ingredients` (already scaled to the servings), `instructions` | Monday–Sunday; the selected day for the diary | upsert by `id`, delete; also written by RPCs |
| `nutrition_shopping` | PK (`user_id`,`week`,`item_key`), `checked`, `manual_name` | by `week` (Monday) | upsert `onConflict: user_id,week,item_key`, delete |
| `nutrition_coaching` | PK `user_id`, `target_weight_kg` (30–350), `weekly_rate_kg` (0–1), `eligible`, `automatic`, `activity_factor` ∈ {1.2,1.4,1.6,1.8}, `calculated_on`, `calculation` JSONB | `maybeSingle` | manual-mode upsert of `{target_weight_kg, weekly_rate_kg, eligible}`; automatic mode only through `save_nutrition_target` |
| `nutrition_reviews` | PK (`user_id`,`date`), `expenditure`, `nutrients` | the latest | read-only (written by `accept_nutrition_review`) |
| `nutrition_health_energy` | PK (`user_id`,`date`), `basal`, `active`, `coverage` (0–1) | 14-day window | upsert `onConflict: user_id,date` (phase 5) |
| `nutrition_diet_profiles` | PK `user_id`, `preferences` JSONB ≤ 12000 bytes (`objective`, `allergies`, `preferences`, `schedule`, `budget`, `cooking`, `needs`) | through `diet_context` | upsert |
| `nutrition_diet_threads` | PK (`user_id`,`week`), `revision`, `messages`, `proposal`, `proposal_id`, `applied_id`, `last_request`, `base_fingerprint` | through `diet_context` | read-only (written by RPCs and the edge function) |
| `nutrition_scan_usage` | AI quota | not accessible | through the edge function only |

### 6.2 RPCs called by the app

Errors are raised with PostgreSQL `RAISE EXCEPTION`, which PostgREST returns
with code `P0001` and the message text.

| RPC | Params | Returns | Called from | Errors to handle |
| --- | --- | --- | --- | --- |
| `seed_starter_training` | — | `boolean` (true if it seeded) | bootstrap, only when the user has no exercises and no programs; refetch when true | errors are logged and ignored, as in Flutter |
| `save_workout` | `p_workout_id uuid, p_session_type_id uuid, p_program_id uuid, p_start timestamptz, p_end timestamptz, p_sets jsonb, p_use_kg boolean` | void | finish workout, queue sync | `units_changed`; `Invalid workout` (start more than 1 day ahead or **more than 60 days old**); `Invalid session`; `Invalid set`; `Duplicate set ID`; `Set belongs to another workout`; `Expected a nonempty set array`. Retrying a saved workout returns without changes. |
| `change_weight_units` | `p_use_kg boolean` | the `users` row as JSON | Settings units switch | — (idempotent) |
| `delete_user` | — | void | Settings, delete account | `Account not found` |
| `copy_nutrition_week` | `p_source date, p_target date` (both Mondays, different) | void | Meal planner, copy week | `Select different weeks` |
| `accept_nutrition_review` | `p_date date, p_nutrients jsonb {calories, protein, carbs, fat}, p_expenditure numeric` | void | Nutrition progress (manual mode) | `Review already accepted`, `Invalid adjustment`, `Coaching not enabled`, `Automatic review enabled` |
| `save_nutrition_target` | `p_date, p_target, p_rate, p_activity, p_nutrients jsonb, p_calculation jsonb {source, expenditure, weight_kg, weekly_rate_kg, health_days, observed_weekly_rate_kg?, mean_calories?}, p_configure boolean` | void | Calorie target (`p_configure` true); weekly refresh (`false`) | `Invalid target settings`, `Adult profile required`, `Incoherent macros`, `Settings changed` |
| `diet_context` | `p_week date` (Monday) | `{thread, snapshot: {plans, goals, coaching, preferences}, fingerprint}` | Diet screen load and reload | `Invalid week` |
| `apply_diet_proposal` | `p_week, p_proposal uuid, p_today date` | void | Diet, apply | `Proposal replaced`, `Diet changed; ask for a new proposal`, `Adaptation expired or food already logged…`, `Invalid current date` |
| `discard_diet_proposal` | `p_week, p_proposal uuid` | void | Diet, discard | — |

The app never calls `complete_workout` (a legacy function that `save_workout`
calls internally), `save_diet_reply`, `nutrition_logged_dates` or
`reserve_nutrition_scan` (all three used only by the edge function), nor
`diet_snapshot` or the `valid_*` helpers (internal).

The JSON for one set in `p_sets`:
`{id, workout_log_id, exercise_id, set_number, weight, reps, rpe, rest_seconds, notes, created_at, updated_at}`.
`set_number` is the row's position in the exercise, starting at 1, so skipped
rows keep their numbers. The payload has no `user_id`; the queue stores it
next to the payload, not inside it.

### 6.3 Edge function `nutrition-assistant`

`supabase.functions.invoke('nutrition-assistant', { body })` sends a `POST`
with the user's JWT. The body is JSON, at most about 7 MB. Every error is
`{ "error": string }` with a status code, and the app shows that text.

Status codes shared by all modes: `401` "Sign in again", `400` invalid input,
`413` body too large, and `502` "Couldn't complete the request…" when the
function itself fails.

| Mode | Request | Success response | Errors besides the shared ones |
| --- | --- | --- | --- |
| `search` | `{mode, query}` (string, 1–100 chars after trim) | `{products: OFFProduct[]}`, up to 20 | `502` the catalog is unavailable |
| `barcode` | `{mode, query}` matching `^\d{8,14}$` | `{products: [OFFProduct]}`, or `[]` if not found | `400` "Invalid barcode", `502` |
| `plate`, `label` | `{mode, image: "data:image/(jpeg\|png\|webp);base64,…"}` (≤ 6.8 M chars, under 5 MB of image) | `{note: string, items: Item[]}`, up to 20 items | `400` wrong image, `503` not enabled, `429` daily AI limit (20 per UTC day, shared with chats), `422` incomplete, `502` |
| `meal_chat` | `{mode, messages: [{role: "user"\|"assistant", text}]}`: 1–20 messages, each ≤ 2000 chars, ≤ 12000 in total, the last one from `user` | `{reply, note (= reply), meal: "Desayuno"\|"Comida"\|"Cena"\|"Snacks"\|"", items: Item[]}`, up to 30 items. `items` is always the **full current list** for the conversation | `400`, `503`, `429`, `422`, `502` (busy or not understood) |
| `diet_chat` | `{mode, week: "YYYY-MM-DD" (a Monday), today: "YYYY-MM-DD" (± 1 day of the server's UTC date), message (1–3000), revision: int ≥ 0, request_id: uuid, adapt_to_progress: boolean}` | the same shape as `diet_context` | `409` the conversation or menu changed (reload); `422` validation, adaptation not possible, or an incomplete proposal (optional `validation_code`); `429`; `503`; `502` (including a 504 from the model, "took too long") |

Types:

- `Item = {name: string (1–200), unit: "g"|"ml"|"porción", quantity > 0, calories, protein, carbs, fat}`.
  The nutrients are **totals for that quantity**.
- `OFFProduct = {code, product_name, brands, nutriments, nutrition_data_per}`.
  A product becomes a food only if `product_name` is not empty and
  `energy-kcal_100g`, `proteins_100g`, `carbohydrates_100g` and `fat_100g` are
  all numbers. The unit is `ml` if `nutrition_data_per` contains "ml",
  otherwise `g`, with a base of 100.
- **Diet proposal** (`thread.proposal`):
  `{reply, complete_days: string[], recipes: [{name, instructions, ingredients: Item[]}] (one serving each, ≤ 21), changes: [{date, meal, recipe: index or -1 to remove, servings (0,10]}] (≤ 28, one per date and meal), goal: {calories, protein, carbs, fat} | null, adapt_to_progress?: true}`.
  The preview replaces each changed date and meal with the recipe scaled by
  `servings`. `stale` means `thread.base_fingerprint` differs from
  `fingerprint`.

Client timeouts are slightly longer than the server's own upstream timeouts.
The diet chat uses 145 s, as in Flutter. Flutter sets no timeout for the other
modes; I'll use 75 s for photos and 130 s for meal chat. Every response is
validated with zod before use. A response that doesn't match is shown as "Couldn't complete the
request…" and nothing is saved.

---

## 7. Libraries

The versions are the ones bundled with Expo SDK 58 (React Native 0.88, React
19.3), current as of December 2026.

| Need | Choice | Why | Considered and rejected |
| --- | --- | --- | --- |
| Framework | **Expo SDK 58**, CNG, **expo-dev-client** | Development builds from day one, because HealthKit, notifications, the camera and the watch need native modules. | Expo Go (can't load those modules). |
| Routing | **expo-router** | Required. File routes, typed routes, native stacks and tabs. | — |
| Backend | **@supabase/supabase-js** 2.x | The official client. Typed with the hand-written `Database`. | — |
| Session storage | **expo-secure-store** (key) + **expo-crypto** AES-GCM + **expo-sqlite** (ciphertext) | Tokens are never stored in plain text, and there's no Keychain size limit. All three are Expo modules. | Plain AsyncStorage (tokens unencrypted); SecureStore alone (≈ 2 KB per value). |
| Server state | **@tanstack/react-query** 5 | Caching, deduplication, retries, refetch on focus and reconnect, and user-scoped keys that drop stale responses. | Hand-written stores like the Flutter ChangeNotifiers (redoes all of that); RTK Query (more ceremony); SWR (weaker mutations and persistence). |
| Device state | **zustand** 5 | Small, needs no provider, testable outside React, and cheap to update on every keystroke of a set. | Redux Toolkit (boilerplate); React context (re-renders the whole workout on each change). |
| Offline storage | **expo-sqlite** (`kv-store`) | Maintained by Expo and durable (SQLite with WAL), with a **synchronous** API so the draft is written on every change. Real tables are available if the queue ever needs them. | AsyncStorage (async only, an extra dependency); MMKV 4 (fast, but one more native dependency for the same job); WatermelonDB or PowerSync (full sync engines, overkill here; PowerSync needs backend changes). |
| Charts | **victory-native** 44 on **@shopify/react-native-skia** | Maintained, and Skia stays smooth with long histories. Covers line, area, bars and stacked bars (weekly volume by muscle), with press-to-inspect. TypeScript. | react-native-gifted-charts (SVG, slower on long histories, less composable); react-native-chart-kit (unmaintained). |
| Drag to reorder | **react-native-reorderable-list** | Maintained (Nov 2026) and built on Reanimated and Gesture Handler, which the charts already need. | react-native-draggable-flatlist (no release since May 2025). |
| Calendar | Our own month grid with **date-fns** 4 | The Flutter calendar is also custom and small; this avoids a large dependency and its styling. | react-native-calendars. |
| Gradient | **expo-linear-gradient** | The login header's gradient, as in Flutter. | — |
| Icons | Flutter's **Material Icons font**, cut down to the icons in use (`scripts/icon-font`), embedded with the **expo-font** plugin | The same glyphs and code points as the Flutter app, including the outlined and rounded variants it uses. A few KB. | @expo/vector-icons `MaterialIcons` (an older font without `email_outlined`, `home_rounded` and the like; its filled glyphs look different). |
| Date picker | **@react-native-community/datetimepicker** | The iOS calendar for the date of birth, in a bottom sheet with Cancel and OK. | — |
| Validation | **zod** 4 | Validates env, edge-function responses, and stored drafts and queue items when read. | Unchecked casts. |
| IDs | **expo-crypto** `randomUUID()` | Native UUID v4 with no polyfill. | `uuid` plus `react-native-get-random-values`. |
| Notifications | **expo-notifications** | Rest timer (one id, replaced on +30 s, cancelled on skip) and daily reminders. | — |
| Barcode | **expo-camera** `CameraView` with EAN-8, EAN-13, UPC-A and UPC-E | Expo module, the same formats as `mobile_scanner`. | — |
| Photos | **expo-image-picker** + **expo-image-manipulator** | Camera or library, resized to 1600 px and JPEG 0.85 as in Flutter, then checked under 5 MB with the same magic-byte sniffing. | — |
| HealthKit | **@kingstinct/react-native-healthkit** 16 | Actively maintained, with an Expo config plugin and TypeScript. Daily statistics queries for steps and basal/active energy, and sample queries for the coverage calculation. | react-native-health (no release since Oct 2024). |
| Watch | **@bacons/apple-targets** (watch target from the SwiftUI sources) + a **local Expo module** for WCSession | Adds the watch target to CNG without a committed `ios/`. The bridge is about 60 lines of Swift that keep the exact `update` / `fromWatch` protocol the watch app already speaks. | react-native-watch-connectivity (a generic API; kept as a fallback). |
| Web content | **react-native-webview** | Inline YouTube embed (16:9) and the in-app link sheet, as in Flutter. | — |
| Network status | **@react-native-community/netinfo** | Triggers queue sync on reconnect. | — |
| Haptics | **expo-haptics** | Tab taps, starting a session. | — |
| Tests | **jest-expo**, **@testing-library/react-native** 14 | The standard Expo setup. HTTP-level fakes behind the real supabase-js (section 8). | MSW (works, but a `fetch` fake is enough and has fewer moving parts in React Native). |
| Lint and types | **ESLint** 9 flat config with **eslint-config-expo** and **typescript-eslint** (type-aware rules such as `no-floating-promises` and `switch-exhaustiveness-check`), **Prettier**, `tsc --noEmit` | — | — |

TypeScript settings: `strict`, `noUncheckedIndexedAccess`,
`noImplicitOverride`, `noFallthroughCasesInSwitch`. `any` is a lint error.

---

## 8. Testing

### 8.1 How

- **Domain** (`src/domain`): plain Jest, with the Flutter cases ported one by
  one, keeping the same inputs and expected values.
- **Feature api and offline logic**: a small **fake Supabase backend at the
  `fetch` level**, behind the real supabase-js. It records method, path, query
  and body, returns canned responses, and can simulate a dropped connection,
  PostgREST errors, a 1000-row cap and 404/500. Tests assert the exact HTTP
  contract: columns sent, `onConflict`, filters, RPC parameters, and no
  `user_id` in `save_workout`. This is how the Flutter tests work with their
  local HTTP server.
- **Screens**: React Native Testing Library with mocked native modules
  (sqlite kv, secure store, notifications, camera, HealthKit, watch module).
  Flutter's "small phone, large text" sweeps become render tests at large
  font scale; RNTL can't detect overflow, so they only prove nothing throws.
- **Not ported:** the SQL suites (`test/*.sql`), the Deno tests and the Python
  bridge test. They test server code that we don't change. What they assert
  becomes client-side assertions instead (section 6).
- **Commands:** `npm run lint`, `npm run typecheck`, `npm test`, and
  `npm run check` for all three. CI runs `check`, `expo-doctor` and
  `expo prebuild -p ios --no-install` (which proves the config plugins
  generate a project).

### 8.2 Flutter tests mapped to Jest

| Flutter test | Cases | RN test | Phase |
| --- | --- | --- | --- |
| `account_test.dart` :102 | profile update sends exactly the 5 columns; a null height is sent as null | `features/account/profile.test.ts` | 2 |
| `account_test.dart` :124, :146 | a failed `delete_user` keeps the session and local data; success → wipe this user's keys only, sign out (404 tolerated), drop only this user's queue | `features/account/deleteAccount.test.ts` | 2 |
| `ui_test.dart` :80 | all 5 tabs render in light and dark, at 320 pt and large text | `app/(app)/(tabs)/tabs.test.tsx` | 2 (shell), 3–4 (content) |
| `training_helpers_test.dart` :19 | `suggestedWeight`: 62.5 kg; null when a set missed the top; 140 lb; empty; no `reps_max` | `domain/training/progression.test.ts` | 3 |
| `training_helpers_test.dart` :44 | rest timer: start 90 → 89–90 s; +30 → 119–120 s; skip; start(0) does nothing | `features/training/restTimer.test.ts` | 3 |
| `data_integrity_test.dart` :38 | history over the 1000-row cap loads every page (1002 workouts, 2140 sets), uses the inner join and `id` order, and previous marks skip the newest workout without that exercise | `features/training/api/workouts.test.ts`, `domain/training/hints.test.ts` | 3 |
| `data_integrity_test.dart` :90, :110 | `PGRST204` fails once, with no retry; updates send explicit nulls | `features/training/api/exercises.test.ts` | 3 |
| `data_integrity_test.dart` :123, :170, :225 | `save_workout` payload and idempotent retry; offline → queued, kept in history, synced by a fresh instance; a server rejection is not queued and is removed | `features/training/offline/sync.test.ts` | 3 |
| `ui_test.dart` :158, :199, :261 | "Start session" opens the right workout with Reduce Motion; the exercise card works at large text; previous marks are hints, not values; `62,5` → 62.5 | `features/training/**/*.test.tsx` | 3 |
| `screenshots_test.dart` | smoke render of every tab and a workout with demo data | `test/smoke.test.tsx` (no screenshot files) | 3–4 |
| `nutrition_test.dart` :25 | `forQuantity`, `withQuantity`, totals, invalid quantities throw, `isValid`, comma decimals, local dates | `domain/nutrition/nutrients.test.ts` | 4 |
| `nutrition_test.dart` :63, :82 | editor: `250,5` → 325.65 kcal; a retry reuses the entry id; editing the quantity rescales the snapshot and allows manual fixes | `features/nutrition/diary/FoodEditor.test.tsx` | 4 |
| `data_integrity_test.dart` :254 | foods paged by 500; goal `lte` date, desc, limit 1; a load after sign-out is ignored | `features/nutrition/api/diary.test.ts` | 4 |
| `nutrition_review_test.dart` :7, :48, :68 | recipe per serving and per 100 g cooked; shopping grouping and keys; plan → entry; Open Food Facts mapping (ml, missing macros); weekly review estimator | `domain/nutrition/{recipes,shopping,catalog,review}.test.ts` | 4 |
| `nutrition_target_test.dart` (5 groups) | Mifflin–St Jeor; Health energy rules; rejecting stale, duplicate or partial days; adults only; rate cap; coverage union | `domain/nutrition/{target,healthCoverage}.test.ts` | 4 |
| `nutrition_target_ui_test.dart` | form fits a small screen; "Enter a weight between 30 and 350 kg" | `features/nutrition/target/*.test.tsx` | 4 |
| `meal_plan_ui_test.dart` | the detail screen logs nothing; "Log as eaten" with 1 of 2 servings saves entry `plan` at 200 kcal and shows "Logged"; shopping shows 200 g | `features/nutrition/plan/*.test.tsx` | 4 |
| `meal_chat_test.dart` | a failed send restores the text; a correction sends the whole conversation; saves as `chat_ai` / `Cena`; a photo estimate opens in chat | `features/nutrition/chat/*.test.tsx` | 4 |
| `diet_test.dart` | preview replaces only the requested slots and scales them; chat doesn't apply; needs form requires allergies; "Adapt menu to my progress" previews without applying | `domain/nutrition/dietPreview.test.ts`, `features/nutrition/diet/*.test.tsx` | 4 |
| `watch_session_test.dart` | the workout publishes the next set; `completeSet` fills it and starts rest; closing publishes `{active:false}` | `features/watch/*.test.tsx` | 5 |

**New tests for gaps in the Flutter suite:**

- streaks (today, yesterday, gaps);
- next session with `max_cycles` and with sessions missing from the cycle;
- draft expiry after 12 h and unreadable drafts;
- the connection-versus-rejection classifier;
- the 60-day limit on queued workouts;
- edge-function error parsing per status code;
- image type sniffing;
- the database-value ↔ label mapping;
- the reminder schedule;
- Health → `body_metrics` mapping (lb conversion, body fat as a fraction becoming %, per-day merge).

---

## 9. Phases and acceptance criteria

Each phase has its own branch and PR against `main`, and nothing is merged
without your go-ahead. Before each feature I re-read its Flutter screen,
service and tests and port the tests first. Every PR has to pass
`npm run check` in CI and includes a "how to try it" section.

### Phase 1: Scaffolding (`phase-1-scaffolding`)

**Scope**

- Expo SDK 58 app with TypeScript, expo-router and expo-dev-client;
  `app.config.ts` with the bundle ID and name from decision 1, iOS only.
- Node 22 pinned in `.nvmrc`; `ios/` ignored.
- Strict `tsconfig`, the `@/` alias, ESLint, Prettier, Jest (jest-expo) and RNTL with
  setup mocks; scripts `lint`, `typecheck`, `test`, `check`.
- `src/config/env.ts` (zod). `.env` with `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` copied from `supabase_config.dart`;
  `.env.example` without values.
- Supabase client with encrypted session storage and `AppState` refresh;
  hand-written `database.types.ts`; error classifier; `selectAll` paging; the
  `fetch`-level fake for tests.
- Theme tokens (light/dark) and base UI primitives. Placeholder login and tab
  routes.
- GitHub Actions `ci.yml` on PRs and pushes to `main`: `npm ci`, `check`,
  `expo-doctor`, `expo prebuild -p ios --no-install`.
- GitHub Actions `ios-simulator.yml` on PRs (macOS): prebuild, build for the
  simulator, run the Maestro flows in `.maestro/` and upload the screenshots.
- `CLAUDE.md` (contracts, commands, rules) and `README.md` (how to make and run
  a development build).

**Acceptance criteria**

- `npm run check` passes locally and in CI on the PR.
- `expo-doctor` reports no problems; `expo prebuild -p ios` generates a project
  with the chosen bundle ID.
- The app builds for the iOS simulator in CI and the Maestro smoke flow
  shows the placeholder screen (screenshot attached to the run).
- `.env` is not tracked, and the anon key appears in no tracked file. No
  `service_role` string anywhere.
- A test shows the session round-trips through the encrypted storage, and that
  the stored value is not plain text.

### Phase 2: Account (`phase-2-account`)

**Scope**

- Login and register: validation, error texts, the email-confirmation path.
- Auth gate and redirects; splash.
- Bootstrap: load the profile; call `seed_starter_training` when the user has
  no exercises and no programs.
- The five-tab shell with placeholders.
- Settings:
  - Account: name, sign out.
  - Personal details: sex, birth date, height. Weight, body fat and steps go to
    today's `body_metrics` row.
  - "Use kilograms" through `change_weight_units`.
  - About.
  - Delete account.
- `wipeUser`.

**Acceptance criteria**

- Signing in with an existing account (decision 4) shows the same profile as
  the Flutter app. The session survives an app restart.
- A new account gets "Full Body (starter)": the RPC returns true once, and the
  Today placeholder shows the active program's name.
- Saving the profile sends only the five columns (Jest), and the change shows
  in the Flutter app.
- Switching kg → lb → kg goes through the RPC. The Flutter app shows the same
  converted weights, and no weight is written by the client.
- Deleting the throwaway account returns to login, the old password no longer
  works, and no local key for that user is left (Jest and a manual check).
- The ported account tests pass.

### Phase 3: Training with offline mode (`phase-3-training`)

**Scope**

- **Today:** next session in the cycle (including `max_cycles` and "Cycle
  complete"), the week strip, workout and meal streaks, last 7 days, weight,
  recent sessions, today's calories (steps plus workout) and the steps quick
  add.
- **Program:** create, switch and delete programs; add, edit and delete
  sessions with the order editor.
- **Exercise library:** create, edit, swipe to delete, history-protected
  delete messages.
- **Workout:**
  - draft restore and rows per exercise;
  - previous marks, matched by row;
  - progression hint (+2.5 kg or +5 lb);
  - rest timer with notification, +30 s and skip;
  - finish with the partial-sets dialog, `units_changed`, cancel;
  - video (YouTube inline or web sheet).
- **Offline queue** and sync triggers (3.4); the History banner with Retry.
- **History:** calendar, day sheet, list, workout detail with kcal estimate.
- **Progress:** date range and session filters; per-exercise top set,
  estimated 1RM, tonnage, RPE and rep PRs at a weight; workout tonnage, RPE and
  fatigue; body weight, body fat, steps and kcal from steps; weekly volume by
  muscle group.

**Acceptance criteria**

- A full workout in the simulator:
  1. Start, and enter sets with comma decimals.
  2. The rest notification fires with the app in the background.
  3. Finish. The workout shows in History and the calendar, and the Flutter
     app shows it with the same ids, units and sets.
- Killing the app mid-workout and reopening it within 12 h restores the draft.
- **Offline:**
  - Finishing offline queues the workout and shows the banner.
  - Coming back online or to the foreground uploads it once; no duplicate sets
    after a retry (Jest and manual).
- **In lb:** hints, the +5 lb suggestion and charts use lb. Changing units
  during a workout shows the `units_changed` message on finish.
- Deleting an exercise, session or program with history shows the
  "has history" message, and the history is intact.
- For a sample exercise, the charts' values match the Flutter app's for the
  same account and range.
- The ported training tests and the new gap tests pass.

### Phase 4: Food (`phase-4-food`)

**Scope**

- **Food tab:**
  - day plan, summary against the goal;
  - log, edit, copy and delete entries;
  - save as food, repeat from the previous day, day complete;
  - My foods.
- **Search or scan:**
  - Open Food Facts search, barcode scanner with manual code entry;
  - photo of a plate or label from the camera or the library;
  - the AI review (meal for all items, edit, remove or add items, fix by chat,
    confirm in one bulk upsert with stable ids).
- **Meal chat.**
- **Nutrition progress:** weight chart; manual coaching and the weekly review.
- **Calorie target:** the profile and Health calculation, saving the target.
  The "Connect Apple Health" button comes in phase 5.
- **Meal planner:**
  - weekly menu, plan dialog, copy week;
  - log as eaten, with the plan id as the entry id;
  - recipes with the recipe editor;
  - shopping list with manual items.
- **Planned meal detail** with tips.
- **Diet creator:**
  - "My needs" form;
  - chat, with the same `request_id` reused on retry;
  - proposal preview with daily totals, apply and discard;
  - "Adapt menu to my progress", stale detection.
- The weekly target refresh when Food or Diet opens. It uses Health data only
  once phase 5 is in.

**Acceptance criteria**

- An entry logged in the app shows in the Flutter app with the Spanish meal
  value and the `porción` unit, and the other way round.
- Retrying a save after a network failure doesn't duplicate entries, foods,
  plans or AI items.
- Search returns only products with complete macros. Entering a barcode by
  hand finds the product. The simulator has no camera, so the scanner itself
  is checked on a device by you.
- A photo from the simulator's library is analysed and reviewed before
  saving. A `429` shows the daily-limit message.
- A diet proposal doesn't change the menu until applied. After a manual menu
  edit, the proposal shows as stale and "Apply" is disabled.
- The ported nutrition, meal plan, chat and diet tests pass.

### Phase 5: Health, reminders and Apple Watch (`phase-5-health-watch`)

**Scope**

- **HealthKit** (config plugin, entitlement, usage strings copied from the
  Flutter `Info.plist`):
  - permission for weight, body fat, steps, and basal and active energy;
  - 90-day sync into `body_metrics`: weight converted to the user's unit, body
    fat as a fraction becomes %, daily steps, one row per local day;
  - 14 days of energy (daily statistics excluding manually entered samples,
    plus coverage from basal sample intervals) upserted into
    `nutrition_health_energy`;
  - the Settings row, the target screen button, and the silent weekly refresh,
    which never prompts.
- **Reminders:**
  - workout at 20:00 and meals at 21:00, only on days without activity;
  - 21 days ahead, the same notification ids, reconciled on every refresh;
  - per-user flags; cancelled on sign-out.
- **Apple Watch:**
  - the SwiftUI sources are copied into `targets/watch` with bundle ID
    `<bundle id>.watchkitapp`; the Flutter repo is not touched;
  - the local Expo module bridges WCSession with the same protocol:
    - phone to watch: an `update` application context
      `{active, workoutId, session, unit, done, total, restEndsAt, exercise:{id, name, setId, setNumber, totalSets, isWarmup, previousWeight, previousReps, suggestedWeight, repsMin}}`;
    - watch to phone: `completeSet` and `skipRest`;
  - the workout screen publishes on every change and handles the events.
- A macOS CI job builds the iPhone app with the watch app embedded, unsigned,
  and checks that the versions match, like the Flutter `watch-build.yml`.

**Acceptance criteria**

- With sample data in the simulator's Health app, sync imports weight and
  steps. With lb selected, the stored weight equals the source value converted
  to lb.
- The calorie target uses the `apple_health` source when there are 7 valid
  recent days, and otherwise falls back to the profile.
- Reminders are scheduled only for days without activity and disappear when
  turned off or on sign-out (inspected through the scheduled notifications).
- On a paired watch simulator, the watch shows the current set. "Set done"
  fills the set on the phone and starts the rest countdown on both. Closing
  the workout clears the watch.
- The ported watch test passes, and the unsigned iPhone + watch build passes in
  CI.

---

## 10. Deviations from the Flutter app

Following "everything the same as the current app", the only changes are
small ones that don't change behaviour:

1. **Exercises in the workout detail are ordered** by the session's exercise
   order. In Flutter the order is undefined, and weights print as raw doubles;
   here they are formatted like everywhere else.
2. **Platform widgets:** React Native has no Material widgets, so the Material
   ones the Flutter app shows on iOS (outlined text fields with floating
   labels, the switch, the navigation bar) are rebuilt to Flutter's
   measurements and checked against renders of the Flutter screens
   (`scripts/flutter-reference`). The date picker and the share/permission
   dialogs are the iOS ones, and the Sex dropdown opens its options in a
   bottom sheet instead of Material's popup menu.
3. **About** opens an iOS alert with the same name, version and text as
   Flutter's `showAboutDialog`, without its "View licenses" page.

These are kept on purpose, even though they could look like gaps:

- There is no RPE input in the workout. The saved RPE is copied from the
  previous mark, as in Flutter, so the RPE charts behave the same.
- There is no password-reset screen and no history delete button, because the
  Flutter UI has neither.
- The rep-PR tolerance (±0.5) is compared in the stored unit, as in Flutter.

---

## 11. Risks and notes

- **No macOS here.** "Verified in the simulator" means the CI job built the
  app and its Maestro flows passed, and that I reviewed the screenshots.
  Anything the simulator can't do (camera, real Health data, a real watch)
  needs your check on a device.
- **Queued workouts expire after 60 days.** `save_workout` rejects a start
  time more than 60 days old, so a workout queued for that long is rejected
  for good. The banner shows it, as in Flutter.
- **Both apps on one phone.** They don't share local data: each app uploads
  only its own queue, and each schedules its own reminders. With reminders on
  in both, they would fire twice.
- **Watch pairing.** A watch app pairs with one iPhone app, so the RN app ships
  its own copy of the watch app (a new bundle ID). The Flutter watch app keeps
  working with the Flutter app.
- **HealthKit details.** The Flutter plugin filters out manual entries with
  `RecordingMethod.manual`. The RN version does the same with the
  `HKWasUserEntered` metadata, and the coverage results are checked against
  real data in phase 5.
- **Time-sensitive notifications** need an entitlement the Flutter app doesn't
  have either. The rest notification is a normal one unless you add the
  entitlement.
- **Large PRs.** Phases 3 and 4 are big. They stay one branch and PR each, as
  you asked, with one commit per feature so they can be reviewed in steps.
- **Minimum iOS version.** Expo SDK 58 sets it (higher than the Flutter app's
  iOS 14). The exact value is confirmed in phase 1.
