import { jwtRole, parseEnv } from './env';

const url = 'https://abcdefghijklmnop.supabase.co';

function jwt(claims: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.signature`;
}

describe('parseEnv', () => {
  it('accepts the project URL and the anon key', () => {
    const key = jwt({ role: 'anon', ref: 'abcdefghijklmnop' });
    expect(parseEnv({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: key })).toEqual(
      { supabaseUrl: url, supabaseAnonKey: key },
    );
  });

  it('accepts a publishable key', () => {
    const key = 'sb_publishable_abcdefghijklmnopqrstuvwxyz';
    expect(
      parseEnv({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: key })
        .supabaseAnonKey,
    ).toBe(key);
  });

  it('explains how to fix missing values', () => {
    expect(() => parseEnv({})).toThrow(/Copy \.env\.example to \.env/);
  });

  it('rejects a URL that is not a Supabase project', () => {
    expect(() =>
      parseEnv({
        EXPO_PUBLIC_SUPABASE_URL: 'http://localhost:54321',
        EXPO_PUBLIC_SUPABASE_ANON_KEY: jwt({ role: 'anon' }),
      }),
    ).toThrow(/supabase\.co/);
  });

  it('never accepts a service role or secret key', () => {
    for (const key of [jwt({ role: 'service_role' }), `sb_secret_${'x'.repeat(12)}`]) {
      expect(() =>
        parseEnv({ EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: key }),
      ).toThrow('must be the public anon key');
    }
  });
});

describe('jwtRole', () => {
  it('reads the role claim and ignores values that are not JWTs', () => {
    expect(jwtRole(jwt({ role: 'anon' }))).toBe('anon');
    expect(jwtRole('sb_publishable_x')).toBeNull();
    expect(jwtRole('a.%%%.c')).toBeNull();
  });
});
