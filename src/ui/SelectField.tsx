import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon, type IconName } from './Icon';
import { FIELD, FieldSuffix, InputDecorator } from './InputDecorator';
import { spacing, useTheme } from './theme';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectFieldProps<T extends string> {
  label: string;
  value: T | null;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  icon?: IconName;
  disabled?: boolean;
}

/** A dropdown field. The options open in a bottom sheet. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  icon,
  disabled = false,
}: SelectFieldProps<T>) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${selected?.label ?? 'not set'}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setOpen(true);
        }}
      >
        <InputDecorator
          label={label}
          floated={selected !== undefined}
          disabled={disabled}
          icon={icon}
          suffix={
            <FieldSuffix>
              <Icon name="arrow_drop_down" color={colors.onSurfaceVariant} />
            </FieldSuffix>
          }
        >
          {/* DropdownButton's text style is titleMedium. */}
          <AppText
            variant="titleMedium"
            numberOfLines={1}
            style={{ paddingVertical: FIELD.padding, minHeight: 24 + FIELD.padding * 2 }}
          >
            {selected?.label ?? ''}
          </AppText>
        </InputDecorator>
      </Pressable>
      <BottomSheet
        visible={open}
        onClose={() => {
          setOpen(false);
        }}
      >
        <AppText variant="titleLarge" style={{ marginBottom: spacing.sm }}>
          {label}
        </AppText>
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: option.value === value }}
            onPress={() => {
              setOpen(false);
              onChange(option.value);
            }}
            style={{
              minHeight: 52,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <AppText variant="bodyLarge">{option.label}</AppText>
            {option.value === value ? <Icon name="check" color={colors.primary} /> : null}
          </Pressable>
        ))}
      </BottomSheet>
    </View>
  );
}
