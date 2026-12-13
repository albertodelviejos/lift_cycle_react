/**
 * Phase 2 acceptance checks against the real backend, using the app's own API modules.
 *
 * Run with a THROWAWAY account only: the last step deletes it. Two steps, because the project
 * requires email confirmation:
 *   E2E_STEP=signup  creates the account (then confirm it from the email);
 *   (default)        signs in, checks everything, and deletes the account.
 */
import { QueryClient } from '@tanstack/react-query';
import { memorySessionStorage } from '@test/fakeSupabase';

import { parseEnv } from '@/config/env';
import { deleteAccount, signIn, signUp } from '@/features/account/auth';
import { changeWeightUnits, fetchProfile, updateProfile } from '@/features/account/profile';
import { runStarterBootstrap } from '@/features/account/queries';
import { fetchBodyMetrics, upsertTodayMetric } from '@/features/body/metrics';
import { activeProgram, fetchExercises, fetchPrograms } from '@/features/training/api/catalog';
import { dateKeyOf, localDateKey } from '@/lib/dates';
import { createMemoryStore, userKey, type KeyValueStore } from '@/lib/storage/kv';
import { createSupabaseClient, type AppSupabaseClient } from '@/lib/supabase/client';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const email = text(process.env.E2E_EMAIL);
const password = text(process.env.E2E_PASSWORD);
const step = text(process.env.E2E_STEP) || 'verify';
const env = parseEnv({
  EXPO_PUBLIC_SUPABASE_URL: text(process.env.EXPO_PUBLIC_SUPABASE_URL),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: text(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
});

if (email === '' || password === '') throw new Error('Set E2E_EMAIL and E2E_PASSWORD.');

/** Node's fetch, from e2e/environment.js (Expo's fetch is stubbed in Jest). */
const nodeFetch = (globalThis as { __NODE_FETCH__?: typeof fetch }).__NODE_FETCH__;
if (!nodeFetch) throw new Error('Run with jest.e2e.config.js (npm run e2e:account).');

function newClient(sessionStore: KeyValueStore): AppSupabaseClient {
  return createSupabaseClient({
    url: env.supabaseUrl,
    anonKey: env.supabaseAnonKey,
    storage: memorySessionStorage(sessionStore),
    fetch: nodeFetch,
    autoRefreshToken: false,
  });
}

const describeSignup = step === 'signup' ? describe : describe.skip;
const describeVerify = step === 'signup' ? describe.skip : describe;

describeSignup('sign-up', () => {
  it('creates the account and asks for email confirmation', async () => {
    await expect(signUp(newClient(createMemoryStore()), email, password)).resolves.toEqual({
      signedIn: false,
    });
  });
});

describeVerify('phase 2 on the real backend', () => {
  const sessionStore = createMemoryStore();
  let client: AppSupabaseClient;
  let userId = '';

  it('signs in, and the session survives an app restart', async () => {
    client = newClient(sessionStore);
    await signIn(client, email, password);
    const restarted = newClient(sessionStore);
    const { data } = await restarted.auth.getSession();
    expect(data.session?.user.email).toBe(email.trim().toLowerCase());
    userId = data.session?.user.id ?? '';
    client = restarted;
  });

  it('reads the profile', async () => {
    const profile = await fetchProfile(client, userId);
    expect(profile).toMatchObject({ id: userId, email: email.trim().toLowerCase() });
  });

  it('seeds the starter program once', async () => {
    // A re-run after a partial run finds the account already seeded: the RPC then returns false.
    const empty =
      (await fetchExercises(client, userId)).length === 0 &&
      (await fetchPrograms(client, userId)).length === 0;
    const cache = () =>
      new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    await expect(runStarterBootstrap(client, cache(), userId)).resolves.toBe(empty);
    await expect(runStarterBootstrap(client, cache(), userId)).resolves.toBe(false);
    expect(activeProgram(await fetchPrograms(client, userId))?.name).toBe('Full Body (starter)');
    expect((await fetchExercises(client, userId)).length).toBeGreaterThan(0);
  });

  it('saves the profile without touching the email or the unit', async () => {
    const before = await fetchProfile(client, userId);
    if (!before) throw new Error('No profile');
    await updateProfile(client, before, {
      name: 'Lift Cycle RN test',
      sex: 'other',
      birth_date: '1990-05-04',
      height_cm: 180.5,
    });
    expect(await fetchProfile(client, userId)).toMatchObject({
      name: 'Lift Cycle RN test',
      sex: 'other',
      birth_date: '1990-05-04',
      height_cm: 180.5,
      email: before.email,
      use_kg: before.use_kg,
    });
  });

  it("writes today's body metric, then updates the same row", async () => {
    const today = localDateKey(new Date());
    const isToday = (row: { date: string }) => dateKeyOf(row.date) === today;
    let metrics = await fetchBodyMetrics(client, userId);
    await upsertTodayMetric(client, userId, metrics, { weight: 80, bodyFat: 18, steps: 5000 });
    metrics = await fetchBodyMetrics(client, userId);
    expect(metrics.filter(isToday)).toHaveLength(1);

    await upsertTodayMetric(client, userId, metrics, { weight: 81, bodyFat: null, steps: null });
    metrics = await fetchBodyMetrics(client, userId);
    expect(metrics.filter(isToday)).toHaveLength(1);
    expect(metrics.find(isToday)).toMatchObject({
      weight: 81,
      body_fat: 18,
      steps: 5000,
      source: 'manual',
    });
  });

  it('converts weights on the server when switching kg → lb → kg', async () => {
    const lb = await changeWeightUnits(client, false);
    expect(lb.use_kg).toBe(false);
    const inLb = (await fetchBodyMetrics(client, userId))[0]?.weight ?? 0;
    expect(inLb).toBeCloseTo(81 * 2.20462, 0);

    const kg = await changeWeightUnits(client, true);
    expect(kg.use_kg).toBe(true);
    expect((await fetchBodyMetrics(client, userId))[0]?.weight ?? 0).toBeCloseTo(81, 1);
  });

  it('deletes the account, wipes only its local data, and the password stops working', async () => {
    const other = '00000000-0000-4000-8000-0000000000aa';
    const store = createMemoryStore({
      [userKey('queue', userId)]: '[]',
      [userKey('draft', userId, 'session')]: '{}',
      [userKey('queue', other)]: '[]',
    });

    await deleteAccount(client, store, userId);

    expect(store.dump()).toEqual({ [userKey('queue', other)]: '[]' });
    expect((await client.auth.getSession()).data.session).toBeNull();
    await expect(signIn(newClient(createMemoryStore()), email, password)).rejects.toMatchObject({
      error: { kind: 'auth' },
    });
  });
});
