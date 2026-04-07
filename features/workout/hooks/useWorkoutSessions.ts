import { useState, useCallback } from 'react';
import { useWorkoutRepository } from '@/shared/context/RepositoryContext';
import type { WorkoutSession, AsyncState } from '@/shared/types';

export function useWorkoutSessions() {
  const repo = useWorkoutRepository();
  const [state, setState] = useState<AsyncState<WorkoutSession[]>>({
    status: 'idle',
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const sessions = await repo.getSessions();
      const completed = sessions.filter((s) => s.completedAt !== null);
      setState({ status: 'success', data: completed });
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }, [repo]);

  return { state, load };
}

export function useActiveSessionRestore() {
  const repo = useWorkoutRepository();
  const [pendingSession, setPendingSession] =
    useState<import('@/shared/types').ActiveSessionState | null>(null);

  const checkForActiveSession = useCallback(async () => {
    const session = await repo.getActiveSession();
    setPendingSession(session);
    return session;
  }, [repo]);

  const clearPending = useCallback(() => {
    setPendingSession(null);
  }, []);

  return { pendingSession, checkForActiveSession, clearPending };
}
