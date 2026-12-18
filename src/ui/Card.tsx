import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, useTheme } from './theme';

/**
 * theme.dart's cardTheme: surface colour, radius 20, 1 pt outline, no elevation, no margin.
 * Flutter paints the outline over the card's edge without taking space, so it is an overlay here:
 * a View border would push the content in by a point on each side.
 */
export function Card({ style, children, ...props }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      {...props}
      style={[
        { backgroundColor: colors.surface, borderRadius: radius.card, overflow: 'hidden' },
        style,
      ]}
    >
      {children}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius.card, borderWidth: 1, borderColor: colors.outlineVariant },
        ]}
      />
    </View>
  );
}
