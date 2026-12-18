import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme, withAlpha } from './theme';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** theme.dart's bottom sheet: surface colour, 28 pt top corners and a drag handle. */
export function BottomSheet({ visible, onClose, children }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [offset] = useState(() => new Animated.Value(400));

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        offset.setValue(0);
        return;
      }
      offset.setValue(400);
      Animated.timing(offset, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [visible, offset]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityLabel="Close"
          accessibilityRole="button"
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.32)',
          }}
        />
        <Animated.View
          accessibilityViewIsModal
          style={{
            transform: [{ translateY: offset }],
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            paddingBottom: insets.bottom + spacing.md,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 32,
              height: 4,
              borderRadius: 2,
              marginVertical: 22,
              backgroundColor: withAlpha(colors.onSurfaceVariant, 0.4),
            }}
          />
          <View style={{ paddingHorizontal: spacing.lg }}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}
