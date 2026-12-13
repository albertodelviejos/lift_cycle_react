import { z } from 'zod';

import { rowForDay } from '@/domain/body/metrics';
import { localDateKey, localMidnightTimestamp } from '@/lib/dates';
import type { AppSupabaseClient } from '@/lib/supabase/client';
import type { TablesInsert, TablesUpdate } from '@/lib/supabase/database.types';
import { AppErrorException, classifyPostgrest } from '@/lib/supabase/errors';
import { selectAll } from '@/lib/supabase/paging';

export const bodyMetricSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  date: z.string(),
  weight: z.number().nullable(),
  body_fat: z.number().nullable(),
  steps: z.number().nullable(),
  source: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type BodyMetric = z.infer<typeof bodyMetricSchema>;

/** Every metric of the user, newest day first. Weights are in the user's unit. */
export async function fetchBodyMetrics(
  client: AppSupabaseClient,
  userId: string,
): Promise<BodyMetric[]> {
  const rows = await selectAll((from, to) =>
    client
      .from('body_metrics')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('id')
      .range(from, to),
  );
  return z.array(bodyMetricSchema).parse(rows);
}

export interface TodayMetricValues {
  weight: number | null;
  bodyFat: number | null;
  steps: number | null;
}

/**
 * Saves values typed in Settings to today's row, as the Flutter app does: an existing row for
 * today (any source) is updated and becomes `manual`, keeping values that weren't typed; otherwise
 * a new `manual` row is inserted at local midnight.
 */
export async function upsertTodayMetric(
  client: AppSupabaseClient,
  userId: string,
  metrics: readonly BodyMetric[],
  values: TodayMetricValues,
  now: Date = new Date(),
): Promise<void> {
  const existing = rowForDay(metrics, localDateKey(now));
  const stamp = now.toISOString();
  if (existing) {
    const changes: TablesUpdate<'body_metrics'> = { source: 'manual', updated_at: stamp };
    if (values.weight !== null) changes.weight = values.weight;
    if (values.bodyFat !== null) changes.body_fat = values.bodyFat;
    if (values.steps !== null) changes.steps = values.steps;
    const result = await client.from('body_metrics').update(changes).eq('id', existing.id);
    const error = classifyPostgrest(result);
    if (error) throw new AppErrorException(error);
    return;
  }
  const row: TablesInsert<'body_metrics'> = {
    user_id: userId,
    date: localMidnightTimestamp(now),
    weight: values.weight,
    body_fat: values.bodyFat,
    steps: values.steps,
    source: 'manual',
    created_at: stamp,
    updated_at: stamp,
  };
  const result = await client.from('body_metrics').insert(row);
  const error = classifyPostgrest(result);
  if (error) throw new AppErrorException(error);
}
