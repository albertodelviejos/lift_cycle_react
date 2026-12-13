import { type StyleProp, type TextStyle } from 'react-native';

import { AppText } from './AppText';

/**
 * Flutter's AppBar caps its title's text scaling at 1.34 (`_kMaxTitleTextScaleFactor`); past
 * that, larger text settings don't grow the title.
 */
export const MAX_TITLE_FONT_SCALE = 1.34;

/** An app bar title: headlineMedium on one line, ending in "…" when too long, like Flutter. */
export function PageTitle({ title, style }: { title: string; style?: StyleProp<TextStyle> }) {
  return (
    <AppText
      variant="headlineMedium"
      accessibilityRole="header"
      numberOfLines={1}
      maxFontSizeMultiplier={MAX_TITLE_FONT_SCALE}
      style={style}
    >
      {title}
    </AppText>
  );
}
