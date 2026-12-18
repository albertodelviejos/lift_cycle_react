import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from './theme';

const TRACK = { width: 52, height: 32 };
const THUMB_ON = 24;
const THUMB_OFF = 16;

/**
 * The Material 3 switch the Flutter app shows on iOS too (it uses `Switch`, not
 * `Switch.adaptive`): a 52×32 track, outlined when off, with a thumb that grows from 16 to 24 pt.
 */
export function Switch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 200,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
      useNativeDriver: true,
    }).start();
  }, [value, progress]);

  const travel = TRACK.width - TRACK.height;
  const thumb = {
    position: 'absolute' as const,
    top: (TRACK.height - THUMB_ON) / 2,
    left: (TRACK.height - THUMB_ON) / 2,
    width: THUMB_ON,
    height: THUMB_ON,
    borderRadius: THUMB_ON / 2,
    transform: [
      { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, travel] }) },
      {
        scale: progress.interpolate({ inputRange: [0, 1], outputRange: [THUMB_OFF / THUMB_ON, 1] }),
      },
    ],
  };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        onValueChange(!value);
      }}
      style={{ opacity: disabled ? 0.38 : 1 }}
    >
      <View style={{ ...TRACK, borderRadius: TRACK.height / 2 }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: TRACK.height / 2,
              borderWidth: 2,
              borderColor: colors.outline,
              backgroundColor: colors.surfaceContainerHighest,
            },
          ]}
        />
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: TRACK.height / 2, backgroundColor: colors.primary, opacity: progress },
          ]}
        />
        <Animated.View style={[thumb, { backgroundColor: colors.outline }]} />
        <Animated.View style={[thumb, { backgroundColor: colors.onPrimary, opacity: progress }]} />
      </View>
    </Pressable>
  );
}
