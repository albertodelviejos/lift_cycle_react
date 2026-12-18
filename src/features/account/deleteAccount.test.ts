import { OTHER_ID, signedInClient, USER_ID } from '@test/fixtures';

import { createMemoryStore, userKey } from '@/lib/storage/kv';

import { deleteAccount } from './auth';

function storeWithBothUsers() {
  return createMemoryStore({
    [userKey('reminders', USER_ID)]: '{"workout":true}',
    [userKey('draft', USER_ID, 'session')]: '{}',
    [userKey('queue', USER_ID)]: '[{"p_workout_id":"mine"}]',
    [userKey('reminders', OTHER_ID)]: '{"workout":true}',
    [userKey('queue', OTHER_ID)]: '[{"p_workout_id":"theirs"}]',
  });
}

describe('delete account', () => {
  // account_test.dart: "a failed deletion keeps the session and everything on the phone"
  it('keeps the session and local data when the server call fails', async () => {
    const { backend, client } = await signedInClient();
    backend.on('POST', '/rest/v1/rpc/delete_user', { status: 500, body: { message: 'boom' } });
    backend.on('POST', '/auth/v1/logout', { status: 204 });
    const store = storeWithBothUsers();
    const before = store.dump();

    await expect(deleteAccount(client, store, USER_ID)).rejects.toThrow();

    expect(backend.requestsTo('/rest/v1/rpc/delete_user')).toHaveLength(1);
    expect(backend.requestsTo('/auth/v1/logout')).toHaveLength(0);
    expect((await client.auth.getSession()).data.session).not.toBeNull();
    expect(store.dump()).toEqual(before);
  });

  it('keeps everything when the phone is offline', async () => {
    const { backend, client } = await signedInClient();
    const store = storeWithBothUsers();
    backend.setOffline(true);

    await expect(deleteAccount(client, store, USER_ID)).rejects.toMatchObject({
      error: { kind: 'connection' },
    });
    expect((await client.auth.getSession()).data.session).not.toBeNull();
    expect(Object.keys(store.dump())).toHaveLength(5);
  });

  // account_test.dart: "deleting the account removes it on the server, then on the phone"
  it('deletes on the server as the user, then wipes only that user and signs out', async () => {
    const { backend, client } = await signedInClient();
    backend.on('POST', '/rest/v1/rpc/delete_user', { status: 204 });
    // The account is gone: the server no longer knows its token.
    backend.on('POST', '/auth/v1/logout', { status: 404, body: { msg: 'User not found' } });
    const store = storeWithBothUsers();

    const removed = await deleteAccount(client, store, USER_ID);

    const [rpc] = backend.requestsTo('/rest/v1/rpc/delete_user');
    expect(rpc?.headers.authorization).toBe(`Bearer access-${USER_ID}`);
    expect((await client.auth.getSession()).data.session).toBeNull();
    expect(removed.sort()).toEqual(
      [
        userKey('draft', USER_ID, 'session'),
        userKey('queue', USER_ID),
        userKey('reminders', USER_ID),
      ].sort(),
    );
    // Only the other user's data is left, their queued workout included.
    expect(store.dump()).toEqual({
      [userKey('reminders', OTHER_ID)]: '{"workout":true}',
      [userKey('queue', OTHER_ID)]: '[{"p_workout_id":"theirs"}]',
    });
    expect(Object.keys(store.dump()).some((key) => key.includes(USER_ID))).toBe(false);
  });
});
