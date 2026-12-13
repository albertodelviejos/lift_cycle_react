import type { AppSupabaseClient } from '@/lib/supabase/client';
import { AppErrorException, classifyAuthError, classifyPostgrest } from '@/lib/supabase/errors';
import { wipeUserKeys, type KeyValueStore } from '@/lib/storage/kv';

export const SIGN_IN_ERROR = "Couldn't sign in. Check your email and password.";
export const SIGN_UP_ERROR = "Couldn't create the account. Try a different email.";
export const CONFIRM_EMAIL_MESSAGE = 'Check your email to confirm your account before signing in.';

export async function signIn(client: AppSupabaseClient, email: string, password: string) {
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new AppErrorException(classifyAuthError(error));
}

/**
 * Creates the account. Returns `signedIn: false` when the project requires email confirmation
 * (Supabase returns a user but no session).
 */
export async function signUp(
  client: AppSupabaseClient,
  email: string,
  password: string,
): Promise<{ signedIn: boolean }> {
  const { data, error } = await client.auth.signUp({ email: email.trim(), password });
  if (error) throw new AppErrorException(classifyAuthError(error));
  return { signedIn: data.session !== null };
}

/** Signs out of this device. The session is removed before the server is contacted. */
export async function signOut(client: AppSupabaseClient) {
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) {
    const { data } = await client.auth.getSession();
    if (data.session) throw new AppErrorException(classifyAuthError(error));
  }
}

/**
 * Deletes the account on the server (every table cascades from it), then this user's data on the
 * phone, then the session. If the server call fails nothing on the phone changes, so the user can
 * retry. Returns the local keys that were removed.
 */
export async function deleteAccount(
  client: AppSupabaseClient,
  store: KeyValueStore,
  userId: string,
): Promise<string[]> {
  const result = await client.rpc('delete_user');
  const error = classifyPostgrest(result);
  if (error) throw new AppErrorException(error);
  const removed = await wipeUserKeys(store, userId);
  // The server may already reject the deleted account's token; the local session goes regardless.
  await client.auth.signOut({ scope: 'local' });
  return removed;
}
