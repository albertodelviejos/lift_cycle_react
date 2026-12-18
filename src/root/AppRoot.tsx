import { QueryClientProvider, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';

import { SessionProvider, useSession } from '@/features/account/SessionProvider';
import { ServicesProvider, type AppServices } from '@/lib/services';
import { useTheme } from '@/ui';
import { SnackbarProvider } from '@/ui/Snackbar';

/** Everything the routes need: services, query cache, session and snackbars. */
export function AppProviders({
  services,
  queryClient,
  children,
}: {
  services: AppServices;
  queryClient: QueryClient;
  children: React.ReactNode;
}) {
  return (
    <ServicesProvider value={services}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider client={services.supabase}>
          <SnackbarProvider>{children}</SnackbarProvider>
        </SessionProvider>
      </QueryClientProvider>
    </ServicesProvider>
  );
}

/** The session guard: the app when signed in, the auth screens otherwise. */
export function RootStack() {
  const { session, loading } = useSession();
  const { colors } = useTheme();
  useClearCacheOnUserChange(session?.user.id ?? null);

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

/**
 * Nothing cached for one account may be shown to the next one (Flutter clears every service on
 * sign-out). Only a signed-in user leaving clears the cache: the first session of an app run
 * arrives after the signed-in screens have started loading, and clearing then would cancel them.
 */
function useClearCacheOnUserChange(userId: string | null) {
  const queryClient = useQueryClient();
  const previous = useRef(userId);
  useEffect(() => {
    const left = previous.current;
    previous.current = userId;
    if (left !== null && left !== userId) queryClient.clear();
  }, [queryClient, userId]);
}
