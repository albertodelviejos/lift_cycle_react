import { Pressable } from 'react-native';

import { Icon, type IconName } from './Icon';
import { useTheme, withAlpha } from './theme';

export interface IconButtonProps {
  icon: IconName;
  /** Read by VoiceOver; Flutter's `tooltip`. */
  label: string;
  onPress: () => void;
  /** `tonal` is Flutter's IconButton.filledTonal. */
  variant?: 'standard' | 'tonal';
  /** Overrides the icon colour (Flutter's `color`). */
  color?: string;
  disabled?: boolean;
  testID?: string;
}

/** A 48 pt Material icon button; the tonal one is a 40 pt secondary-container circle. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'standard',
  color,
  disabled = false,
  testID,
}: IconButtonProps) {
  const { colors } = useTheme();
  const tonal = variant === 'tonal';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => ({
        width: tonal ? 40 : 48,
        height: tonal ? 40 : 48,
        margin: tonal ? 4 : 0,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tonal
          ? colors.secondaryContainer
          : pressed
            ? withAlpha(colors.onSurface, 0.08)
            : 'transparent',
        opacity: disabled ? 0.38 : pressed && tonal ? 0.85 : 1,
      })}
    >
      <Icon
        name={icon}
        color={color ?? (tonal ? colors.onSecondaryContainer : colors.onSurfaceVariant)}
      />
    </Pressable>
  );
}
