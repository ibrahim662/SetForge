import { useState, useCallback, useMemo } from 'react';
import { useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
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

  const filteredExercises = useMemo(() => {
    let result = cachedExercises;

    if (showCustomOnly) {
      result = result.filter((e) => e.isCustom);
    }

    if (muscleFilter) {
      result = result.filter((e) => e.muscleGroup === muscleFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.muscleGroup.toLowerCase().includes(q) ||
          e.equipment.toLowerCase().includes(q),
      );
    }

    return result;
  }, [cachedExercises, searchQuery, muscleFilter, showCustomOnly]);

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
