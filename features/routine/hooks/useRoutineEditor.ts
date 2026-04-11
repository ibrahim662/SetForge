import { useState, useCallback, useRef, useEffect } from 'react';
import { generateId } from '@/shared/utils/generateId';
import { useRoutineRepository } from '@/shared/context/RepositoryContext';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import type {
  RoutineTemplate,
  WorkoutDay,
  ExerciseTemplate,
} from '@/shared/types';

function saveDraft(routine: RoutineTemplate): void {
  try {
    storage.set(STORAGE_KEYS.ROUTINE_DRAFT, JSON.stringify(routine));
  } catch {
    // silently fail
  }
}

function loadDraft(): RoutineTemplate | null {
  try {
    const json = storage.getString(STORAGE_KEYS.ROUTINE_DRAFT);
    if (!json) return null;
    return JSON.parse(json) as RoutineTemplate;
  } catch {
    return null;
  }
}

function clearDraft(): void {
  try {
    storage.delete(STORAGE_KEYS.ROUTINE_DRAFT);
  } catch {
    // silently fail
  }
}

export function useRoutineEditor(existingRoutine?: RoutineTemplate) {
  const repo = useRoutineRepository();

  // For new routines, check if there's a saved draft
  const initialRoutine = (): RoutineTemplate => {
    if (existingRoutine) return existingRoutine;
    const draft = loadDraft();
    if (draft) return draft;
    return {
      id: generateId(),
      name: '',
      description: '',
      days: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isArchived: false,
    };
  };

  const [routine, setRoutine] = useState<RoutineTemplate>(initialRoutine);
  const [isDirty, setIsDirty] = useState(false);
  const [hasDraft, setHasDraft] = useState(!existingRoutine && loadDraft() !== null);
  const commitRef = useRef<RoutineTemplate | null>(existingRoutine ?? null);

  const updateName = useCallback((name: string) => {
    setRoutine((prev) => ({ ...prev, name, updatedAt: Date.now() }));
    setIsDirty(true);
  }, []);

  const addDay = useCallback(() => {
    setRoutine((prev) => {
      const newDay: WorkoutDay = {
        id: generateId(),
        routineId: prev.id,
        name: `Day ${prev.days.length + 1}`,
        exercises: [],
        dayIndex: prev.days.length,
      };
      return { ...prev, days: [...prev.days, newDay], updatedAt: Date.now() };
    });
    setIsDirty(true);
  }, []);

  const updateDayName = useCallback((dayId: string, name: string) => {
    setRoutine((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === dayId ? { ...d, name } : d)),
      updatedAt: Date.now(),
    }));
    setIsDirty(true);
  }, []);

  const toggleRestDay = useCallback((dayId: string) => {
    setRoutine((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId ? { ...d, isRestDay: !d.isRestDay } : d,
      ),
      updatedAt: Date.now(),
    }));
    setIsDirty(true);
  }, []);

  const removeDay = useCallback((dayId: string) => {
    setRoutine((prev) => ({
      ...prev,
      days: prev.days
        .filter((d) => d.id !== dayId)
        .map((d, i) => ({ ...d, dayIndex: i })),
      updatedAt: Date.now(),
    }));
    setIsDirty(true);
  }, []);

  const addExercise = useCallback(
    (dayId: string, template: ExerciseTemplate) => {
      setRoutine((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId
            ? { ...d, exercises: [...d.exercises, template] }
            : d,
        ),
        updatedAt: Date.now(),
      }));
      setIsDirty(true);
    },
    [],
  );

  const removeExercise = useCallback(
    (dayId: string, exerciseTemplateId: string) => {
      setRoutine((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                exercises: d.exercises
                  .filter((e) => e.id !== exerciseTemplateId)
                  .map((e, i) => ({ ...e, order: i })),
              }
            : d,
        ),
        updatedAt: Date.now(),
      }));
      setIsDirty(true);
    },
    [],
  );

  const updateExercise = useCallback(
    (dayId: string, exerciseTemplateId: string, updates: Partial<ExerciseTemplate>) => {
      setRoutine((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                exercises: d.exercises.map((e) =>
                  e.id === exerciseTemplateId ? { ...e, ...updates } : e,
                ),
              }
            : d,
        ),
        updatedAt: Date.now(),
      }));
      setIsDirty(true);
    },
    [],
  );

  const reorderExercises = useCallback(
    (dayId: string, exercises: ExerciseTemplate[]) => {
      setRoutine((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId
            ? { ...d, exercises: exercises.map((e, i) => ({ ...e, order: i })) }
            : d,
        ),
        updatedAt: Date.now(),
      }));
      setIsDirty(true);
    },
    [],
  );

  const save = useCallback(async () => {
    const updated = { ...routine, updatedAt: Date.now() };
    await repo.saveRoutine(updated);
    commitRef.current = updated;
    setIsDirty(false);
    clearDraft();
    return updated;
  }, [routine, repo]);

  const discardDraft = useCallback(() => {
    clearDraft();
    setHasDraft(false);
    setRoutine({
      id: generateId(),
      name: '',
      description: '',
      days: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isArchived: false,
    });
    setIsDirty(false);
  }, []);

  // Auto-save draft when dirty (for new routines only)
  useEffect(() => {
    if (isDirty && !existingRoutine) {
      saveDraft(routine);
    }
  }, [isDirty, routine, existingRoutine]);

  return {
    routine,
    setRoutine,
    isDirty,
    hasDraft,
    discardDraft,
    updateName,
    addDay,
    updateDayName,
    toggleRestDay,
    removeDay,
    addExercise,
    removeExercise,
    updateExercise,
    reorderExercises,
    save,
  };
}
