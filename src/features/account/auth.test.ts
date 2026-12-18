import { createFakeBackend, createTestClient, fakeSession } from '@test/fakeSupabase';
import { signedInClient, USER_ID } from '@test/fixtures';

import { signIn, signOut, signUp } from './auth';

describe('auth', () => {
  it('signs in with the trimmed email', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/auth/v1/token', { body: fakeSession(USER_ID) });
    const client = createTestClient(backend);

    await signIn(client, '  me@example.test ', 'secret');

    const [request] = backend.requestsTo('/auth/v1/token');
    expect(request?.query.get('grant_type')).toBe('password');
    expect(request?.body).toMatchObject({ email: 'me@example.test', password: 'secret' });
    expect((await client.auth.getSession()).data.session?.user.id).toBe(USER_ID);
  });

  it('rejects wrong credentials', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/auth/v1/token', {
      status: 400,
      body: { error_code: 'invalid_credentials', msg: 'Invalid login credentials' },
    });
    await expect(
      signIn(createTestClient(backend), 'me@example.test', 'nope'),
    ).rejects.toMatchObject({ error: { kind: 'auth', code: 'invalid_credentials' } });
  });

  it('reports that the email must be confirmed when sign-up returns no session', async () => {
    const backend = createFakeBackend();
    const { user } = fakeSession(USER_ID);
    backend.on('POST', '/auth/v1/signup', {
      body: { ...user, confirmation_sent_at: user.created_at },
    });

    await expect(signUp(createTestClient(backend), 'new@example.test ', 'secret')).resolves.toEqual(
      {
        signedIn: false,
      },
    );
    expect(backend.requestsTo('/auth/v1/signup')[0]?.body).toMatchObject({
      email: 'new@example.test',
    });
  });

  it('signs straight in when the project needs no confirmation', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/auth/v1/signup', { body: fakeSession(USER_ID) });
    await expect(signUp(createTestClient(backend), 'new@example.test', 'secret')).resolves.toEqual({
      signedIn: true,
    });
  });

  it('signs out of this device even when the server cannot be reached', async () => {
    const { backend, client } = await signedInClient();
    backend.setOffline(true);

    await signOut(client);

    expect((await client.auth.getSession()).data.session).toBeNull();
    expect(backend.requestsTo('/auth/v1/logout')[0]?.query.get('scope')).toBe('local');
  });
});
