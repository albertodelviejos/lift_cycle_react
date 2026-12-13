import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from '@/features/account/SessionProvider';
import { getSupabase, type AppSupabaseClient } from '@/lib/supabase/client';
import { AppText, Screen, useTheme } from '@/ui';
import { navigationTheme } from '@/ui/navigationTheme';

void SplashScreen.preventAutoHideAsync();

function createClientOrError(): { client: AppSupabaseClient } | { error: string } {
  try {
    return { client: getSupabase() };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

export default function RootLayout() {
  const theme = useTheme();
  const [queryClient] = useState(() => new QueryClient());
  const [setup] = useState(createClientOrError);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme(theme)}>
          <StatusBar style={theme.dark ? 'light' : 'dark'} />
          {'error' in setup ? (
            <ConfigurationError message={setup.error} />
          ) : (
            <QueryClientProvider client={queryClient}>
              <SessionProvider client={setup.client}>
                <RootStack />
              </SessionProvider>
            </QueryClientProvider>
          )}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const { session, loading } = useSession();
  const { colors } = useTheme();

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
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
