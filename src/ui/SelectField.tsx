import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { radius, spacing, useTheme, withAlpha } from './theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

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
    <View style={{ gap: spacing.xs }}>
      <AppText variant="labelMedium" color="onSurfaceVariant">
        {label}
      </AppText>
      <FieldFrame
        accessibilityLabel={`${label}, ${selected?.label ?? 'not set'}`}
        disabled={disabled}
        onPress={() => {
          setOpen(true);
        }}
        {...(icon ? { icon } : {})}
        trailing={
          <MaterialIcons name="arrow-drop-down" size={24} color={colors.onSurfaceVariant} />
        }
      >
        <AppText variant="bodyLarge" color={selected ? 'onSurface' : 'onSurfaceVariant'}>
          {selected?.label ?? ''}
        </AppText>
      </FieldFrame>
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
            {option.value === value ? (
              <MaterialIcons name="check" size={24} color={colors.primary} />
            ) : null}
          </Pressable>
        ))}
      </BottomSheet>
    </View>
  );
}

/** The box of a read-only field that opens a picker (select, date). */
export function FieldFrame({
  children,
  icon,
  trailing,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  icon?: IconName;
  trailing?: React.ReactNode;
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingLeft: icon ? 12 : 16,
        paddingRight: 12,
        borderRadius: radius.input,
        borderWidth: 1,
        borderColor: colors.outlineVariant,
        backgroundColor: withAlpha(colors.surfaceContainerHighest, 0.45),
        opacity: disabled ? 0.38 : 1,
      }}
    >
      {icon ? <MaterialIcons name={icon} size={24} color={colors.onSurfaceVariant} /> : null}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {children}
      </View>
      {trailing}
    </Pressable>
  );
}
