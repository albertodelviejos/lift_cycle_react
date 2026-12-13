/** Field rules from the Flutter login, register and settings screens. Each returns the error text. */

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (email === '') return 'Enter your email';
  if (!email.includes('@')) return 'Invalid email';
  return null;
}

export function validatePassword(value: string, emptyMessage: string): string | null {
  if (value === '') return emptyMessage;
  if (value.length < 6) return 'At least 6 characters';
  return null;
}

export function validateConfirmation(password: string, confirmation: string): string | null {
  if (confirmation === '') return 'Confirm password';
  if (confirmation !== password) return "Passwords don't match";
  return null;
}

export function validateName(value: string): string | null {
  return value.trim() === '' ? "Name can't be empty" : null;
}

export interface DetailsInput {
  height: number | null;
  weight: number | null;
  bodyFat: number | null;
  /** `undefined` when the steps text isn't a whole number. */
  steps: number | null | undefined;
}

/** The first problem with the personal details, in the order the Flutter screen checks them. */
export function validateDetails({ height, weight, bodyFat, steps }: DetailsInput): string | null {
  if (height !== null && (height < 50 || height > 260)) return 'Invalid height (use cm: 50–260)';
  if (weight !== null && (weight <= 0 || weight > 1000)) return 'Invalid weight';
  if (bodyFat !== null && (bodyFat < 0 || bodyFat > 80)) return 'Invalid body fat % (0–80)';
  return validateSteps(steps);
}

export function validateSteps(value: number | null | undefined): string | null {
  if (value === null) return null;
  if (value === undefined || value < 0 || value > 200000) return 'Invalid steps (0–200000)';
  return null;
}
