import { Text, type TextProps } from 'react-native';

import { correctTextStyle, useTextScaleCorrection } from './textScale';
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
  // Flutter's text scale for the accessibility sizes (see textScale.ts).
  const correction = useTextScaleCorrection(props.maxFontSizeMultiplier ?? undefined);
  return (
    <Text
      {...props}
      style={correctTextStyle(
        [
          typography[variant],
          { color: colors[color] },
          tabular && { fontVariant: ['tabular-nums'] },
          style,
        ],
        props.allowFontScaling === false ? 1 : correction,
      )}
    />
  );
}
