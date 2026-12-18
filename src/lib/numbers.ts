const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/**
 * Parses a decimal typed by the user, accepting commas as the decimal separator ("62,5").
 * Like the Flutter settings screen, text that isn't a finite number reads as empty (`null`).
 */
export function parseDecimal(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(',', '.');
  if (!DECIMAL.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Parses a whole number. Empty input is `null`; anything else that isn't an integer is `undefined`. */
export function parseInteger(raw: string): number | null | undefined {
  const cleaned = raw.trim();
  if (cleaned === '') return null;
  if (!/^[+-]?\d+$/.test(cleaned)) return undefined;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) ? value : undefined;
}

/** A whole number without decimals, otherwise one decimal (Flutter's `toStringAsFixed(0 or 1)`). */
export function formatOneDecimal(value: number): string {
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
}
