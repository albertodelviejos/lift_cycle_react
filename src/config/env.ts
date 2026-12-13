import { z } from 'zod';

const SUPABASE_URL = /^https:\/\/[a-z0-9]+\.supabase\.co$/;

const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z
    .string({ error: 'EXPO_PUBLIC_SUPABASE_URL is missing. Copy .env.example to .env.' })
    .regex(SUPABASE_URL, 'EXPO_PUBLIC_SUPABASE_URL must look like https://<project>.supabase.co'),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ error: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is missing. Copy .env.example to .env.' })
    .min(20, 'EXPO_PUBLIC_SUPABASE_ANON_KEY looks too short'),
});

export interface Env {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

/** Reads the role claim of a legacy JWT API key; null for publishable keys or unreadable values. */
export function jwtRole(key: string): string | null {
  const payload = key.split('.')[1];
  if (key.split('.').length !== 3 || payload === undefined) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const claims: unknown = JSON.parse(atob(padded));
    if (typeof claims === 'object' && claims !== null && 'role' in claims) {
      return typeof claims.role === 'string' ? claims.role : null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates the public Supabase settings. Only the anon (or publishable) key may ship in the app:
 * a service role key, or a secret key, is rejected.
 */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(result.error.issues.map((issue) => issue.message).join('\n'));
  }
  const key = result.data.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const role = jwtRole(key);
  if (key.startsWith('sb_secret_') || (role !== null && role !== 'anon')) {
    throw new Error('EXPO_PUBLIC_SUPABASE_ANON_KEY must be the public anon key.');
  }
  return { supabaseUrl: result.data.EXPO_PUBLIC_SUPABASE_URL, supabaseAnonKey: key };
}

let cached: Env | undefined;

function read(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** The validated environment. Expo inlines EXPO_PUBLIC_* only when read as literal members. */
export function getEnv(): Env {
  cached ??= parseEnv({
    EXPO_PUBLIC_SUPABASE_URL: read(process.env.EXPO_PUBLIC_SUPABASE_URL),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: read(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  });
  return cached;
}
