import { z } from 'zod';

import type { AppSupabaseClient } from '@/lib/supabase/client';
import { selectAll } from '@/lib/supabase/paging';

const numberOrNull = z.number().nullable();

export const exerciseSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  muscle_group: z.string(),
  equipment: z.string().nullable(),
  video_url: z.string().nullable(),
  last_set_intensity_technique: z.string().nullable(),
  warmup_sets: numberOrNull,
  working_sets: numberOrNull,
  reps_min: numberOrNull,
  reps_max: numberOrNull,
  early_set_rpe: numberOrNull,
  last_set_rpe: numberOrNull,
  rest_seconds: numberOrNull,
  notes: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const programSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  name: z.string(),
  session_type_ids: z.array(z.string()),
  max_cycles: numberOrNull,
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const sessionTypeSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  program_id: z.string(),
  name: z.string(),
  label: z.string(),
  exercise_ids: z.array(z.string()),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Exercise = z.infer<typeof exerciseSchema>;
export type Program = z.infer<typeof programSchema>;
export type SessionType = z.infer<typeof sessionTypeSchema>;

/** The user's exercise library, by name. */
export async function fetchExercises(client: AppSupabaseClient, userId: string) {
  const rows = await selectAll((from, to) =>
    client
      .from('exercises')
      .select('*')
      .eq('user_id', userId)
      .order('name')
      .order('id')
      .range(from, to),
  );
  return z.array(exerciseSchema).parse(rows);
}

/** The user's programs, newest first. */
export async function fetchPrograms(client: AppSupabaseClient, userId: string) {
  const rows = await selectAll((from, to) =>
    client
      .from('programs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to),
  );
  return z.array(programSchema).parse(rows);
}

/** Every session template of the user, newest first. */
export async function fetchSessionTypes(client: AppSupabaseClient, userId: string) {
  const rows = await selectAll((from, to) =>
    client
      .from('session_types')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to),
  );
  return z.array(sessionTypeSchema).parse(rows);
}

/** The first active program in load order (newest first), like `ProgramService.activeProgram`. */
export function activeProgram(programs: readonly Program[]): Program | null {
  return programs.find((program) => program.is_active) ?? null;
}
