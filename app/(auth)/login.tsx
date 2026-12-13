import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { View } from 'react-native';

import { AppText, Card, Screen, radius, spacing, useTheme, withAlpha } from '@/ui';

/** Placeholder until phase 2 brings sign-in and sign-up. The header copies the Flutter login. */
export default function LoginScreen() {
  const { colors } = useTheme();
  return (
    <Screen contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.lg,
          borderRadius: radius.xl,
          backgroundColor: colors.primaryContainer,
        }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: withAlpha(colors.surface, 0.75),
          }}
        >
          <MaterialIcons name="fitness-center" size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="headlineSmall" accessibilityRole="header">
            Lift Cycle
          </AppText>
          <AppText variant="bodyMedium" color="onSurfaceVariant">
            Your training. Your records. Your next step.
          </AppText>
        </View>
      </View>
      <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
        <AppText variant="titleLarge">Welcome back</AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant" testID="login-placeholder">
          Sign-in arrives in the next build.
        </AppText>
      </Card>
    </Screen>
  );
}
