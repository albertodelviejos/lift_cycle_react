import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { radius, spacing, useTheme } from './theme';

/** Material's default snackbar duration. */
export const SNACKBAR_DURATION_MS = 4000;

interface SnackbarApi {
  show(message: string): void;
}

const SnackbarContext = createContext<SnackbarApi | null>(null);

/** Floating snackbars like the Flutter app's (inverse surface, radius 20), one at a time. */
export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  const counter = useRef(0);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const show = useCallback((text: string) => {
    counter.current += 1;
    setMessage({ text, id: counter.current });
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      setMessage((current) => (current?.id === message.id ? null : current));
    }, SNACKBAR_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [message]);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <SnackbarContext.Provider value={api}>
      {children}
      {message ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: spacing.md,
            right: spacing.md,
            bottom: insets.bottom + spacing.md,
          }}
        >
          <View
            accessibilityRole="alert"
            testID="snackbar"
            style={{
              backgroundColor: colors.inverseSurface,
              borderRadius: radius.card,
              paddingHorizontal: spacing.md,
              paddingVertical: 14,
            }}
          >
            <AppText variant="bodyMedium" style={{ color: colors.inverseOnSurface }}>
              {message.text}
            </AppText>
          </View>
        </View>
      ) : null}
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarApi {
  const api = useContext(SnackbarContext);
  if (!api) throw new Error('useSnackbar must be used inside SnackbarProvider');
  return api;
}
