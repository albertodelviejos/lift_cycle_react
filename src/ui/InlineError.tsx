import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { View } from 'react-native';

import { AppText } from './AppText';
import { radius, spacing, useTheme, withAlpha } from './theme';

/** The Flutter auth screens' error box: error container, an icon and small text. */
export function InlineError({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: withAlpha(colors.errorContainer, 0.75),
      }}
    >
      <MaterialIcons name="error-outline" size={18} color={colors.onErrorContainer} />
      <AppText variant="bodySmall" color="onErrorContainer" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}
