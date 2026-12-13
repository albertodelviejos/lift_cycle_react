# Lift Cycle (React Native)

An iPhone reimplementation of [Lift Cycle](https://github.com/albertodelviejos/lift_cycle)
with Expo and TypeScript, using the same Supabase backend as the Flutter app.

Work is in progress, in phases. See [docs/PLAN.md](docs/PLAN.md) for the plan
and [CLAUDE.md](CLAUDE.md) for the contracts and checks.

## Requirements

- Node 22 (see `.nvmrc`)
- For the iOS app: macOS with Xcode 26 and the iOS simulator

## Setup

```bash
npm ci
cp .env.example .env
```

Fill in `.env` with the Supabase project URL and the **anon** key (the values
in `lib/supabase/supabase_config.dart` of the Flutter repo). Never use a service
role key.

## Checks

```bash
npm run check
```

Runs ESLint, Prettier, `tsc --noEmit`, Jest and a scan for committed secrets.

## Development build

The app uses native modules, so it runs in a development build, not Expo Go.

```bash
npx expo run:ios
```

This generates `ios/` (not committed), builds the app with the dev client,
installs it in the simulator and starts Metro. Afterwards, `npm start`
reconnects to the installed build.

Signed builds and TestFlight uploads are done by hand.

## CI

- **CI** (Linux): `npm run check`, `expo-doctor` and `expo prebuild`.
- **iOS simulator** (macOS): builds the app for the simulator, runs the
  [Maestro](https://maestro.mobile.dev) flows in `.maestro/` in light and dark
  mode, and uploads screenshots as the `ios-simulator` artifact.

## License

[MIT](LICENSE) © 2026 Alberto del Viejo
