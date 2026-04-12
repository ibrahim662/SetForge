import { useCallback, useEffect } from 'react';
import { useRoutineRepository } from '@/shared/context/RepositoryContext';
import { useRoutineStore } from '@/features/routine/store/routineStore';
import { useAppDataEventsStore } from '@/shared/hooks/useAppDataEvents';

export function useRoutines() {
  const repo = useRoutineRepository();
  const clearTick = useAppDataEventsStore((s) => s.clearTick);
  const routines = useRoutineStore((s) => s.routines);
  const setRoutines = useRoutineStore((s) => s.setRoutines);
  const removeFromStore = useRoutineStore((s) => s.removeRoutine);
  const addToStore = useRoutineStore((s) => s.addRoutine);

  const load = useCallback(async () => {
    try {
      const all = await repo.getRoutines();
      setRoutines(all.filter((r) => !r.isArchived));
    } catch (error) {
      console.error('Failed to load routines:', error);
    }
  }, [repo, setRoutines]);

  const deleteRoutine = useCallback(
    async (id: string) => {
      await repo.deleteRoutine(id);
      removeFromStore(id);
    },
    [repo, removeFromStore],
  );

  const duplicateRoutine = useCallback(
    async (id: string) => {
      const dup = await repo.duplicateRoutine(id);
      if (dup) addToStore(dup);
    },
    [repo, addToStore],
  );

  useEffect(() => {
    if (clearTick === 0) return;
    setRoutines([]);
  }, [clearTick, setRoutines]);

  return { routines, load, deleteRoutine, duplicateRoutine };
}
