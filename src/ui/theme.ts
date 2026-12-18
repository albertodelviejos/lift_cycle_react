import { useColorScheme, type TextStyle } from 'react-native';

/**
 * Colours from the Flutter app's theme.dart. Values that theme.dart takes from
 * `ColorScheme.fromSeed(0xFF63832B)` without overriding them (error, inverse surface) are the
 * Material 3 tones for that seed.
 */
const light = {
  background: '#F4F6EE',
  primary: '#46651E',
  onPrimary: '#FFFFFF',
  primaryContainer: '#E5F2CE',
  onPrimaryContainer: '#263A10',
  secondary: '#9E4A23',
  onSecondary: '#FFFFFF',
  // Not overridden in theme.dart: the seed's secondary-container tones.
  secondaryContainer: '#DCE7C8',
  onSecondaryContainer: '#151E0B',
  tertiary: '#24695B',
  surface: '#FEFFFA',
  onSurface: '#18201C',
  onSurfaceVariant: '#5B665A',
  surfaceContainerHighest: '#EAF0E4',
  outline: '#7A8676',
  outlineVariant: '#DCE3D5',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  inverseSurface: '#2F312A',
  inverseOnSurface: '#F1F1E7',
};

export type ColorName = keyof typeof light;
export type Colors = Record<ColorName, string>;

const dark: Colors = {
  background: '#0D130F',
  primary: '#D1F58A',
  onPrimary: '#18201C',
  primaryContainer: '#303F22',
  onPrimaryContainer: '#D1F58A',
  secondary: '#FFBF97',
  onSecondary: '#44200D',
  secondaryContainer: '#404A33',
  onSecondaryContainer: '#DCE7C8',
  tertiary: '#91D5C6',
  surface: '#151C18',
  onSurface: '#F0F3EA',
  onSurfaceVariant: '#B0BBAE',
  surfaceContainerHighest: '#28312A',
  outline: '#7C897B',
  outlineVariant: '#354034',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  inverseSurface: '#E3E3D9',
  inverseOnSurface: '#2F312A',
};

/**
 * The Material 3 type scale (Flutter's englishLike2021) with theme.dart's overrides. Flutter gives
 * line heights as a multiple of the font size, so they are kept exact rather than rounded: a
 * rounded 42 for 42.5 moved everything under the Today title by a point.
 */
export const typography = {
  headlineLarge: { fontSize: 34, lineHeight: 34 * 1.25, fontWeight: '800', letterSpacing: -1.2 },
  headlineMedium: { fontSize: 28, lineHeight: 28 * 1.29, fontWeight: '700', letterSpacing: -0.8 },
  headlineSmall: { fontSize: 24, lineHeight: 24 * 1.33, fontWeight: '700', letterSpacing: -0.6 },
  titleLarge: { fontSize: 21, lineHeight: 21 * 1.27, fontWeight: '700', letterSpacing: -0.4 },
  titleMedium: { fontSize: 16, lineHeight: 16 * 1.5, fontWeight: '600', letterSpacing: 0.15 },
  titleSmall: { fontSize: 14, lineHeight: 14 * 1.43, fontWeight: '500', letterSpacing: 0.1 },
  bodyLarge: { fontSize: 16, lineHeight: 16 * 1.45, fontWeight: '400', letterSpacing: 0.5 },
  bodyMedium: { fontSize: 14, lineHeight: 14 * 1.4, fontWeight: '400', letterSpacing: 0.25 },
  bodySmall: { fontSize: 12, lineHeight: 12 * 1.33, fontWeight: '400', letterSpacing: 0.4 },
  labelLarge: { fontSize: 14, lineHeight: 14 * 1.43, fontWeight: '700', letterSpacing: 0.1 },
  labelMedium: { fontSize: 12, lineHeight: 12 * 1.33, fontWeight: '500', letterSpacing: 0.5 },
  labelSmall: { fontSize: 11, lineHeight: 11 * 1.45, fontWeight: '600', letterSpacing: 0.5 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** AppSpacing in theme.dart. */
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** AppRadius in theme.dart, plus the component radii it sets. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  card: 20,
  button: 16,
  input: 14,
  chip: 12,
  sheet: 28,
} as const;

export interface Theme {
  dark: boolean;
  colors: Colors;
}

export const lightTheme: Theme = { dark: false, colors: light };
export const darkTheme: Theme = { dark: true, colors: dark };

/** Follows the system appearance, as the Flutter app does. */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}

/** `color` at `alpha` (0–1), for the translucent fills theme.dart uses. */
export function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return color + value.toString(16).padStart(2, '0').toUpperCase();
}
