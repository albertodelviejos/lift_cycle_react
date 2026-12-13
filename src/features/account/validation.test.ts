import {
  validateConfirmation,
  validateDetails,
  validateEmail,
  validateName,
  validatePassword,
} from './validation';
import { ageInYears, localDateKey, parseDateKey } from '@/lib/dates';
import { formatOneDecimal, parseDecimal, parseInteger } from '@/lib/numbers';

describe('auth field rules', () => {
  it('checks the email like the Flutter forms', () => {
    expect(validateEmail('  ')).toBe('Enter your email');
    expect(validateEmail('me.example.test')).toBe('Invalid email');
    expect(validateEmail(' me@example.test ')).toBeNull();
  });

  it('checks passwords and their confirmation', () => {
    expect(validatePassword('', 'Enter your password')).toBe('Enter your password');
    expect(validatePassword('12345', 'Enter a password')).toBe('At least 6 characters');
    expect(validatePassword('123456', 'Enter a password')).toBeNull();
    expect(validateConfirmation('123456', '')).toBe('Confirm password');
    expect(validateConfirmation('123456', '1234567')).toBe("Passwords don't match");
    expect(validateConfirmation('123456', '123456')).toBeNull();
  });

  it('needs a name', () => {
    expect(validateName('   ')).toBe("Name can't be empty");
    expect(validateName('Ana')).toBeNull();
  });
});

describe('personal details rules', () => {
  const empty = { height: null, weight: null, bodyFat: null, steps: null };

  it('accepts empty fields and values in range', () => {
    expect(validateDetails(empty)).toBeNull();
    expect(validateDetails({ height: 50, weight: 1000, bodyFat: 0, steps: 200000 })).toBeNull();
  });

  it('reports the first problem in the Flutter order', () => {
    expect(validateDetails({ ...empty, height: 261, weight: 0 })).toBe(
      'Invalid height (use cm: 50–260)',
    );
    expect(validateDetails({ ...empty, weight: 0 })).toBe('Invalid weight');
    expect(validateDetails({ ...empty, weight: 1000.1 })).toBe('Invalid weight');
    expect(validateDetails({ ...empty, bodyFat: 80.5 })).toBe('Invalid body fat % (0–80)');
    expect(validateDetails({ ...empty, steps: -1 })).toBe('Invalid steps (0–200000)');
    expect(validateDetails({ ...empty, steps: undefined })).toBe('Invalid steps (0–200000)');
  });

  it('reads decimals with a comma, and text that is not a number as empty', () => {
    expect(parseDecimal('62,5')).toBe(62.5);
    expect(parseDecimal(' 180 ')).toBe(180);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('1,000.5')).toBeNull();
    expect(parseInteger('8000')).toBe(8000);
    expect(parseInteger('')).toBeNull();
    expect(parseInteger('80.5')).toBeUndefined();
  });

  it('formats stored values with one decimal at most', () => {
    expect(formatOneDecimal(80)).toBe('80');
    expect(formatOneDecimal(79.46)).toBe('79.5');
  });
});

describe('dates', () => {
  it('computes the age, clamped to 0–120', () => {
    const today = new Date(2026, 11, 13);
    expect(ageInYears(new Date(1990, 11, 13), today)).toBe(36);
    expect(ageInYears(new Date(1990, 11, 14), today)).toBe(35);
    expect(ageInYears(new Date(2030, 0, 1), today)).toBe(0);
    expect(ageInYears(new Date(1880, 0, 1), today)).toBe(120);
  });

  it('round-trips local date keys', () => {
    const date = new Date(2026, 0, 5, 23, 59);
    expect(localDateKey(date)).toBe('2026-01-05');
    expect(parseDateKey('2026-01-05')?.getDate()).toBe(5);
    expect(parseDateKey('2026-02-30')).toBeNull();
  });
});
