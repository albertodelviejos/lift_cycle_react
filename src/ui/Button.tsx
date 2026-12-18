import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { useFlutterTextScale } from './textScale';
import { radius, useTheme, withAlpha } from './theme';

export interface ButtonPadding {
  start: number;
  end: number;
  vertical: number;
}

/**
 * Flutter's `ButtonStyleButton.scaledPadding`: a button's default padding at 1x text, moving to
 * the 2x value as the text scale goes from 1 to 2, then to the 3x value up to 3, and the 3x
 * value beyond.
 */
export function scaledPadding(
  scale: number,
  at1x: ButtonPadding,
  at2x: ButtonPadding,
  at3x: ButtonPadding,
): ButtonPadding {
  const lerp = (a: ButtonPadding, b: ButtonPadding, t: number) => ({
    start: a.start + (b.start - a.start) * t,
    end: a.end + (b.end - a.end) * t,
    vertical: a.vertical + (b.vertical - a.vertical) * t,
  });
  if (scale <= 1) return at1x;
  if (scale < 2) return lerp(at1x, at2x, scale - 1);
  if (scale < 3) return lerp(at2x, at3x, scale - 2);
  return at3x;
}

/**
 * theme.dart sets the filled and outlined buttons' padding (22 by 14), but only the text button's
 * minimum size, so that one keeps Flutter's default, which loses its vertical padding as text
 * grows (a 48 pt "Create account" at the largest sizes, not 67). `TextButton.icon` has its own.
 */
export function textButtonPadding(scale: number, hasIcon = false): ButtonPadding {
  return hasIcon
    ? scaledPadding(
        scale,
        { start: 12, end: 16, vertical: 8 },
        { start: 4, end: 4, vertical: 0 },
        { start: 4, end: 4, vertical: 0 },
      )
    : scaledPadding(
        scale,
        { start: 12, end: 12, vertical: 8 },
        { start: 8, end: 8, vertical: 0 },
        { start: 4, end: 4, vertical: 0 },
      );
}

/** The space between a button's icon and label: 8 pt, down to 4 at 2x text, in every variant. */
export function iconGap(scale: number): number {
  return 8 - 4 * (Math.min(Math.max(scale, 1), 2) - 1);
}

const FILLED_PADDING: ButtonPadding = { start: 22, end: 22, vertical: 14 };

export type ButtonVariant = 'filled' | 'outlined' | 'text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  /** `error` paints a filled button in the error colour (the delete confirmation). */
  tone?: 'primary' | 'error';
  loading?: boolean;
  /** Shown next to the spinner while loading (Flutter's "Saving..."). Without it, only the spinner. */
  loadingLabel?: string;
  /** Drawn at 18 pt in the label colour, like Flutter's `ElevatedButton.icon`. */
  icon?: IconName;
  /** A fixed height, for the screens that wrap the button in `SizedBox(height: 50)` or 48. */
  height?: number;
}

/** theme.dart's filled, outlined and text buttons: at least 52 pt tall (48 for text), radius 16. */
export function Button({
  label,
  variant = 'filled',
  tone = 'primary',
  loading = false,
  loadingLabel,
  disabled,
  icon,
  height,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const textScale = useFlutterTextScale();
  const padding =
    variant === 'text' ? textButtonPadding(textScale, icon !== undefined) : FILLED_PADDING;
  const inactive = disabled === true || loading;
  const foreground = inactive
    ? withAlpha(colors.onSurface, 0.38)
    : variant === 'filled'
      ? tone === 'error'
        ? colors.onError
        : colors.onPrimary
      : tone === 'error'
        ? colors.error
        : colors.primary;
  const background =
    variant !== 'filled'
      ? 'transparent'
      : inactive
        ? withAlpha(colors.onSurface, 0.12)
        : tone === 'error'
          ? colors.error
          : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      {...props}
      style={({ pressed }) => ({
        minHeight: height ?? (variant === 'text' ? 48 : 52),
        height,
        minWidth: 48,
        paddingStart: padding.start,
        paddingEnd: padding.end,
        paddingVertical: padding.vertical,
        borderRadius: radius.button,
        backgroundColor: background,
        borderWidth: variant === 'outlined' ? 1 : 0,
        borderColor: colors.outlineVariant,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {loading && loadingLabel === undefined ? (
        <ActivityIndicator color={foreground} />
      ) : loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator size="small" color={foreground} />
          <AppText variant="labelLarge" style={{ color: foreground }}>
            {loadingLabel}
          </AppText>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: iconGap(textScale) }}>
          {icon ? <Icon name={icon} size={18} color={foreground} /> : null}
          <AppText variant="labelLarge" style={{ color: foreground }}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}
