import { render, screen, userEvent } from '@testing-library/react-native';
import { createFakeBackend, createTestClient } from '@test/fakeSupabase';
import { renderApp } from '@test/renderApp';
import { useColorScheme } from 'react-native';

import { createMemoryStore } from '@/lib/storage/kv';

import { Button } from './Button';
import { TextField } from './TextField';
import { darkTheme, lightTheme, withAlpha } from './theme';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));

describe('Button', () => {
  it('calls onPress and exposes its role and label', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<Button label="Sign in" onPress={onPress} />);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses while disabled or loading', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    const { rerender } = await render(<Button label="Save" onPress={onPress} disabled />);
    await user.press(screen.getByRole('button'));
    expect(screen.getByRole('button')).toBeDisabled();
    await rerender(<Button label="Save" onPress={onPress} loading />);
    await user.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeBusy();
  });
});

describe('TextField', () => {
  it('shows its label and error text', async () => {
    await render(<TextField label="Email" error="Invalid email" value="ana" />);
    expect(screen.getByLabelText('Email')).toHaveDisplayValue('ana');
    expect(screen.getByText('Invalid email')).toBeOnTheScreen();
  });
});

describe('theme', () => {
  it('matches the Flutter colours that define the identity', () => {
    expect(lightTheme.colors.primary).toBe('#46651E');
    expect(darkTheme.colors.primary).toBe('#D1F58A');
    expect(darkTheme.colors.onPrimary).toBe('#18201C');
    expect(lightTheme.colors.background).toBe('#F4F6EE');
    expect(darkTheme.colors.background).toBe('#0D130F');
  });

  it('builds translucent colours', () => {
    expect(withAlpha('#EAF0E4', 0.45)).toBe('#EAF0E473');
    expect(withAlpha('#000000', 2)).toBe('#000000FF');
  });
});

describe('login screen', () => {
  it.each(['light', 'dark'] as const)('renders in %s mode', async (scheme) => {
    jest.mocked(useColorScheme).mockReturnValue(scheme);
    const supabase = createTestClient(createFakeBackend());
    await renderApp({ supabase, store: createMemoryStore() });
    expect(await screen.findByRole('header', { name: 'Lift Cycle' })).toBeOnTheScreen();
    expect(screen.getByText('Welcome back')).toBeOnTheScreen();
    expect(screen.getByTestId('login-submit')).toBeOnTheScreen();
  });
});
