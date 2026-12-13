import { useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';

import { AppText } from './AppText';

/**
 * A page title (headlineMedium). At the default text size it keeps to one line and ends in
 * "…" when too long, like theme.dart's app bar. With larger text it wraps instead, up to three
 * lines, so the bar holding it must grow (minHeight, not height).
 *
 * Shrinking it to fit (adjustsFontSizeToFit) is not an option: inside a fixed-height bar with a
 * fixed line height, iOS rendered nothing at all at accessibility sizes.
 */
export function PageTitle({ title, style }: { title: string; style?: StyleProp<TextStyle> }) {
  const { fontScale } = useWindowDimensions();
  return (
    <AppText
      variant="headlineMedium"
      accessibilityRole="header"
      numberOfLines={fontScale > 1 ? 3 : 1}
      style={style}
    >
      {title}
    </AppText>
  );
}
