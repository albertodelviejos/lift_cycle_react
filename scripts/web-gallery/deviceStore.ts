// The web gallery's device store (render.sh copies it over src/lib/storage/deviceStore.ts in its
// build copy): the tests' in-memory store, since SQLite isn't set up for the web.
import { createMemoryStore, type KeyValueStore } from '@/lib/storage/kv';

let store: KeyValueStore | undefined;

export function getDeviceStore(): KeyValueStore {
  store ??= createMemoryStore();
  return store;
}
