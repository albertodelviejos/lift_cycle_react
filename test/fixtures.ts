import type { Profile } from '@/features/account/profile';
import type { BodyMetric } from '@/features/body/metrics';
import type { Program } from '@/features/training/api/catalog';

import { createFakeBackend, createTestClient, fakeSession, type FakeBackend } from './fakeSupabase';

export const USER_ID = '11111111-1111-4111-8111-111111111111';
export const OTHER_ID = '22222222-2222-4222-8222-222222222222';

export function profileRow(overrides: Partial<Profile> = {}): Profile {
  return {
    id: USER_ID,
    name: 'Me',
    email: 'me@example.test',
    use_kg: true,
    sex: null,
    birth_date: null,
    height_cm: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function metricRow(overrides: Partial<BodyMetric> = {}): BodyMetric {
  return {
    id: 'metric-1',
    user_id: USER_ID,
    date: '2026-12-01T00:00:00+00:00',
    weight: null,
    body_fat: null,
    steps: null,
    source: 'manual',
    created_at: '2026-12-01T08:00:00Z',
    updated_at: '2026-12-01T08:00:00Z',
    ...overrides,
  };
}

export function programRow(overrides: Partial<Program> = {}): Program {
  return {
    id: 'program-1',
    user_id: USER_ID,
    name: 'Full Body (starter)',
    session_type_ids: [],
    max_cycles: null,
    is_active: true,
    created_at: '2026-12-01T08:00:00Z',
    updated_at: '2026-12-01T08:00:00Z',
    ...overrides,
  };
}

/** A fake backend and a real client already signed in as `userId`. */
export async function signedInClient(userId = USER_ID, backend: FakeBackend = createFakeBackend()) {
  backend.on('POST', '/auth/v1/token', { body: fakeSession(userId, 'me@example.test') });
  const client = createTestClient(backend);
  const { error } = await client.auth.signInWithPassword({
    email: 'me@example.test',
    password: 'secret',
  });
  if (error) throw error;
  return { backend, client };
}
