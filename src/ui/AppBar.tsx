import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { useTheme } from './theme';

/** theme.dart's app bar: 72 pt, left-aligned headlineMedium title, back arrow when pushed. */
export function AppBar({ title, back = true }: { title: string; back?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: colors.background }}>
      <View
        style={{
          height: 72,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: back ? 4 : 20,
          paddingRight: 20,
          gap: back ? 4 : 0,
        }}
      >
        {back ? (
          <IconButton
            icon="arrow-back"
            label="Back"
            onPress={() => {
              router.back();
            }}
          />
        ) : null}
        <AppText
          variant="headlineMedium"
          accessibilityRole="header"
          numberOfLines={1}
          // With very large text the title shrinks to fit its line instead of being cut off.
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={{ flex: 1 }}
        >
          {title}
        </AppText>
      </View>
    </View>
  );
}
