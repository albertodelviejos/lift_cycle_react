import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type ColorName, type TypographyVariant } from './theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorName;
  /** Tabular figures, for numbers that change in place (weights, timers, totals). */
  tabular?: boolean;
}

export function AppText({
  variant = 'bodyMedium',
  color = 'onSurface',
  tabular = false,
  style,
  ...props
}: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      {...props}
      style={[
        typography[variant],
        { color: colors[color] },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
