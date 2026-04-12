import { useState, useCallback, useEffect } from 'react';
import { useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { useAppDataEventsStore } from '@/shared/hooks/useAppDataEvents';
import type { WorkoutSession, AsyncState, ActiveSessionState } from '@/shared/types';

export function useWorkoutSessions() {
  const repo = useWorkoutRepository();
  const clearTick = useAppDataEventsStore((s) => s.clearTick);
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

  useEffect(() => {
    if (clearTick === 0) return;
    setState({ status: 'success', data: [] });
  }, [clearTick]);

  return { state, load };
}

export function useActiveSessionRestore() {
  const repo = useWorkoutRepository();
  const pendingSession = useActiveSessionStore((s) => s.session);

  const checkForActiveSession = useCallback(async () => {
    // Left for backwards compatibility if any component calls this,
    // though the store handles its own state. The actual initialization
    // happens when active session hooks check the repo.
    const session = await repo.getActiveSession();
    if (session) {
      useActiveSessionStore.getState().setSession(session);
    }
    return session;
  }, [repo]);

  const clearPending = useCallback(() => {
    useActiveSessionStore.getState().setSession(null);
  }, []);

  return { pendingSession, checkForActiveSession, clearPending };
}
