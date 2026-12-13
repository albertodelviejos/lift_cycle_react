import { QueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProviders, RootStack } from '@/root/AppRoot';
import type { AppServices } from '@/lib/services';
import { getDeviceStore } from '@/lib/storage/deviceStore';
import { getSupabase } from '@/lib/supabase/client';
import { AppText, Screen, useTheme } from '@/ui';
import { navigationTheme } from '@/ui/navigationTheme';

void SplashScreen.preventAutoHideAsync();

function createServicesOrError(): { services: AppServices } | { error: string } {
  try {
    return { services: { supabase: getSupabase(), store: getDeviceStore() } };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

export default function RootLayout() {
  const theme = useTheme();
  const [queryClient] = useState(() => new QueryClient());
  const [setup] = useState(createServicesOrError);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme(theme)}>
          <StatusBar style={theme.dark ? 'light' : 'dark'} />
          {'error' in setup ? (
            <ConfigurationError message={setup.error} />
          ) : (
            <AppProviders services={setup.services} queryClient={queryClient}>
              <RootStack />
            </AppProviders>
          )}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ConfigurationError({ message }: { message: string }) {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <Screen title="Configuration error">
      <AppText variant="bodyLarge">{message}</AppText>
    </Screen>
  );
}
