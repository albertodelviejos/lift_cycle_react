import { Stack } from 'expo-router';

import { SignedInUserProvider, useStarterBootstrap } from '@/features/account/queries';
import { SplashView } from '@/features/account/screens/SplashView';
import { useTheme } from '@/ui';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function AppLayout() {
  return (
    <SignedInUserProvider>
      <SignedInStack />
    </SignedInUserProvider>
  );
}

function SignedInStack() {
  const ready = useStarterBootstrap();
  const { colors } = useTheme();
  if (!ready) return <SplashView />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
