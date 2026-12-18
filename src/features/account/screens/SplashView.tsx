import { ActivityIndicator, View } from 'react-native';

import { AppText, useTheme } from '@/ui';
import { Icon } from '@/ui/Icon';

/**
 * The Flutter app's loading screen while the account's data loads. Its icon has ThemeData's
 * default icon colour (black at 87%, white in dark mode), not a scheme colour.
 */
export function SplashView() {
  const { colors, dark } = useTheme();
  return (
    <View
      accessibilityLabel="Loading"
      testID="splash"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <Icon name="fitness_center_rounded" size={44} color={dark ? '#FFFFFF' : '#000000DD'} />
      <AppText style={{ marginTop: 20, fontSize: 22, fontWeight: '700', letterSpacing: 4 }}>
        LIFT CYCLE
      </AppText>
      <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
    </View>
  );
}
