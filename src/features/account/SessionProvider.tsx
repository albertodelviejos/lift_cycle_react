import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';

import { bindAuthRefreshToAppState, type AppSupabaseClient } from '@/lib/supabase/client';

interface SessionState {
  session: Session | null;
  /** True until the stored session has been read. */
  loading: boolean;
}

const SessionContext = createContext<SessionState | null>(null);

/** Reads the stored session once, then follows supabase-js auth events. */
export function SessionProvider({
  client,
  children,
}: {
  client: AppSupabaseClient;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<SessionState>({ session: null, loading: true });

  useEffect(() => {
    let active = true;
    client.auth.getSession().then(
      ({ data }) => {
        if (active) setState({ session: data.session, loading: false });
      },
      () => {
        if (active) setState({ session: null, loading: false });
      },
    );
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setState({ session, loading: false });
    });
    const unbind = bindAuthRefreshToAppState(client);
    return () => {
      active = false;
      data.subscription.unsubscribe();
      unbind();
    };
  }, [client]);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
