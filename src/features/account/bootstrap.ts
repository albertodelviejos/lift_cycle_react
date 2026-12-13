import type { AppSupabaseClient } from '@/lib/supabase/client';
import { classifyPostgrest } from '@/lib/supabase/errors';

/** A brand-new account has no exercises and no programs. */
export function needsStarterTraining(exerciseCount: number, programCount: number): boolean {
  return exerciseCount === 0 && programCount === 0;
}

/**
 * Asks the server to create the starter catalog and "Full Body (starter)" program. The server
 * checks that the account is really empty, so a repeated call does nothing and returns false.
 * Failures are logged and ignored, as in the Flutter app: the user can still build a routine.
 */
export async function seedStarterTraining(client: AppSupabaseClient): Promise<boolean> {
  const result = await client.rpc('seed_starter_training');
  const error = classifyPostgrest(result);
  if (error) {
    console.warn('Starter training not created', error);
    return false;
  }
  return result.data === true;
}
