import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { useTheme } from './theme';

export type TabIconName = IconName;

/** NavigationBar caps its labels' text scaling at 1.3 (`_kMaxLabelTextScaleFactor`). */
const MAX_LABEL_FONT_SCALE = 1.3;

export interface TabIcons {
  icon: TabIconName;
  selectedIcon?: TabIconName;
}

/**
 * The Flutter app's Material 3 NavigationBar: 76 pt tall under a 1 pt outline, a pill indicator
 * behind the selected icon, which takes Material's default onSecondaryContainer colour.
 */
export function NavigationBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  icons,
}: BottomTabBarProps & { icons: Record<string, TabIcons> }) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        height: 77 + insets.bottom,
        paddingBottom: insets.bottom,
        borderTopWidth: 1,
        borderTopColor: colors.outlineVariant,
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const options = descriptors[route.key]?.options;
        const label = options?.title ?? route.name;
        const icon = icons[route.name];
        const name = (focused ? icon?.selectedIcon : undefined) ?? icon?.icon ?? 'home_outlined';
        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            testID={`tab-${route.name}`}
            onPress={onPress}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <View
              style={{
                width: 64,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? colors.primaryContainer : 'transparent',
              }}
            >
              <Icon
                name={name}
                color={focused ? colors.onSecondaryContainer : colors.onSurfaceVariant}
              />
            </View>
            {/* theme.dart gives the labels `labelSmall` at w600, read before Flutter adds the
                type scale's sizes, so only the weight and the onSurface colour (for every tab)
                apply, on the bar's bodyMedium: 14 pt, letter spacing 0.25. */}
            <AppText
              variant="bodyMedium"
              color="onSurface"
              maxFontSizeMultiplier={MAX_LABEL_FONT_SCALE}
              style={{ fontWeight: '600' }}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
