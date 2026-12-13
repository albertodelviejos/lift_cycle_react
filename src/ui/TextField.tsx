import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { AppText } from './AppText';
import { radius, spacing, typography, useTheme, withAlpha } from './theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  /** Leading icon, like Flutter's `prefixIcon`. */
  icon?: IconName;
  /** Trailing control inside the field, like Flutter's `suffixIcon`. */
  accessory?: React.ReactNode;
  ref?: React.Ref<TextInputInstance>;
}

/** theme.dart's inputDecorationTheme: filled, radius 14, outline that turns primary on focus. */
export function TextField({
  label,
  error,
  icon,
  accessory,
  onFocus,
  onBlur,
  style,
  ref,
  ...props
}: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const emphasised = focused || Boolean(error);
  const borderColor = error ? colors.error : focused ? colors.primary : colors.outlineVariant;

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="labelMedium" color={error ? 'error' : 'onSurfaceVariant'}>
        {label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: withAlpha(colors.surfaceContainerHighest, 0.45),
          borderRadius: radius.input,
          borderWidth: emphasised ? 2 : 1,
          borderColor,
          paddingLeft: (icon ? 12 : 16) - (emphasised ? 1 : 0),
          paddingRight: (accessory ? 4 : 16) - (emphasised ? 1 : 0),
          gap: 12,
        }}
      >
        {icon ? <MaterialIcons name={icon} size={24} color={colors.onSurfaceVariant} /> : null}
        <TextInput
          ref={ref}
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
            { flex: 1, color: colors.onSurface, paddingVertical: emphasised ? 15 : 16 },
            style,
          ]}
        />
        {accessory}
      </View>
      {error ? (
        <AppText variant="bodySmall" color="error">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
