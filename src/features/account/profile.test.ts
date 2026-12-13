import { createFakeBackend, createTestClient, postgrestError } from '@test/fakeSupabase';
import { profileRow, signedInClient, USER_ID } from '@test/fixtures';

import {
  EDITABLE_PROFILE_COLUMNS,
  changeWeightUnits,
  fetchProfile,
  profileSchema,
  updateProfile,
} from './profile';

describe('profile', () => {
  // account_test.dart: "profile saves never send the email or the weight unit"
  it('saves only the editable columns, and a null height is sent as null', async () => {
    const { backend, client } = await signedInClient();
    backend.on('PATCH', '/rest/v1/users', { status: 204 });
    const profile = profileRow({ use_kg: false, height_cm: 180, sex: 'male' });
    const now = new Date('2026-12-13T10:00:00Z');

    const saved = await updateProfile(
      client,
      profile,
      { name: 'Renamed', sex: 'male', birth_date: '1990-05-04', height_cm: null },
      now,
    );

    const [request] = backend.requestsTo('/rest/v1/users');
    expect(request?.method).toBe('PATCH');
    expect(request?.query.get('id')).toBe(`eq.${USER_ID}`);
    const body = request?.body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual([...EDITABLE_PROFILE_COLUMNS].sort());
    expect(body).toEqual({
      name: 'Renamed',
      sex: 'male',
      birth_date: '1990-05-04',
      height_cm: null,
      updated_at: '2026-12-13T10:00:00.000Z',
    });
    // The returned profile replaces the cached one; email and unit stay as they were.
    expect(saved).toEqual({
      ...profile,
      name: 'Renamed',
      birth_date: '1990-05-04',
      height_cm: null,
      updated_at: '2026-12-13T10:00:00.000Z',
    });
  });

  it('throws when the server rejects the update', async () => {
    const { backend, client } = await signedInClient();
    backend.on('PATCH', '/rest/v1/users', postgrestError('42501', 'permission denied', 403));
    await expect(
      updateProfile(client, profileRow(), {
        name: 'x',
        sex: null,
        birth_date: null,
        height_cm: null,
      }),
    ).rejects.toMatchObject({ error: { kind: 'postgrest', code: '42501' } });
  });

  it('changes units only through change_weight_units and takes the returned row', async () => {
    const { backend, client } = await signedInClient();
    backend.on('POST', '/rest/v1/rpc/change_weight_units', {
      body: profileRow({ use_kg: false }),
    });

    const profile = await changeWeightUnits(client, false);

    expect(backend.requests.map((r) => `${r.method} ${r.path}`)).toEqual([
      'POST /auth/v1/token',
      'POST /rest/v1/rpc/change_weight_units',
    ]);
    expect(backend.requestsTo('/rest/v1/rpc/change_weight_units')[0]?.body).toEqual({
      p_use_kg: false,
    });
    expect(profile.use_kg).toBe(false);
  });

  it('reads the profile by id, defaulting the unit to kg like the Flutter model', async () => {
    const backend = createFakeBackend();
    backend.on('GET', '/rest/v1/users', { body: { ...profileRow(), use_kg: null } });
    const profile = await fetchProfile(createTestClient(backend), USER_ID);

    expect(backend.requests[0]?.query.get('id')).toBe(`eq.${USER_ID}`);
    expect(profile?.use_kg).toBe(true);
  });

  it('accepts optional columns the row may not carry', () => {
    const { sex: _sex, birth_date: _birth, height_cm: _height, ...row } = profileRow();
    expect(profileSchema.parse(row)).toMatchObject({
      sex: null,
      birth_date: null,
      height_cm: null,
    });
  });
});
