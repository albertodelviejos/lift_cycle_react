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
            // Grows when a large-text title wraps.
            minHeight: 72,
            paddingVertical: 8,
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
          { padding: spacing.md, paddingBottom: spacing.xl + insets.bottom, gap: spacing.md },
          contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}
