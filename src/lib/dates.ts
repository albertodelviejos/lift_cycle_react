/** Local calendar dates. Nutrition and body-metric days never pass through UTC. */

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** `YYYY-MM-DD` for the local calendar day of `date`. */
export function localDateKey(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Local midnight without an offset (`YYYY-MM-DDT00:00:00`), as the Flutter app writes
 * `body_metrics.date`. Postgres stores it as that day at 00:00 UTC, so reading the date part back
 * gives the same day in both apps.
 */
export function localMidnightTimestamp(date: Date): string {
  return `${localDateKey(date)}T00:00:00`;
}

/** The `YYYY-MM-DD` part of a stored date or timestamp, read without time-zone conversion. */
export function dateKeyOf(value: string): string {
  return value.slice(0, 10);
}

/** Parses `YYYY-MM-DD` as a local date (midnight). Returns null for anything else. */
export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}

/** Whole years from `birth` to `today`, clamped to 0–120 like the Flutter settings screen. */
export function ageInYears(birth: Date, today: Date): number {
  let age = today.getFullYear() - birth.getFullYear();
  const hadBirthday =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hadBirthday) age -= 1;
  return Math.min(120, Math.max(0, age));
}
