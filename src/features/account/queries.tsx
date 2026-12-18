import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import {
  fetchBodyMetrics,
  upsertTodayMetric,
  type BodyMetric,
  type TodayMetricValues,
} from '@/features/body/metrics';
import { fetchExercises, fetchPrograms, fetchSessionTypes } from '@/features/training/api/catalog';
import { useServices } from '@/lib/services';
import type { AppSupabaseClient } from '@/lib/supabase/client';

import { needsStarterTraining, seedStarterTraining } from './bootstrap';
import {
  changeWeightUnits,
  fetchProfile,
  updateProfile,
  type Profile,
  type ProfileChanges,
} from './profile';
import { useSession } from './SessionProvider';

/** Every key starts with the user id; the whole cache is cleared when the user changes. */
export const queryKeys = {
  user: (userId: string) => ['user', userId] as const,
  profile: (userId: string) => ['user', userId, 'profile'] as const,
  bodyMetrics: (userId: string) => ['user', userId, 'bodyMetrics'] as const,
  exercises: (userId: string) => ['user', userId, 'exercises'] as const,
  programs: (userId: string) => ['user', userId, 'programs'] as const,
  sessionTypes: (userId: string) => ['user', userId, 'sessionTypes'] as const,
};

const UserIdContext = createContext<string | null>(null);

/**
 * Pins the signed-in user's id for the screens behind the session guard. While they animate out
 * after a sign-out they still render, with the id they were opened for.
 */
export function SignedInUserProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const [pinned, setPinned] = useState(session?.user.id ?? null);
  if (session && session.user.id !== pinned) setPinned(session.user.id);
  const userId = session?.user.id ?? pinned;
  if (userId === null) return null;
  return <UserIdContext.Provider value={userId}>{children}</UserIdContext.Provider>;
}

/** The signed-in user's id. Only for screens inside `SignedInUserProvider`. */
export function useUserId(): string {
  const userId = useContext(UserIdContext);
  if (userId === null) throw new Error('useUserId must be used inside SignedInUserProvider');
  return userId;
}

export function useProfile() {
  const { supabase } = useServices();
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(supabase, userId),
  });
}

export function useBodyMetrics() {
  const { supabase } = useServices();
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.bodyMetrics(userId),
    queryFn: () => fetchBodyMetrics(supabase, userId),
  });
}

export function useExercises() {
  const { supabase } = useServices();
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.exercises(userId),
    queryFn: () => fetchExercises(supabase, userId),
  });
}

export function usePrograms() {
  const { supabase } = useServices();
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.programs(userId),
    queryFn: () => fetchPrograms(supabase, userId),
  });
}

export function useSessionTypes() {
  const { supabase } = useServices();
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.sessionTypes(userId),
    queryFn: () => fetchSessionTypes(supabase, userId),
  });
}

export function useUpdateProfile() {
  const { supabase } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ profile, changes }: { profile: Profile; changes: ProfileChanges }) =>
      updateProfile(supabase, profile, changes),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile(profile.id), profile);
    },
  });
}

/** Changes units through the RPC, then reloads everything that holds weights. */
export function useChangeWeightUnits() {
  const { supabase } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (useKg: boolean) => changeWeightUnits(supabase, useKg),
    onSuccess: async (profile) => {
      queryClient.setQueryData(queryKeys.profile(profile.id), profile);
      await queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'user' &&
          query.queryKey[1] === profile.id &&
          query.queryKey[2] !== 'profile',
      });
    },
  });
}

export function useSaveTodayMetric() {
  const { supabase } = useServices();
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      metrics,
      values,
    }: {
      metrics: readonly BodyMetric[];
      values: TodayMetricValues;
    }) => upsertTodayMetric(supabase, userId, metrics, values),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.bodyMetrics(userId) }),
  });
}

/**
 * Loads the library and programs, and gives an empty account the starter program. Returns true
 * when it seeded. Load failures leave the account alone (the next launch tries again).
 */
export async function runStarterBootstrap(
  supabase: AppSupabaseClient,
  queryClient: QueryClient,
  userId: string,
): Promise<boolean> {
  const [exercises, programs] = await Promise.all([
    queryClient.query({
      queryKey: queryKeys.exercises(userId),
      queryFn: () => fetchExercises(supabase, userId),
    }),
    queryClient.query({
      queryKey: queryKeys.programs(userId),
      queryFn: () => fetchPrograms(supabase, userId),
    }),
  ]);
  if (!needsStarterTraining(exercises.length, programs.length)) return false;
  const seeded = await seedStarterTraining(supabase);
  if (seeded) {
    await Promise.all(
      [queryKeys.exercises, queryKeys.programs, queryKeys.sessionTypes].map((key) =>
        queryClient.invalidateQueries({ queryKey: key(userId) }),
      ),
    );
  }
  return seeded;
}

/**
 * Loads the profile and runs the starter bootstrap once per signed-in user and app run. Returns
 * false until both have finished or failed (failures never block the app, as in Flutter).
 */
export function useStarterBootstrap(): boolean {
  const { supabase } = useServices();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (started.current === userId) return;
    started.current = userId;
    const profile = queryClient.query({
      queryKey: queryKeys.profile(userId),
      queryFn: () => fetchProfile(supabase, userId),
    });
    void Promise.allSettled([profile, runStarterBootstrap(supabase, queryClient, userId)]).then(
      (results) => {
        for (const result of results) {
          if (result.status === 'rejected') console.warn('Bootstrap failed', result.reason);
        }
        setReadyFor(userId);
      },
    );
  }, [supabase, queryClient, userId]);
  return readyFor === userId;
}
