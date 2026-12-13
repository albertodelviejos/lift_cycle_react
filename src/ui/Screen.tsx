import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { spacing, useTheme } from './theme';

export interface ScreenProps extends ScrollViewProps {
  /** Left-aligned large title, like the Flutter app bar (72 pt tall, 20 pt inset). */
  title?: string;
  actions?: React.ReactNode;
  /** A bar that handles the top safe area itself, such as `AppBar`. Replaces `title`. */
  header?: React.ReactNode;
}

export function Screen({
  title,
  actions,
  header,
  children,
  contentContainerStyle,
  ...props
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: header === undefined ? insets.top : 0,
      }}
    >
      {header}
      {header === undefined && title !== undefined ? (
        <View
          style={{
            height: 72,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <AppText
            variant="headlineMedium"
            accessibilityRole="header"
            numberOfLines={1}
            // With very large text the title shrinks to fit its line instead of being cut off.
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={{ flexShrink: 1 }}
          >
            {title}
          </AppText>
          {actions}
        </View>
      ) : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        {...props}
        contentContainerStyle={[
          { padding: spacing.md, paddingBottom: spacing.xl + insets.bottom, gap: spacing.md },
          contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}
