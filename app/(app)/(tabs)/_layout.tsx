import { Tabs } from 'expo-router/js-tabs';

import { NavigationBar, type TabIcons } from '@/ui/NavigationBar';

/** The five tabs of main_navigation.dart, with its labels and icons. */
const icons: Record<string, TabIcons> = {
  index: { icon: 'home_outlined', selectedIcon: 'home_rounded' },
  programs: { icon: 'fitness_center_rounded' },
  history: { icon: 'history' },
  progress: { icon: 'insights_rounded' },
  food: { icon: 'restaurant_menu' },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <NavigationBar {...props} icons={icons} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="programs" options={{ title: 'Program' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="food" options={{ title: 'Food' }} />
    </Tabs>
  );
}
