import { z } from 'zod';

import type { AppSupabaseClient } from '@/lib/supabase/client';
import type { TablesUpdate } from '@/lib/supabase/database.types';
import { AppErrorException, classifyPostgrest, unwrap } from '@/lib/supabase/errors';

export const SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'unspecified', label: 'Prefer not to say' },
] as const;

export const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  use_kg: z
    .boolean()
    .nullable()
    .transform((value) => value ?? true),
  sex: z
    .string()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  birth_date: z
    .string()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  height_cm: z
    .number()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Profile = z.infer<typeof profileSchema>;

/**
 * The only columns the app writes to `users`. A server trigger rejects changes to `email`
 * (it follows the account) and to `use_kg` (only `change_weight_units` may change it).
 */
export const EDITABLE_PROFILE_COLUMNS = [
  'name',
  'sex',
  'birth_date',
  'height_cm',
  'updated_at',
] as const;

export type ProfileChanges = Pick<Profile, 'name' | 'sex' | 'birth_date' | 'height_cm'>;

export async function fetchProfile(
  client: AppSupabaseClient,
  userId: string,
): Promise<Profile | null> {
  const data = unwrap(await client.from('users').select('*').eq('id', userId).maybeSingle());
  return data === null ? null : profileSchema.parse(data);
}

/**
 * Saves the editable profile fields. Every editable column is sent, so `null` clears a field.
 * Returns the profile as it now stands on the server side.
 */
export async function updateProfile(
  client: AppSupabaseClient,
  profile: Profile,
  changes: ProfileChanges,
  now: Date = new Date(),
): Promise<Profile> {
  const next: Profile = { ...profile, ...changes, updated_at: now.toISOString() };
  const body: TablesUpdate<'users'> = {
    name: next.name,
    sex: next.sex,
    birth_date: next.birth_date,
    height_cm: next.height_cm,
    updated_at: next.updated_at,
  };
  const result = await client.from('users').update(body).eq('id', profile.id);
  const error = classifyPostgrest(result);
  if (error) throw new AppErrorException(error);
  return next;
}

/** Switches units on the server, which converts every stored weight. Returns the updated profile. */
export async function changeWeightUnits(
  client: AppSupabaseClient,
  useKg: boolean,
): Promise<Profile> {
  const data = unwrap(await client.rpc('change_weight_units', { p_use_kg: useKg }));
  return profileSchema.parse(data);
}
