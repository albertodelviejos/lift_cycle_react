import type { KeyValueStore } from '@/lib/storage/kv';

/** Encrypts and decrypts strings. `open` throws if the value was not sealed with this key. */
export interface Cipher {
  seal(plain: string): Promise<string>;
  open(sealed: string): Promise<string>;
}

/** The storage contract supabase-js expects for `auth.storage`. */
export interface SessionStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const SESSION_KEY_PREFIX = 'session:';

/**
 * Session storage for supabase-js. The session is sealed with AES-GCM before it reaches SQLite; the
 * key lives in the Keychain. A value that can't be opened (lost key, tampering) is deleted and reads
 * as signed out.
 */
export function createEncryptedSessionStorage(
  kv: KeyValueStore,
  getCipher: () => Promise<Cipher>,
): SessionStorage {
  return {
    async getItem(key) {
      const stored = await kv.getItem(SESSION_KEY_PREFIX + key);
      if (stored === null) return null;
      try {
        return await (await getCipher()).open(stored);
      } catch {
        await kv.removeItem(SESSION_KEY_PREFIX + key);
        return null;
      }
    },
    async setItem(key, value) {
      const sealed = await (await getCipher()).seal(value);
      await kv.setItem(SESSION_KEY_PREFIX + key, sealed);
    },
    async removeItem(key) {
      await kv.removeItem(SESSION_KEY_PREFIX + key);
    },
  };
}
