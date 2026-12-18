import { todayLabel } from './TodayScreen';

it('formats the date like the Flutter header', () => {
  expect(todayLabel(new Date(2026, 11, 13))).toBe('SUNDAY, 13 DEC');
  expect(todayLabel(new Date(2027, 0, 4))).toBe('MONDAY, 4 JAN');
});
