import { createMemoryStore, keyBelongsTo, userKey, wipeUserKeys } from './kv';

const ana = '11111111-1111-4111-8111-111111111111';
const ben = '22222222-2222-4222-8222-222222222222';

describe('per-user keys', () => {
  it('builds the documented key shapes', () => {
    expect(userKey('draft', ana, 'session-1')).toBe(`draft:v1:${ana}:session-1`);
    expect(userKey('queue', ana)).toBe(`queue:v1:${ana}`);
  });

  it('refuses user ids that would break the key format', () => {
    expect(() => userKey('queue', '')).toThrow('Invalid user id');
    expect(() => userKey('queue', 'a:b')).toThrow('Invalid user id');
  });

  it('matches keys by their user segment only', () => {
    expect(keyBelongsTo(`queue:v1:${ana}`, ana)).toBe(true);
    expect(keyBelongsTo(`queue:v1:${ana}`, ben)).toBe(false);
    expect(keyBelongsTo(`session:sb-project-auth-token`, ana)).toBe(false);
  });

  it('wipes one user and keeps other users and global keys', async () => {
    const store = createMemoryStore({
      [userKey('draft', ana, 's1')]: '{}',
      [userKey('queue', ana)]: '[]',
      [userKey('queue', ben)]: '[]',
      'session:sb-project-auth-token': 'sealed',
    });
    const removed = await wipeUserKeys(store, ana);
    expect(removed.sort()).toEqual([userKey('draft', ana, 's1'), userKey('queue', ana)].sort());
    expect(Object.keys(store.dump()).sort()).toEqual(
      ['session:sb-project-auth-token', userKey('queue', ben)].sort(),
    );
  });
});
