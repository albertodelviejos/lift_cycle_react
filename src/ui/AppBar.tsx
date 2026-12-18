import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './IconButton';
import { PageTitle } from './PageTitle';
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
          // Flutter: a 56 pt leading area (the 48 pt button centred), then titleSpacing 20.
          gap: back ? 24 : 0,
        }}
      >
        {back ? (
          <IconButton
            icon="arrow_back"
            label="Back"
            // theme.dart's app bar foregroundColor, not the icon buttons' onSurfaceVariant.
            color={colors.onSurface}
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
