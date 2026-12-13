import { QueryClient } from '@tanstack/react-query';
import { renderRouter } from 'expo-router/testing-library';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppLayout from '../app/(app)/_layout';
import TabsLayout from '../app/(app)/(tabs)/_layout';
import FoodTab from '../app/(app)/(tabs)/food';
import HistoryTab from '../app/(app)/(tabs)/history';
import TodayTab from '../app/(app)/(tabs)/index';
import ProgramsTab from '../app/(app)/(tabs)/programs';
import ProgressTab from '../app/(app)/(tabs)/progress';
import SettingsRoute from '../app/(app)/settings';
import AuthLayout from '../app/(auth)/_layout';
import LoginRoute from '../app/(auth)/login';
import RegisterRoute from '../app/(auth)/register';

import { AppProviders, RootStack } from '@/root/AppRoot';
import type { AppServices } from '@/lib/services';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

/** The app's real routes and providers on top of fake services. */
export async function renderApp(
  services: AppServices,
  {
    initialUrl = '/',
    width = 390,
  }: {
    initialUrl?: string;
    width?: number;
  } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const frame = { ...metrics, frame: { ...metrics.frame, width } };
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <SafeAreaProvider initialMetrics={frame}>{children}</SafeAreaProvider>;
  }
  function Root() {
    return (
      <AppProviders services={services} queryClient={queryClient}>
        <RootStack />
      </AppProviders>
    );
  }
  const result = await renderRouter(
    {
      _layout: Root,
      '(auth)/_layout': AuthLayout,
      '(auth)/login': LoginRoute,
      '(auth)/register': RegisterRoute,
      '(app)/_layout': AppLayout,
      '(app)/settings': SettingsRoute,
      '(app)/(tabs)/_layout': TabsLayout,
      '(app)/(tabs)/index': TodayTab,
      '(app)/(tabs)/programs': ProgramsTab,
      '(app)/(tabs)/history': HistoryTab,
      '(app)/(tabs)/progress': ProgressTab,
      '(app)/(tabs)/food': FoodTab,
    },
    { initialUrl, wrapper: Wrapper },
  );
  return { ...result, queryClient };
}
