import { dateKeyOf } from '@/lib/dates';

export interface BodyMetricLike {
  date: string;
  updated_at: string;
}

/** The metric with the newest date (Flutter's `getLatestMetric`). */
export function latestMetric<T extends BodyMetricLike>(metrics: readonly T[]): T | null {
  let latest: T | null = null;
  for (const metric of metrics) {
    if (latest === null || dateKeyOf(metric.date) > dateKeyOf(latest.date)) latest = metric;
  }
  return latest;
}

/** Today's row, by the stored date part. With duplicates, the most recently updated one. */
export function rowForDay<T extends BodyMetricLike>(
  metrics: readonly T[],
  dayKey: string,
): T | null {
  let found: T | null = null;
  for (const metric of metrics) {
    if (dateKeyOf(metric.date) !== dayKey) continue;
    if (found === null || metric.updated_at > found.updated_at) found = metric;
  }
  return found;
}
