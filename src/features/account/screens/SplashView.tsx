import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ActivityIndicator, View } from 'react-native';

import { AppText, spacing, useTheme } from '@/ui';

/** The Flutter app's loading screen while the account's data loads. */
export function SplashView() {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel="Loading"
      testID="splash"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.md,
        backgroundColor: colors.background,
      }}
    >
      <MaterialIcons name="fitness-center" size={44} color={colors.primary} />
      <AppText style={{ fontSize: 22, fontWeight: '700', letterSpacing: 4 }}>LIFT CYCLE</AppText>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
