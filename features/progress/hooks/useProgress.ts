import { useState, useCallback } from 'react';
import { useProgressRepository } from '@/shared/context/RepositoryContext';
import type { WorkoutSession, PersonalRecord, AsyncState } from '@/shared/types';

export function useProgress() {
  const progressRepo = useProgressRepository();
  const [sessions, setSessions] = useState<AsyncState<WorkoutSession[]>>({
    status: 'idle',
  });
  const [prs, setPrs] = useState<Record<string, PersonalRecord>>({});

  const loadAll = useCallback(async () => {
    setSessions({ status: 'loading' });
    try {
      const data = await progressRepo.getSessions();
      setSessions({ status: 'success', data });

      // Compute PRs by scanning all sessions (Epley formula for e1RM)
      const records: Record<string, PersonalRecord> = {};
      for (const session of data) {
        for (const ex of session.exercises) {
          if (ex.skipped) continue;
          for (const set of ex.sets) {
            if (set.completedAt === 0) continue;
            const e1rm = set.weightKg * (1 + set.reps / 30);
            const existing = records[ex.exerciseId];
            if (!existing || e1rm > existing.e1rm) {
              records[ex.exerciseId] = {
                exerciseId: ex.exerciseId,
                exerciseName: ex.exerciseName,
                weightKg: set.weightKg,
                reps: set.reps,
                e1rm,
                achievedAt: set.completedAt,
                sessionId: session.id,
              };
            }
          }
        }
      }
      setPrs(records);
    } catch (error) {
      setSessions({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }, [progressRepo]);

  return { sessions, prs, loadAll };
}
