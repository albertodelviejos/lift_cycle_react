import { QueryClient } from '@tanstack/react-query';
import { postgrestError } from '@test/fakeSupabase';
import { programRow, signedInClient, USER_ID } from '@test/fixtures';

import { needsStarterTraining } from './bootstrap';
import { queryKeys, runStarterBootstrap } from './queries';

function queryClient() {
  // No retries, and no garbage-collection timers left running after the test.
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
}

describe('starter bootstrap', () => {
  it('only seeds an account with no exercises and no programs', () => {
    expect(needsStarterTraining(0, 0)).toBe(true);
    expect(needsStarterTraining(1, 0)).toBe(false);
    expect(needsStarterTraining(0, 1)).toBe(false);
  });

  it('seeds a new account once, then reloads the library and programs', async () => {
    const { backend, client } = await signedInClient();
    backend.once('GET', '/rest/v1/exercises', { body: [] });
    backend.once('GET', '/rest/v1/programs', { body: [] });
    backend.on('POST', '/rest/v1/rpc/seed_starter_training', { body: true });
    const cache = queryClient();

    await expect(runStarterBootstrap(client, cache, USER_ID)).resolves.toBe(true);

    expect(backend.requestsTo('/rest/v1/rpc/seed_starter_training')).toHaveLength(1);
    expect(backend.requestsTo('/rest/v1/exercises')[0]?.query.get('order')).toBe('name.asc,id.asc');
    expect(backend.requestsTo('/rest/v1/programs')[0]?.query.get('order')).toBe(
      'created_at.desc,id.asc',
    );
    for (const key of [queryKeys.exercises(USER_ID), queryKeys.programs(USER_ID)]) {
      expect(cache.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });

  it('leaves an account with a program alone', async () => {
    const { backend, client } = await signedInClient();
    backend.on('GET', '/rest/v1/exercises', { body: [] });
    backend.on('GET', '/rest/v1/programs', { body: [programRow()] });

    await expect(runStarterBootstrap(client, queryClient(), USER_ID)).resolves.toBe(false);
    expect(backend.requestsTo('/rest/v1/rpc/seed_starter_training')).toHaveLength(0);
  });

  it('carries on when the server says the account was already seeded', async () => {
    const { backend, client } = await signedInClient();
    backend.on('GET', '/rest/v1/exercises', { body: [] });
    backend.on('GET', '/rest/v1/programs', { body: [] });
    backend.on('POST', '/rest/v1/rpc/seed_starter_training', { body: false });

    await expect(runStarterBootstrap(client, queryClient(), USER_ID)).resolves.toBe(false);
  });

  it('ignores a failed seed, as the Flutter app does', async () => {
    const { backend, client } = await signedInClient();
    backend.on('GET', '/rest/v1/exercises', { body: [] });
    backend.on('GET', '/rest/v1/programs', { body: [] });
    backend.on('POST', '/rest/v1/rpc/seed_starter_training', postgrestError('XX000', 'boom', 500));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(runStarterBootstrap(client, queryClient(), USER_ID)).resolves.toBe(false);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('does not seed when the library could not be read', async () => {
    const { backend, client } = await signedInClient();
    backend.setOffline(true);

    await expect(runStarterBootstrap(client, queryClient(), USER_ID)).rejects.toBeDefined();
    expect(backend.requestsTo('/rest/v1/rpc/seed_starter_training')).toHaveLength(0);
  });
});
