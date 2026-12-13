import 'react-native-url-polyfill/auto';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { getEnv } from '@/config/env';
import { getDeviceStore } from '@/lib/storage/deviceStore';

import { keychainCipherProvider } from './aesCipher';
import type { Database } from './database.types';
import { createEncryptedSessionStorage, type SessionStorage } from './sessionStorage';

export type AppSupabaseClient = SupabaseClient<Database>;

export interface SupabaseClientConfig {
  url: string;
  anonKey: string;
  storage: SessionStorage;
  fetch?: typeof fetch;
  /** On in the app (driven by AppState). Tests turn it off to avoid timers. */
  autoRefreshToken?: boolean;
}

export function createSupabaseClient(config: SupabaseClientConfig): AppSupabaseClient {
  return createClient<Database>(config.url, config.anonKey, {
    auth: {
      storage: config.storage,
      persistSession: true,
      autoRefreshToken: config.autoRefreshToken ?? true,
      detectSessionInUrl: false,
    },
    // TanStack Query and the offline queue decide when to retry; supabase-js must not retry on its own.
    db: { retry: false },
    ...(config.fetch ? { global: { fetch: config.fetch } } : {}),
  });
}

let client: AppSupabaseClient | undefined;

/** The app's client: public anon key, session sealed with a Keychain key and stored in SQLite. */
export function getSupabase(): AppSupabaseClient {
  if (client) return client;
  const env = getEnv();
  client = createSupabaseClient({
    url: env.supabaseUrl,
    anonKey: env.supabaseAnonKey,
    storage: createEncryptedSessionStorage(getDeviceStore(), keychainCipherProvider()),
  });
  return client;
}

type AppStateLike = Pick<typeof AppState, 'currentState' | 'addEventListener'>;

/** Refreshes tokens only while the app is in the foreground, as supabase-js recommends for React Native. */
export function bindAuthRefreshToAppState(
  supabase: Pick<AppSupabaseClient, 'auth'>,
  appState: AppStateLike = AppState,
): () => void {
  const apply = (state: string | null | undefined) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  };
  apply(appState.currentState);
  const subscription = appState.addEventListener('change', apply);
  return () => {
    subscription.remove();
  };
}
