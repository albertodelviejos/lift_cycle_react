import { Text, type StyleProp, type TextStyle } from 'react-native';

import { ICON_FONT_FAMILY, iconGlyphs, type IconName } from './iconGlyphs';

export type { IconName };

/**
 * A Material icon drawn from the same font as the Flutter app (Flutter's `Icons.*` names), so
 * outlined and rounded variants look the same. Like Flutter's `Icon`, it ignores the text size
 * setting. The font is embedded by the expo-font plugin in app.config.ts.
 */
export function Icon({
  name,
  size = 24,
  color,
  style,
  testID,
}: {
  name: IconName;
  size?: number;
  color: string;
  style?: StyleProp<TextStyle>;
  testID?: string;
}) {
  return (
    <Text
      testID={testID}
      accessible={false}
      importantForAccessibility="no"
      allowFontScaling={false}
      style={[
        {
          fontFamily: ICON_FONT_FAMILY,
          fontSize: size,
          fontWeight: 'normal',
          fontStyle: 'normal',
          color,
        },
        style,
      ]}
    >
      {String.fromCodePoint(iconGlyphs[name])}
    </Text>
  );
}
