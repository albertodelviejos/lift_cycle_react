import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageTitle } from './PageTitle';
import { spacing, useTheme } from './theme';

export interface ScreenProps extends ScrollViewProps {
  /** Left-aligned large title, like the Flutter app bar (72 pt tall, 20 pt inset). */
  title?: string;
  actions?: React.ReactNode;
  /** A bar that handles the top safe area itself, such as `AppBar`. Replaces `title`. */
  header?: React.ReactNode;
  /**
   * Centres the content vertically with 24 pt padding, like Flutter's
   * `SafeArea(Center(SingleChildScrollView(padding: 24)))`; it scrolls when it doesn't fit.
   */
  centered?: boolean;
}

export function Screen({
  title,
  actions,
  header,
  centered = false,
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
          <PageTitle title={title} style={{ flexShrink: 1 }} />
          {actions}
        </View>
      ) : null}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        {...props}
        contentContainerStyle={[
          centered
            ? {
                flexGrow: 1,
                justifyContent: 'center',
                padding: spacing.lg,
                paddingBottom: spacing.lg + insets.bottom,
              }
            : { padding: spacing.md, paddingBottom: spacing.xl + insets.bottom, gap: spacing.md },
          contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}
