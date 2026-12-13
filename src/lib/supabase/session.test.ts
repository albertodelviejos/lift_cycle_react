import { createFakeBackend, createTestClient, fakeSession } from '@test/fakeSupabase';

import { createMemoryStore } from '@/lib/storage/kv';

import { keychainCipherProvider, SESSION_KEY_NAME, type SecretStore } from './aesCipher';
import { createEncryptedSessionStorage, SESSION_KEY_PREFIX } from './sessionStorage';

function memorySecrets(): SecretStore & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItemAsync: (key) => Promise.resolve(items.get(key) ?? null),
    setItemAsync: (key, value) => {
      items.set(key, value);
      return Promise.resolve();
    },
  };
}

describe('encrypted session storage', () => {
  it('round-trips a value without storing it as plain text', async () => {
    const kv = createMemoryStore();
    const storage = createEncryptedSessionStorage(kv, keychainCipherProvider(memorySecrets()));
    const value = JSON.stringify({ access_token: 'secret-token', name: 'Ana Núñez' });

    await storage.setItem('sb-auth', value);

    const stored = kv.dump()[`${SESSION_KEY_PREFIX}sb-auth`];
    expect(stored).toMatch(/^v1\./);
    expect(stored).not.toContain('secret-token');
    expect(stored).not.toContain('access_token');
    expect(await storage.getItem('sb-auth')).toBe(value);
  });

  it('keeps one Keychain key, created once, readable after first unlock on this device only', async () => {
    const secrets = memorySecrets();
    const setItem = jest.spyOn(secrets, 'setItemAsync');
    const provider = keychainCipherProvider(secrets);
    await Promise.all([provider(), provider(), provider()]);

    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem).toHaveBeenCalledWith(SESSION_KEY_NAME, expect.any(String), {
      keychainAccessible: 6,
    });
    // A new app run reuses the stored key.
    const kv = createMemoryStore();
    await createEncryptedSessionStorage(kv, provider).setItem('k', 'v');
    const restarted = createEncryptedSessionStorage(kv, keychainCipherProvider(secrets));
    expect(await restarted.getItem('k')).toBe('v');
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('treats a value it cannot open as signed out and deletes it', async () => {
    const kv = createMemoryStore();
    await createEncryptedSessionStorage(kv, keychainCipherProvider(memorySecrets())).setItem(
      'k',
      'v',
    );
    // Another key (for example after the Keychain was reset) can't open it.
    const other = createEncryptedSessionStorage(kv, keychainCipherProvider(memorySecrets()));
    expect(await other.getItem('k')).toBeNull();
    expect(kv.dump()).toEqual({});
  });

  it('rejects tampered ciphertext', async () => {
    const kv = createMemoryStore();
    const storage = createEncryptedSessionStorage(kv, keychainCipherProvider(memorySecrets()));
    await storage.setItem('k', 'value');
    const sealed = kv.dump()[`${SESSION_KEY_PREFIX}k`]!;
    const flipped = sealed.slice(0, -6) + (sealed.endsWith('AAAAAA') ? 'BBBBBB' : 'AAAAAA');
    await kv.setItem(`${SESSION_KEY_PREFIX}k`, flipped);
    expect(await storage.getItem('k')).toBeNull();
  });

  it('keeps a Supabase session across app restarts', async () => {
    const backend = createFakeBackend();
    const session = fakeSession();
    backend.on('POST', '/auth/v1/token', { body: session });
    const kv = createMemoryStore();
    const secrets = memorySecrets();

    const first = createTestClient(
      backend,
      createEncryptedSessionStorage(kv, keychainCipherProvider(secrets)),
    );
    const { error } = await first.auth.signInWithPassword({
      email: 'ana@example.com',
      password: 'secret123',
    });
    expect(error).toBeNull();
    const signIn = backend.requestsTo('/auth/v1/token')[0]!;
    expect(signIn.query.get('grant_type')).toBe('password');

    const stored = Object.entries(kv.dump());
    expect(stored).toHaveLength(1);
    expect(stored[0]![0]).toMatch(/^session:sb-fakeproject-auth-token$/);
    expect(stored[0]![1]).not.toContain(session.access_token);
    expect(stored[0]![1]).not.toContain(session.refresh_token);

    const restarted = createTestClient(
      backend,
      createEncryptedSessionStorage(kv, keychainCipherProvider(secrets)),
    );
    const { data } = await restarted.auth.getSession();
    expect(data.session?.access_token).toBe(session.access_token);
    expect(data.session?.user.user_metadata).toEqual({ name: 'Ana Núñez' });
  });
});
