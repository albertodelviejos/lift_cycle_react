import { fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { postgrestError, type FakeBackend } from '@test/fakeSupabase';
import {
  metricRow,
  OTHER_ID,
  profileRow,
  programRow,
  signedInClient,
  USER_ID,
} from '@test/fixtures';
import { renderApp } from '@test/renderApp';

import type { Profile } from '@/features/account/profile';
import { ageInYears, localMidnightTimestamp } from '@/lib/dates';
import { createMemoryStore, userKey } from '@/lib/storage/kv';

/** An ISO timestamp taken while the test ran. */
const isoNow: unknown = expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

async function openSettings({
  profile = profileRow(),
  metrics = [metricRow({ weight: 80.25, body_fat: 18, steps: 6500 })],
}: { profile?: Profile; metrics?: ReturnType<typeof metricRow>[] } = {}) {
  const { backend, client } = await signedInClient();
  backend.on('GET', '/rest/v1/users', { body: profile });
  backend.on('GET', '/rest/v1/exercises', { body: [] });
  backend.on('GET', '/rest/v1/programs', { body: [programRow()] });
  backend.on('GET', '/rest/v1/body_metrics', { body: metrics });
  const store = createMemoryStore({
    [userKey('queue', USER_ID)]: '[]',
    [userKey('queue', OTHER_ID)]: '[]',
  });
  const user = userEvent.setup();
  await renderApp({ supabase: client, store }, { initialUrl: '/settings' });
  await screen.findByText(profile.email);
  return { backend, client, store, user };
}

function sent(backend: FakeBackend, path: string, method: string) {
  return backend.requestsTo(path).filter((request) => request.method === method);
}

describe('settings: account', () => {
  it('saves the name with only the editable columns', async () => {
    const { backend, user } = await openSettings({
      profile: profileRow({ sex: 'female', height_cm: 165, birth_date: '1990-05-04' }),
    });
    backend.on('PATCH', '/rest/v1/users', { status: 204 });
    const field = screen.getByTestId('settings-name');

    await user.clear(field);
    await user.press(screen.getByTestId('settings-save-name'));
    expect(screen.getByText("Name can't be empty")).toBeOnTheScreen();

    await user.type(field, '  Ana  ');
    await user.press(screen.getByTestId('settings-save-name'));

    expect(await screen.findByText('Profile updated')).toBeOnTheScreen();
    expect(sent(backend, '/rest/v1/users', 'PATCH')[0]?.body).toEqual({
      name: 'Ana',
      sex: 'female',
      birth_date: '1990-05-04',
      height_cm: 165,
      updated_at: isoNow,
    });
    expect(screen.getByTestId('account-name')).toHaveTextContent('Ana');
  });

  it('says so when the name could not be saved', async () => {
    const { backend, user } = await openSettings();
    backend.on('PATCH', '/rest/v1/users', postgrestError('42501', 'denied', 403));
    await user.press(screen.getByTestId('settings-save-name'));
    expect(await screen.findByText("Couldn't save profile")).toBeOnTheScreen();
  });

  it('signs out to the login screen', async () => {
    const { backend, client, user } = await openSettings();
    backend.on('POST', '/auth/v1/logout', { status: 204 });
    await user.press(screen.getByText('Sign out'));
    expect(await screen.findByText('Welcome back')).toBeOnTheScreen();
    expect((await client.auth.getSession()).data.session).toBeNull();
  });
});

describe('settings: personal details', () => {
  it('fills the fields from the profile and the latest metric', async () => {
    await openSettings({
      profile: profileRow({ height_cm: 181.5, birth_date: '1990-12-14', sex: 'male' }),
    });
    expect(screen.getByTestId('settings-height')).toHaveDisplayValue('181.5');
    expect(await screen.findByDisplayValue('80.3')).toBe(screen.getByTestId('settings-weight'));
    expect(screen.getByTestId('settings-body-fat')).toHaveDisplayValue('18');
    expect(screen.getByTestId('settings-steps')).toHaveDisplayValue('6500');
    expect(screen.getByText('1990-12-14')).toBeOnTheScreen();
    const age = ageInYears(new Date(1990, 11, 14), new Date());
    expect(screen.getByText(`${age} yrs`)).toBeOnTheScreen();
    expect(screen.getByText('Male')).toBeOnTheScreen();
  });

  it('stops at the first invalid value', async () => {
    const { backend, user } = await openSettings();
    await user.type(screen.getByTestId('settings-height'), '300');
    await user.press(screen.getByTestId('settings-save-details'));
    expect(screen.getByText('Invalid height (use cm: 50–260)')).toBeOnTheScreen();

    await user.clear(screen.getByTestId('settings-height'));
    await user.clear(screen.getByTestId('settings-steps'));
    await user.type(screen.getByTestId('settings-steps'), '12.5');
    await user.press(screen.getByTestId('settings-save-details'));
    expect(screen.getByText('Invalid steps (0–200000)')).toBeOnTheScreen();
    expect(sent(backend, '/rest/v1/users', 'PATCH')).toHaveLength(0);
  });

  it("saves the profile, then today's metric, keeping values left empty", async () => {
    const { backend, user } = await openSettings({
      profile: profileRow({ height_cm: 170, sex: 'other' }),
    });
    backend.on('PATCH', '/rest/v1/users', { status: 204 });
    backend.on('POST', '/rest/v1/body_metrics', { status: 201 });
    await screen.findByDisplayValue('6500');

    await user.clear(screen.getByTestId('settings-height'));
    await user.clear(screen.getByTestId('settings-weight'));
    await user.type(screen.getByTestId('settings-weight'), '79,5');
    await user.press(screen.getByTestId('settings-save-details'));

    expect(await screen.findByText('Details saved')).toBeOnTheScreen();
    // An empty height keeps the stored one, as in the Flutter app.
    expect(sent(backend, '/rest/v1/users', 'PATCH')[0]?.body).toEqual({
      name: 'Me',
      sex: 'other',
      birth_date: null,
      height_cm: 170,
      updated_at: isoNow,
    });
    // The latest metric is from another day, so today gets a new manual row.
    expect(sent(backend, '/rest/v1/body_metrics', 'POST')[0]?.body).toEqual({
      user_id: USER_ID,
      date: localMidnightTimestamp(new Date()),
      weight: 79.5,
      body_fat: 18,
      steps: 6500,
      source: 'manual',
      created_at: isoNow,
      updated_at: isoNow,
    });
  });

  it('says so when the details could not be saved', async () => {
    const { backend, user } = await openSettings();
    backend.on('PATCH', '/rest/v1/users', 'offline');
    await user.press(screen.getByTestId('settings-save-details'));
    expect(await screen.findByText("Couldn't save details")).toBeOnTheScreen();
    expect(sent(backend, '/rest/v1/body_metrics', 'POST')).toHaveLength(0);
  });

  it('changes units only through the RPC and reloads the weights', async () => {
    const { backend } = await openSettings();
    backend.on('POST', '/rest/v1/rpc/change_weight_units', {
      body: profileRow({ use_kg: false }),
    });
    const before = backend.requestsTo('/rest/v1/body_metrics').length;

    await fireEvent(screen.getByRole('switch', { name: 'Use Kilograms' }), 'valueChange', false);

    expect(await screen.findByText('Currently using lb')).toBeOnTheScreen();
    expect(screen.getByText('Weight (lb)')).toBeOnTheScreen();
    expect(backend.requestsTo('/rest/v1/rpc/change_weight_units')[0]?.body).toEqual({
      p_use_kg: false,
    });
    await waitFor(() => {
      expect(backend.requestsTo('/rest/v1/body_metrics').length).toBeGreaterThan(before);
    });
    expect(sent(backend, '/rest/v1/users', 'PATCH')).toHaveLength(0);
    expect(sent(backend, '/rest/v1/body_metrics', 'PATCH')).toHaveLength(0);
  });

  it('keeps the unit when the RPC fails', async () => {
    const { backend } = await openSettings();
    backend.on('POST', '/rest/v1/rpc/change_weight_units', 'offline');
    await fireEvent(screen.getByRole('switch', { name: 'Use Kilograms' }), 'valueChange', false);
    expect(
      await screen.findByText('Could not change weight units. Please retry.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Currently using kg')).toBeOnTheScreen();
  });
});

describe('settings: delete account', () => {
  it('asks first, then deletes and returns to login with no local data left', async () => {
    const { backend, client, store, user } = await openSettings();
    backend.on('POST', '/rest/v1/rpc/delete_user', { status: 204 });
    backend.on('POST', '/auth/v1/logout', { status: 404, body: { msg: 'User not found' } });

    await user.press(screen.getByTestId('settings-delete-account'));
    expect(screen.getByText('Delete account?')).toBeOnTheScreen();
    await user.press(screen.getByText('Cancel'));
    expect(backend.requestsTo('/rest/v1/rpc/delete_user')).toHaveLength(0);

    await user.press(screen.getByTestId('settings-delete-account'));
    await user.press(screen.getByTestId('confirm-delete-account'));

    expect(await screen.findByText('Welcome back')).toBeOnTheScreen();
    expect(backend.requestsTo('/rest/v1/rpc/delete_user')).toHaveLength(1);
    expect((await client.auth.getSession()).data.session).toBeNull();
    expect(store.dump()).toEqual({ [userKey('queue', OTHER_ID)]: '[]' });
  });

  it('stays signed in when the deletion fails', async () => {
    const { backend, store, user } = await openSettings();
    backend.on('POST', '/rest/v1/rpc/delete_user', 'offline');

    await user.press(screen.getByTestId('settings-delete-account'));
    await user.press(screen.getByTestId('confirm-delete-account'));

    expect(
      await screen.findByText("Couldn't delete your account. Check your connection and try again."),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('settings-delete-account')).getByText('Delete account'),
    ).toBeOnTheScreen();
    expect(Object.keys(store.dump())).toHaveLength(2);
  });
});
