import { SQLiteStorage } from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './kv';

let store: KeyValueStore | undefined;

/** The app's SQLite-backed key-value store. Sync methods let drafts be written on every change. */
export function getDeviceStore(): KeyValueStore {
  if (store) return store;
  const sqlite = new SQLiteStorage('liftcycle.db');
  store = {
    getItem: (key) => sqlite.getItemAsync(key),
    setItem: (key, value) => sqlite.setItemAsync(key, value),
    removeItem: async (key) => {
      await sqlite.removeItemAsync(key);
    },
    getAllKeys: () => sqlite.getAllKeysAsync(),
    getItemSync: (key) => sqlite.getItemSync(key),
    setItemSync: (key, value) => {
      sqlite.setItemSync(key, value);
    },
    removeItemSync: (key) => {
      sqlite.removeItemSync(key);
    },
  };
  return store;
}
