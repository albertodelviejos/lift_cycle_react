import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { AppText } from './AppText';
import { useTheme } from './theme';

export type TabIconName = React.ComponentProps<typeof MaterialIcons>['name'];

export interface TabIcons {
  icon: TabIconName;
  selectedIcon?: TabIconName;
}

/** The Flutter app's Material 3 NavigationBar: 76 pt tall, a pill indicator behind the icon. */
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
        height: 76 + insets.bottom,
        paddingBottom: insets.bottom,
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const options = descriptors[route.key]?.options;
        const label = options?.title ?? route.name;
        const icon = icons[route.name];
        const name = (focused ? icon?.selectedIcon : undefined) ?? icon?.icon ?? 'circle';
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
              <MaterialIcons
                name={name}
                size={24}
                color={focused ? colors.onPrimaryContainer : colors.onSurfaceVariant}
              />
            </View>
            <AppText variant="labelSmall" color={focused ? 'onSurface' : 'onSurfaceVariant'}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
