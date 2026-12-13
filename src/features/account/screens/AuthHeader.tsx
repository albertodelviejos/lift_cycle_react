import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { AppText, radius, spacing, useTheme, withAlpha } from '@/ui';

/** The login header: primary container fading into the secondary colour at 18%. */
export function AuthHeader() {
  const { colors } = useTheme();
  return (
    <LinearGradient
      colors={[colors.primaryContainer, withAlpha(colors.secondary, 0.18)]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.xl,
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
        <AppText variant="headlineSmall" accessibilityRole="header" style={{ fontWeight: '600' }}>
          Lift Cycle
        </AppText>
        <AppText variant="bodyMedium" color="onSurfaceVariant">
          Your training. Your records. Your next step.
        </AppText>
      </View>
    </LinearGradient>
  );
}
