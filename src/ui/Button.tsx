import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';

import { AppText } from './AppText';
import { radius, useTheme, withAlpha } from './theme';

export type ButtonVariant = 'filled' | 'outlined' | 'text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  /** `error` paints a filled button in the error colour (the delete confirmation). */
  tone?: 'primary' | 'error';
  loading?: boolean;
  /** Shown next to the spinner while loading (Flutter's "Saving..."). Without it, only the spinner. */
  loadingLabel?: string;
  icon?: React.ReactNode;
}

/** theme.dart's filled, outlined and text buttons: 52 pt tall (48 for text), radius 16. */
export function Button({
  label,
  variant = 'filled',
  tone = 'primary',
  loading = false,
  loadingLabel,
  disabled,
  icon,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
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
        minHeight: variant === 'text' ? 48 : 52,
        minWidth: 48,
        paddingHorizontal: variant === 'text' ? 12 : 22,
        paddingVertical: variant === 'text' ? 10 : 14,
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon}
          <AppText variant="labelLarge" style={{ color: foreground }}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}
