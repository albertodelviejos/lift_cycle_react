import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { Switch } from './Switch';
import { radius, spacing, useTheme, type ColorName } from './theme';

export type { IconName };

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: ColorName;
  /** Shows the icon on a tinted 42 pt tile, like the Flutter settings cards. */
  iconTile?: { background: ColorName; foreground: ColorName };
  titleColor?: ColorName;
  trailing?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
}

/**
 * A Material 3 ListTile with theme.dart's 20 pt side padding: at least 76 pt tall with a
 * subtitle (56 without), 12 pt above and below longer text, content centred.
 */
export function ListRow({
  title,
  subtitle,
  icon,
  iconColor = 'primary',
  iconTile,
  titleColor = 'onSurface',
  trailing,
  onPress,
  disabled = false,
  testID,
}: ListRowProps) {
  const { colors } = useTheme();
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: 20,
        paddingVertical: 12,
        minHeight: subtitle ? 76 : 56,
        opacity: disabled ? 0.38 : 1,
      }}
    >
      {icon && iconTile ? (
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: radius.lg,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors[iconTile.background],
          }}
        >
          <Icon name={icon} color={colors[iconTile.foreground]} />
        </View>
      ) : icon ? (
        <Icon name={icon} color={colors[iconColor]} />
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyLarge" color={titleColor}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodyMedium" color="onSurfaceVariant">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.surfaceContainerHighest : undefined,
      })}
    >
      {content}
    </Pressable>
  );
}

export interface SwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

/** A Material SwitchListTile. */
export function SwitchRow({ title, subtitle, value, onValueChange, disabled }: SwitchRowProps) {
  return (
    <ListRow
      title={title}
      {...(subtitle !== undefined ? { subtitle } : {})}
      trailing={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled === true}
        />
      }
    />
  );
}
