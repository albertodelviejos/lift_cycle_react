import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { createFakeBackend, createTestClient } from '@test/fakeSupabase';
import { renderApp } from '@test/renderApp';
import { useColorScheme } from 'react-native';

import { createMemoryStore } from '@/lib/storage/kv';

import { Button, iconGap, textButtonPadding } from './Button';
import { Icon } from './Icon';
import { iconGlyphs } from './iconGlyphs';
import { maxLabelWidth } from './InputDecorator';
import { Switch } from './Switch';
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

  it("drops a text button's vertical padding as text grows, like Flutter's TextButton", () => {
    expect(textButtonPadding(1)).toEqual({ start: 12, end: 12, vertical: 8 });
    expect(textButtonPadding(1.5)).toEqual({ start: 10, end: 10, vertical: 4 });
    expect(textButtonPadding(2)).toEqual({ start: 8, end: 8, vertical: 0 });
    // The simulator's large-text mode: Flutter's 40/17.
    const large = textButtonPadding(40 / 17);
    expect(large.start).toBeCloseTo(8 - 4 * (40 / 17 - 2));
    expect(large.end).toBe(large.start);
    expect(large.vertical).toBe(0);
    expect(textButtonPadding(3.2)).toEqual({ start: 4, end: 4, vertical: 0 });
  });

  it("spaces a text button with an icon like Flutter's TextButton.icon", async () => {
    expect(textButtonPadding(1, true)).toEqual({ start: 12, end: 16, vertical: 8 });
    expect(textButtonPadding(1.5, true)).toEqual({ start: 8, end: 10, vertical: 4 });
    expect(textButtonPadding(40 / 17, true)).toEqual({ start: 4, end: 4, vertical: 0 });
    expect([0.8, 1, 1.5, 2, 40 / 17].map(iconGap)).toEqual([8, 8, 6, 4, 4]);

    // React Native's Jest setup reports a font scale of 2.
    const { rerender } = await render(<Button label="Sign out" variant="text" icon="logout" />);
    expect(screen.getByRole('button')).toHaveStyle({ paddingStart: 4, paddingEnd: 4 });
    await rerender(<Button label="Sign out" variant="text" />);
    expect(screen.getByRole('button')).toHaveStyle({ paddingStart: 8, paddingEnd: 8 });
  });
});

const glyph = (name: keyof typeof iconGlyphs) => String.fromCodePoint(iconGlyphs[name]);

describe('TextField', () => {
  it('shows its label and error text', async () => {
    await render(<TextField label="Email" error="Invalid email" value="ana" />);
    expect(screen.getByLabelText('Email')).toHaveDisplayValue('ana');
    expect(screen.getByText('Invalid email')).toBeOnTheScreen();
  });

  // Flutter's InputDecorator: the label is onSurfaceVariant, primary while focused and the
  // error colour with an error; the field itself carries the label for VoiceOver.
  it('colours its floating label like the Flutter decoration', async () => {
    const { rerender } = await render(<TextField label="Email" value="" />);
    const label = () => screen.getByText('Email');
    expect(label()).toHaveStyle({ color: lightTheme.colors.onSurfaceVariant });

    await fireEvent(screen.getByLabelText('Email'), 'focus');
    expect(label()).toHaveStyle({ color: lightTheme.colors.primary });

    await rerender(<TextField label="Email" value="" error="Enter your email" />);
    expect(label()).toHaveStyle({ color: lightTheme.colors.error });
  });

  it('turns its suffix icon red with an error, like Flutter', async () => {
    const field = (error: string | null) => (
      <TextField
        label="Password"
        value=""
        error={error}
        suffix={{ icon: 'visibility_outlined', label: 'Show password', onPress: jest.fn() }}
      />
    );
    const { rerender } = await render(field(null));
    const eye = () =>
      within(screen.getByRole('button', { name: 'Show password' })).getByText(
        glyph('visibility_outlined'),
      );
    expect(eye()).toHaveStyle({ color: lightTheme.colors.onSurfaceVariant });
    await rerender(field('Enter your password'));
    expect(eye()).toHaveStyle({ color: lightTheme.colors.error });
  });
});

describe('Icon', () => {
  it("draws Flutter's glyph from the app's icon font and ignores the text size setting", async () => {
    await render(<Icon name="email_outlined" color="#000000" testID="icon" />);
    const icon = screen.getByTestId('icon');
    expect(icon).toHaveTextContent(String.fromCodePoint(0xf018));
    expect(icon).toHaveStyle({ fontFamily: 'LiftCycleIcons', fontSize: 24 });
    expect(icon).toHaveProp('allowFontScaling', false);
  });
});

describe('Switch', () => {
  it('toggles on press and exposes its state', async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    await render(<Switch value accessibilityLabel="Use Kilograms" onValueChange={onValueChange} />);
    const control = screen.getByRole('switch', { name: 'Use Kilograms' });
    expect(control).toBeChecked();
    await user.press(control);
    expect(onValueChange).toHaveBeenCalledWith(false);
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

describe('app bar', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)(
    "draws the back arrow in theme.dart's onSurface in %s mode",
    async (scheme, theme) => {
      jest.mocked(useColorScheme).mockReturnValue(scheme);
      const supabase = createTestClient(createFakeBackend());
      await renderApp({ supabase, store: createMemoryStore() }, { initialUrl: '/register' });
      const back = await screen.findByRole('button', { name: 'Back' });
      expect(within(back).getByText(glyph('arrow_back'))).toHaveStyle({
        color: theme.colors.onSurface,
      });
    },
  );
});

describe('field label width', () => {
  it("cuts the resting label where Flutter's InputDecorator does", () => {
    // Settings' half-width Height field: 161 pt less 4 + 4 gap padding, the 48 pt icon and 16 pt
    // padding leaves 89 pt, so "Height (cm)" ends in an ellipsis as in Flutter.
    expect(maxLabelWidth(161, false, true, false)).toBe(89);
    // The password eye takes its 48 pt box while the label rests in the field...
    expect(maxLabelWidth(306, false, true, true)).toBe(306 - 8 - 48 - 48);
    // ...but not once it floats, drawn at 75%.
    expect(maxLabelWidth(306, true, true, true)).toBeCloseTo((306 - 8 - 48 - 16) / 0.75);
    expect(maxLabelWidth(200, false, false, false)).toBe(200 - 8 - 16 - 16);
  });
});
