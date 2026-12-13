import { View, type ViewProps } from 'react-native';

import { radius, useTheme } from './theme';

/** theme.dart's cardTheme: surface colour, radius 20, 1 pt outline, no elevation. */
export function Card({ style, ...props }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.outlineVariant,
          borderWidth: 1,
          borderRadius: radius.card,
          overflow: 'hidden',
        },
        style,
      ]}
    />
  );
}
