import type { ConfigContext, ExpoConfig } from 'expo/config';

const BUNDLE_ID = 'com.flutterlab.liftcycle.rn';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Lift Cycle',
  slug: 'lift-cycle',
  version: '1.0.0',
  scheme: 'liftcycle',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  platforms: ['ios'],
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    config: { usesNonExemptEncryption: false },
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    'expo-secure-store',
    'expo-sqlite',
    // Flutter's Material Icons, cut down to the icons the app uses (scripts/icon-font).
    ['expo-font', { fonts: ['./assets/fonts/LiftCycleIcons.otf'] }],
    [
      'expo-splash-screen',
      {
        image: './assets/icon.png',
        imageWidth: 120,
        backgroundColor: '#F4F6EE',
        dark: { image: './assets/icon.png', backgroundColor: '#0D130F' },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
