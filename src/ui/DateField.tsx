import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { FIELD, InputDecorator } from './InputDecorator';
import { spacing, useTheme } from './theme';

export interface DateFieldProps {
  label: string;
  value: Date | null;
  onChange: (value: Date) => void;
  /** Shown in the field: the value formatted, or a placeholder. */
  display: string;
  /** Extra text at the end of the field (for example the age). */
  hint?: string | null;
  /** The date the picker opens at when there is no value. */
  initial: Date;
  minimum: Date;
  maximum: Date;
  icon?: IconName;
  disabled?: boolean;
}

/** A date field. The iOS calendar opens in a bottom sheet with Cancel and OK. */
export function DateField({
  label,
  value,
  onChange,
  display,
  hint,
  initial,
  minimum,
  maximum,
  icon,
  disabled = false,
}: DateFieldProps) {
  const { colors, dark } = useTheme();
  const [draft, setDraft] = useState<Date | null>(null);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${display}${hint ? `, ${hint}` : ''}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setDraft(value ?? initial);
        }}
      >
        {/* Flutter's InputDecorator around a row: the label always floats. */}
        <InputDecorator label={label} floated disabled={disabled} icon={icon}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: FIELD.padding,
            }}
          >
            <AppText variant="bodyMedium" style={{ flex: 1 }}>
              {display}
            </AppText>
            {hint ? (
              <AppText variant="bodySmall" color="onSurfaceVariant">
                {hint}
              </AppText>
            ) : null}
            <Icon
              name="calendar_month_outlined"
              color={colors.primary}
              style={{ marginLeft: spacing.sm }}
            />
          </View>
        </InputDecorator>
      </Pressable>
      <BottomSheet
        visible={draft !== null}
        onClose={() => {
          setDraft(null);
        }}
      >
        <AppText variant="titleLarge">{label}</AppText>
        {draft ? (
          <DateTimePicker
            testID="date-picker"
            value={draft}
            mode="date"
            display="inline"
            minimumDate={minimum}
            maximumDate={maximum}
            accentColor={colors.primary}
            themeVariant={dark ? 'dark' : 'light'}
            onValueChange={(_event, date) => {
              setDraft(date);
            }}
          />
        ) : null}
        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Cancel"
              variant="outlined"
              onPress={() => {
                setDraft(null);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label="OK"
              onPress={() => {
                if (draft) onChange(draft);
                setDraft(null);
              }}
            />
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}
