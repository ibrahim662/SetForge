import { useState, useCallback, useMemo } from 'react';
import { useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useDebounce } from '@/shared/hooks/useDebounce';
import type { Exercise, MuscleGroup, AsyncState } from '@/shared/types';

export function useExercises() {
  const repo = useExerciseRepository();
  const cachedExercises = useExerciseCacheStore((s) => s.exercises);
  const setExercises = useExerciseCacheStore((s) => s.setExercises);
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | null>(null);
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

  // Debounce the query so FlashList only re-renders 300ms after the last keystroke.
  // This prevents OOM from mass-dequeuing items on every character.
  const debouncedQuery = useDebounce(searchQuery, 300);

  const filteredExercises = useMemo(() => {
    let result = cachedExercises;

    if (showCustomOnly) {
      result = result.filter((e) => e.isCustom);
    }

    if (muscleFilter) {
      result = result.filter((e) => {
        // Custom exercises with multi-muscle tags: check the whole customMuscles array.
        if (e.isCustom && e.customMuscles && e.customMuscles.length > 0) {
          return e.customMuscles.includes(muscleFilter);
        }
        return e.muscleGroup === muscleFilter;
      });
    }

    if (debouncedQuery.trim()) {
      // Word-based: every word in the query must appear somewhere in the name.
      // 'incline chest' matches 'Incline Dumbbell Chest Press' regardless of word order.
      const words = debouncedQuery.toLowerCase().split(/\s+/).filter(Boolean);
      result = result.filter((e) => {
        const name = e.name.toLowerCase();
        return words.every((w) => name.includes(w));
      });
    }

    return result;
  }, [cachedExercises, debouncedQuery, muscleFilter, showCustomOnly]);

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
    muscleFilter,
    setMuscleFilter,
    showCustomOnly,
    setShowCustomOnly,
    load,
    saveCustomExercise,
    deleteCustomExercise,
  };
}
