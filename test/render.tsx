import { render, type RenderOptions } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function Providers({ children }: { children: React.ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

/** Renders inside the providers every screen expects (safe area with iPhone metrics). */
export function renderWithProviders(element: React.ReactElement, options: RenderOptions = {}) {
  return render(element, { wrapper: Providers, ...options });
}
