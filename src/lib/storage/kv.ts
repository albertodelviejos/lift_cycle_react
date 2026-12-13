/**
 * Device key-value storage. Every per-user key has the shape `{kind}:v{n}:{userId}[:{rest}]`,
 * so `wipeUser` can remove one user's data without touching anyone else's.
 */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<string[]>;
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): void;
}

export type UserKeyKind = 'draft' | 'queue' | 'reminders' | 'health';

export function userKey(kind: UserKeyKind, userId: string, ...rest: string[]): string {
  if (userId.length === 0 || userId.includes(':')) throw new Error('Invalid user id');
  return [kind, 'v1', userId, ...rest].join(':');
}

export function keyBelongsTo(key: string, userId: string): boolean {
  const parts = key.split(':');
  return parts.length >= 3 && /^v\d+$/.test(parts[1] ?? '') && parts[2] === userId;
}

/** Removes every key of this user. Keys of other users and global keys are kept. */
export async function wipeUserKeys(store: KeyValueStore, userId: string): Promise<string[]> {
  const keys = (await store.getAllKeys()).filter((key) => keyBelongsTo(key, userId));
  for (const key of keys) await store.removeItem(key);
  return keys;
}

/** An in-memory store with the same contract, for tests and previews. */
export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore & {
  dump(): Record<string, string>;
} {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => Promise.resolve(map.get(key) ?? null),
    setItem: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
    removeItem: (key) => {
      map.delete(key);
      return Promise.resolve();
    },
    getAllKeys: () => Promise.resolve([...map.keys()]),
    getItemSync: (key) => map.get(key) ?? null,
    setItemSync: (key, value) => {
      map.set(key, value);
    },
    removeItemSync: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map),
  };
}
