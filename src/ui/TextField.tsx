import { useState } from 'react';
import { TextInput, type TextInputInstance, type TextInputProps } from 'react-native';

import { type IconName } from './Icon';
import { IconButton } from './IconButton';
import { FIELD, FieldSuffix, InputDecorator } from './InputDecorator';
import { correctTextStyle, useFlutterTextScale, useTextScaleCorrection } from './textScale';
import { typography, useTheme } from './theme';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  /** Leading icon, like Flutter's `prefixIcon`. */
  icon?: IconName;
  /** An icon button at the end, like Flutter's `suffixIcon` (the password eye). */
  suffix?: { icon: IconName; label: string; onPress: () => void };
  /** The colour behind the field; defaults to a card's surface. */
  background?: string;
  ref?: React.Ref<TextInputInstance>;
}

/** A TextFormField with theme.dart's decoration: the label floats onto the border. */
export function TextField({
  label,
  error,
  icon,
  suffix,
  background,
  onFocus,
  onBlur,
  style,
  ref,
  value,
  defaultValue,
  editable,
  ...props
}: TextFieldProps) {
  const { colors } = useTheme();
  const textScale = useFlutterTextScale();
  const correction = useTextScaleCorrection();
  const [focused, setFocused] = useState(false);
  const hasText = (value ?? defaultValue ?? '') !== '';

  return (
    <InputDecorator
      label={label}
      floated={focused || hasText}
      focused={focused}
      error={error}
      disabled={editable === false}
      icon={icon}
      {...(background !== undefined ? { background } : {})}
      suffix={
        suffix ? (
          <FieldSuffix>
            <IconButton
              icon={suffix.icon}
              label={suffix.label}
              onPress={suffix.onPress}
              color={error ? colors.error : colors.onSurfaceVariant}
            />
          </FieldSuffix>
        ) : null
      }
    >
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        {...props}
        {...(value !== undefined ? { value } : {})}
        {...(defaultValue !== undefined ? { defaultValue } : {})}
        {...(editable !== undefined ? { editable } : {})}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        // bodyLarge without its line height: a one-line iOS text field centres its text, and a
        // line height can shift it. The minimum height keeps Flutter's 23 pt line, scaled with
        // the text as Flutter's is.
        style={correctTextStyle(
          [
            {
              fontSize: typography.bodyLarge.fontSize,
              fontWeight: typography.bodyLarge.fontWeight,
              letterSpacing: typography.bodyLarge.letterSpacing,
              color: colors.onSurface,
              paddingVertical: FIELD.padding,
              paddingHorizontal: 0,
              minHeight: typography.bodyLarge.lineHeight * textScale + FIELD.padding * 2,
            },
            style,
          ],
          correction,
        )}
      />
    </InputDecorator>
  );
}
