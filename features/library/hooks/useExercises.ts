import { useState, useCallback, useMemo, useEffect } from 'react';
import { useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useAppDataEventsStore } from '@/shared/hooks/useAppDataEvents';
import type { Exercise, MuscleGroup, AsyncState } from '@/shared/types';

export function useExercises() {
  const repo = useExerciseRepository();
  const clearTick = useAppDataEventsStore((s) => s.clearTick);
  const cachedExercises = useExerciseCacheStore((s) => s.exercises);
  const setExercises = useExerciseCacheStore((s) => s.setExercises);
  const [searchQuery, setSearchQuery] = useState('');
  // Multi-select: empty array means "All" (no filter active).
  const [muscleFilters, setMuscleFilters] = useState<MuscleGroup[]>([]);
  const [showCustomOnly, setShowCustomOnly] = useState(false);
  const [state, setState] = useState<AsyncState<Exercise[]>>({
    status: 'success',
    data: cachedExercises,
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const exercises = await repo.getExercises();
      setExercises(exercises);
      setState({ status: 'success', data: exercises });
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }, [repo, setExercises]);

  useEffect(() => {
    if (clearTick === 0) return;
    void load();
  }, [clearTick, load]);

  /** Toggle a single tag — deselects if already active, selects otherwise. */
  const toggleMuscleFilter = useCallback((mg: MuscleGroup) => {
    setMuscleFilters((prev) =>
      prev.includes(mg) ? prev.filter((m) => m !== mg) : [...prev, mg],
    );
  }, []);

  /** Clear all active muscle filters (back to "All"). */
  const clearMuscleFilters = useCallback(() => setMuscleFilters([]), []);

  // Debounce the query so FlashList only re-renders 300ms after the last keystroke.
  const debouncedQuery = useDebounce(searchQuery, 300);

  const filteredExercises = useMemo(() => {
    let result = cachedExercises;

    if (showCustomOnly) {
      result = result.filter((e) => e.isCustom);
    }

    if (muscleFilters.length > 0) {
      result = result.filter((e) => {
        // Custom exercises with multi-muscle tags: match any selected tag.
        if (e.isCustom && e.customMuscles && e.customMuscles.length > 0) {
          return e.customMuscles.some((m) => muscleFilters.includes(m));
        }
        return muscleFilters.includes(e.muscleGroup);
      });
    }

    if (debouncedQuery.trim()) {
      const words = debouncedQuery.toLowerCase().split(/\s+/).filter(Boolean);
      result = result.filter((e) => {
        const name = e.name.toLowerCase();
        return words.every((w) => name.includes(w));
      });
    }

    return result;
  }, [cachedExercises, debouncedQuery, muscleFilters, showCustomOnly]);

  const saveCustomExercise = useCallback(
    async (exercise: Exercise) => {
      await repo.saveCustomExercise(exercise);
      await load();
    },
    [repo, load],
  );

  const deleteCustomExercise = useCallback(
    async (id: string) => {
      await repo.deleteCustomExercise(id);
      await load();
    },
    [repo, load],
  );

  return {
    state,
    exercises: filteredExercises,
    allExercises: cachedExercises,
    searchQuery,
    setSearchQuery,
    muscleFilter: muscleFilters[0] ?? null,       // compat alias (single-value consumers)
    muscleFilters,
    setMuscleFilter: (mg: MuscleGroup | null) => { // compat alias
      setMuscleFilters(mg ? [mg] : []);
    },
    toggleMuscleFilter,
    clearMuscleFilters,
    showCustomOnly,
    setShowCustomOnly,
    load,
    saveCustomExercise,
    deleteCustomExercise,
  };
}
