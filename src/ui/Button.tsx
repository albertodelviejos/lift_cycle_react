import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';

import { AppText } from './AppText';
import { radius, useTheme, withAlpha } from './theme';

export type ButtonVariant = 'filled' | 'outlined' | 'text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: React.ReactNode;
}

/** theme.dart's filled, outlined and text buttons: 52 pt tall (48 for text), radius 16. */
export function Button({
  label,
  variant = 'filled',
  loading = false,
  disabled,
  icon,
  ...props
}: ButtonProps) {
  const { colors } = useTheme();
  const inactive = disabled === true || loading;
  const foreground = inactive
    ? withAlpha(colors.onSurface, 0.38)
    : variant === 'filled'
      ? colors.onPrimary
      : colors.primary;
  const background =
    variant !== 'filled'
      ? 'transparent'
      : inactive
        ? withAlpha(colors.onSurface, 0.12)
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
      {loading ? (
        <ActivityIndicator color={foreground} />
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
