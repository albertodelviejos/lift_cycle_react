import { Tabs } from 'expo-router/js-tabs';

import { NavigationBar, type TabIcons } from '@/ui/NavigationBar';

/** The five tabs of the Flutter app, with its labels and Material icons. */
const icons: Record<string, TabIcons> = {
  index: { icon: 'home', selectedIcon: 'home-filled' },
  programs: { icon: 'fitness-center' },
  history: { icon: 'history' },
  progress: { icon: 'insights' },
  food: { icon: 'restaurant-menu' },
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
