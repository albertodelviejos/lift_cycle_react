import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from './AppText';
import { radius, spacing, typography, useTheme, withAlpha } from './theme';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
}

/** theme.dart's inputDecorationTheme: filled, radius 14, outline that turns primary on focus. */
export function TextField({ label, error, onFocus, onBlur, style, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.outlineVariant;

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="labelMedium" color={error ? 'error' : 'onSurfaceVariant'}>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.onSurfaceVariant}
        selectionColor={colors.primary}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          typography.bodyLarge,
          {
            color: colors.onSurface,
            backgroundColor: withAlpha(colors.surfaceContainerHighest, 0.45),
            borderRadius: radius.input,
            borderWidth: focused || error ? 2 : 1,
            borderColor,
            paddingHorizontal: focused || error ? 15 : 16,
            paddingVertical: focused || error ? 15 : 16,
          },
          style,
        ]}
      />
      {error ? (
        <AppText variant="bodySmall" color="error">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
