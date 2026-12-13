import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable } from 'react-native';

import { useTheme, withAlpha } from './theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export interface IconButtonProps {
  icon: IconName;
  /** Read by VoiceOver; Flutter's `tooltip`. */
  label: string;
  onPress: () => void;
  /** `tonal` is Flutter's IconButton.filledTonal. */
  variant?: 'standard' | 'tonal';
  disabled?: boolean;
  testID?: string;
}

/** A 48 pt Material icon button. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'standard',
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
          ? colors.primaryContainer
          : pressed
            ? withAlpha(colors.onSurface, 0.08)
            : 'transparent',
        opacity: disabled ? 0.38 : pressed && tonal ? 0.85 : 1,
      })}
    >
      <MaterialIcons
        name={icon}
        size={24}
        color={tonal ? colors.onPrimaryContainer : colors.onSurfaceVariant}
      />
    </Pressable>
  );
}
