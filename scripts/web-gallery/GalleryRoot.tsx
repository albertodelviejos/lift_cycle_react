// The root layout of the web gallery (scripts/web-gallery/render.sh copies it over app/_layout.tsx
// in its build copy): the real routes and providers on the test fakes, with the iPhone 17 Pro's
// safe area and Roboto standing in for San Francisco, as in the Flutter reference renders.
// ?user=alex signs in the user the Flutter renders show.
import { QueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'expo-router';
import { useEffect, useState } from 'react';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { createFakeBackend, createTestClient, fakeSession } from '@test/fakeSupabase';
import { USER_ID, profileRow } from '@test/fixtures';

import type { AppServices } from '@/lib/services';
import { createMemoryStore } from '@/lib/storage/kv';
import { AppProviders, RootStack } from '@/root/AppRoot';
import { useTheme } from '@/ui';
import { navigationTheme } from '@/ui/navigationTheme';

const ROBOTO: readonly (readonly [file: string, weight: number])[] = [
  ['Light', 300],
  ['Regular', 400],
  ['Medium', 500],
  ['Bold', 700],
  ['Black', 900],
];
const INSETS = { top: 62, left: 0, right: 0, bottom: 34 };

// React Native Web's system font stack starts with -apple-system, so Roboto takes its name.
const style = document.createElement('style');
style.textContent = [
  ...ROBOTO.map(
    ([file, weight]) =>
      `@font-face { font-family: '-apple-system'; src: url(/fonts/Roboto-${file}.ttf); font-weight: ${weight}; }`,
  ),
  `@font-face { font-family: 'LiftCycleIcons'; src: url(/fonts/LiftCycleIcons.otf); }`,
  'html, body { margin: 0; }',
  // iOS draws no focus ring around text fields.
  'input, textarea { outline: none !important; }',
].join('\n');
document.head.appendChild(style);

async function createServices(): Promise<AppServices> {
  const backend = createFakeBackend();
  const client = createTestClient(backend);
  if (new URLSearchParams(window.location.search).get('user') === 'alex') {
    backend.on('POST', '/auth/v1/token', { body: fakeSession(USER_ID, 'alex@example.test') });
    backend.on('GET', '/rest/v1/users', {
      body: profileRow({ name: 'Alex', email: 'alex@example.test' }),
    });
    for (const table of ['exercises', 'programs', 'session_types', 'body_metrics']) {
      backend.on('GET', `/rest/v1/${table}`, { body: [] });
    }
    backend.on('POST', '/rest/v1/rpc/seed_starter_training', { body: false });
    await client.auth.signInWithPassword({ email: 'alex@example.test', password: 'secret' });
  }
  return { supabase: client, store: createMemoryStore() };
}

export default function GalleryRoot() {
  const theme = useTheme();
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const [services, setServices] = useState<AppServices | null>(null);
  useEffect(() => {
    void createServices().then(setServices);
  }, []);
  if (!services) return null;
  const frame = { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
  return (
    <SafeAreaFrameContext.Provider value={frame}>
      <SafeAreaInsetsContext.Provider value={INSETS}>
        <ThemeProvider value={navigationTheme(theme)}>
          <AppProviders services={services} queryClient={queryClient}>
            <RootStack />
          </AppProviders>
        </ThemeProvider>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  );
}
