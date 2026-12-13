/* eslint-disable @typescript-eslint/no-unsafe-class-instance-assignment --
   AESEncryptionKey.generate/import are inherited from the native EncryptionKey class and return its
   instances, which is what aesEncryptAsync/aesDecryptAsync accept at runtime. */
import {
  AESEncryptionKey,
  AESKeySize,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { utf8Decode, utf8Encode } from '@/lib/encoding';

import type { Cipher } from './sessionStorage';

export const SESSION_KEY_NAME = 'liftcycle.session-key.v1';
const SEALED_PREFIX = 'v1.';

const keychainOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export interface SecretStore {
  getItemAsync(key: string, options?: SecureStore.SecureStoreOptions): Promise<string | null>;
  setItemAsync(key: string, value: string, options?: SecureStore.SecureStoreOptions): Promise<void>;
}

/** Loads the session key from the Keychain, creating a random AES-256 key the first time. */
export async function loadOrCreateSessionKey(
  secrets: SecretStore = SecureStore,
): Promise<AESEncryptionKey> {
  const existing = await secrets.getItemAsync(SESSION_KEY_NAME, keychainOptions);
  if (existing !== null) return AESEncryptionKey.import(existing, 'base64');
  const key = await AESEncryptionKey.generate(AESKeySize.AES256);
  await secrets.setItemAsync(SESSION_KEY_NAME, await key.encoded('base64'), keychainOptions);
  return key;
}

export function createAesCipher(key: AESEncryptionKey): Cipher {
  return {
    async seal(plain) {
      const sealed = await aesEncryptAsync(utf8Encode(plain), key);
      return SEALED_PREFIX + (await sealed.combined('base64'));
    },
    async open(stored) {
      if (!stored.startsWith(SEALED_PREFIX)) throw new Error('Unknown session format');
      const sealed = AESSealedData.fromCombined(stored.slice(SEALED_PREFIX.length));
      return utf8Decode(await aesDecryptAsync(sealed, key, { output: 'bytes' }));
    },
  };
}

/** One cipher per app run; concurrent first calls share the same Keychain read or key creation. */
export function keychainCipherProvider(secrets?: SecretStore): () => Promise<Cipher> {
  let pending: Promise<Cipher> | undefined;
  return () => {
    pending ??= loadOrCreateSessionKey(secrets).then(createAesCipher, (error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}
