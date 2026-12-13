import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './IconButton';
import { PageTitle } from './PageTitle';
import { useTheme } from './theme';

/** theme.dart's app bar: 72 pt (taller when a large-text title wraps), left-aligned headlineMedium title, back arrow when pushed. */
export function AppBar({ title, back = true }: { title: string; back?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: colors.background }}>
      <View
        style={{
          // Grows when a large-text title wraps.
          minHeight: 72,
          paddingVertical: 8,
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
        <PageTitle title={title} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
