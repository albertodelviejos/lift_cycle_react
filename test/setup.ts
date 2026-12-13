/* Jest setup: in-memory stand-ins for the native modules the app uses. */

// AES-GCM runs on expo-crypto's own web implementation (WebCrypto, available in Node) instead of
// the native module: see moduleNameMapper in jest.config.js.

jest.mock('expo-secure-store', () => {
  const items = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 6,
    getItemAsync: jest.fn((key: string) => Promise.resolve(items.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      items.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      items.delete(key);
      return Promise.resolve();
    }),
    __items: items,
  };
});
