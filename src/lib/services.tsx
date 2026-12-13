import { createContext, useContext } from 'react';

import type { KeyValueStore } from './storage/kv';
import type { AppSupabaseClient } from './supabase/client';

/** The app's long-lived dependencies. Screens read them from here, so tests can pass fakes. */
export interface AppServices {
  supabase: AppSupabaseClient;
  store: KeyValueStore;
}

const ServicesContext = createContext<AppServices | null>(null);

export function ServicesProvider({
  value,
  children,
}: {
  value: AppServices;
  children: React.ReactNode;
}) {
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside ServicesProvider');
  return services;
}
