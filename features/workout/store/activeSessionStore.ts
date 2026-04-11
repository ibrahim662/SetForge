import { create } from 'zustand';
import { generateId } from '@/shared/utils/generateId';
import type { ActiveSessionState, ActiveExercise, LoggedSet, SetType } from '@/shared/types';

interface ActiveSessionStore {
  session: ActiveSessionState | null;
  setSession: (session: ActiveSessionState | null) => void;
  updateElapsed: (seconds: number) => void;
  setCurrentExerciseIndex: (index: number) => void;
  addSet: (exerciseIndex: number) => void;
  insertSetAfter: (exerciseIndex: number, afterSetIndex: number) => void;
  removeSet: (exerciseIndex: number, setIndex: number) => void;
  completeSet: (
    exerciseIndex: number,
    setIndex: number,
    updates: Partial<LoggedSet>,
  ) => void;
  updateSetWeight: (exerciseIndex: number, setIndex: number, weightKg: number) => void;
  updateSetReps: (exerciseIndex: number, setIndex: number, reps: number) => void;
  updateSetType: (exerciseIndex: number, setIndex: number, setType: SetType) => void;
  skipExercise: (exerciseIndex: number) => void;
  unskipExercise: (exerciseIndex: number) => void;
  removeExercise: (exerciseIndex: number) => void;
  addExercise: (exercise: ActiveExercise) => void;
  reorderExercises: (exercises: ActiveExercise[]) => void;
  swapExercise: (exerciseIndex: number, newExercise: ActiveExercise) => void;
  updateNotes: (exerciseIndex: number, notes: string, notesPinned: boolean) => void;
  updateExerciseRest: (exerciseIndex: number, seconds: number) => void;
}

export const useActiveSessionStore = create<ActiveSessionStore>((set) => ({
  session: null,

  setSession: (session) => set({ session }),

  updateElapsed: (seconds) =>
    set((state) => {
      if (!state.session) return state;
      return { session: { ...state.session, elapsedSeconds: seconds } };
    }),

  setCurrentExerciseIndex: (index) =>
    set((state) => {
      if (!state.session) return state;
      return { session: { ...state.session, currentExerciseIndex: index } };
    }),

  addSet: (exerciseIndex) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      const lastSet =
        exercise.completedSets[exercise.completedSets.length - 1];
      const newSet: LoggedSet = {
        id: generateId(),
        weightKg: lastSet?.weightKg ?? exercise.prefillWeightKg ?? 0,
        reps: lastSet?.reps ?? exercise.prefillReps ?? 0,
        completedAt: 0,
        isPR: false,
        isWarmup: false,
      };

      exercises[exerciseIndex] = {
        ...exercise,
        completedSets: [...exercise.completedSets, newSet],
      };

      return { session: { ...state.session, exercises } };
    }),

  insertSetAfter: (exerciseIndex, afterSetIndex) =>
    set((state) => {
      console.log('[insertSetAfter] exerciseIndex=', exerciseIndex, 'afterSetIndex=', afterSetIndex);
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;
      const sourceSet = exercise.completedSets[afterSetIndex];
      if (!sourceSet) return state;

      const newSet: LoggedSet = {
        id: generateId(),
        weightKg: sourceSet.weightKg,
        reps: sourceSet.reps,
        completedAt: 0,
        isPR: false,
        isWarmup: false,
      };

      const sets = [...exercise.completedSets];
      sets.splice(afterSetIndex + 1, 0, newSet);
      exercises[exerciseIndex] = { ...exercise, completedSets: sets };
      return { session: { ...state.session, exercises } };
    }),

  removeSet: (exerciseIndex, setIndex) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;
      // Minimum 1 set per exercise
      if (exercise.completedSets.length <= 1) return state;

      exercises[exerciseIndex] = {
        ...exercise,
        completedSets: exercise.completedSets.filter(
          (_, i) => i !== setIndex,
        ),
      };

      return { session: { ...state.session, exercises } };
    }),

  completeSet: (exerciseIndex, setIndex, updates) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      const sets = [...exercise.completedSets];
      if (!sets[setIndex]) return state;
      sets[setIndex] = { ...sets[setIndex], ...updates };

      exercises[exerciseIndex] = { ...exercise, completedSets: sets };
      return { session: { ...state.session, exercises } };
    }),

  updateSetWeight: (exerciseIndex, setIndex, weightKg) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      const sets = [...exercise.completedSets];
      if (!sets[setIndex]) return state;
      // Auto-uncheck: editing weight after completion unchecks the set
      sets[setIndex] = {
        ...sets[setIndex],
        weightKg,
        completedAt: 0,
        isPR: false,
      };

      exercises[exerciseIndex] = { ...exercise, completedSets: sets };
      return { session: { ...state.session, exercises } };
    }),

  updateSetReps: (exerciseIndex, setIndex, reps) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      const sets = [...exercise.completedSets];
      if (!sets[setIndex]) return state;
      // Auto-uncheck: editing reps after completion unchecks the set
      sets[setIndex] = {
        ...sets[setIndex],
        reps,
        completedAt: 0,
        isPR: false,
      };

      exercises[exerciseIndex] = { ...exercise, completedSets: sets };
      return { session: { ...state.session, exercises } };
    }),

  updateSetType: (exerciseIndex, setIndex, setType) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;
      const sets = [...exercise.completedSets];
      if (!sets[setIndex]) return state;
      sets[setIndex] = { ...sets[setIndex], setType };
      exercises[exerciseIndex] = { ...exercise, completedSets: sets };
      return { session: { ...state.session, exercises } };
    }),

  skipExercise: (exerciseIndex) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      exercises[exerciseIndex] = { ...exercise, skipped: true };
      return { session: { ...state.session, exercises } };
    }),

  unskipExercise: (exerciseIndex) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;

      exercises[exerciseIndex] = { ...exercise, skipped: false };
      return { session: { ...state.session, exercises } };
    }),

  reorderExercises: (exercises) =>
    set((state) => {
      if (!state.session) return state;
      return { session: { ...state.session, exercises } };
    }),

  removeExercise: (exerciseIndex) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = state.session.exercises.filter((_, i) => i !== exerciseIndex);
      return { session: { ...state.session, exercises } };
    }),

  addExercise: (exercise) =>
    set((state) => {
      if (!state.session) return state;
      return { session: { ...state.session, exercises: [...state.session.exercises, exercise] } };
    }),

  swapExercise: (exerciseIndex, newExercise) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      exercises[exerciseIndex] = newExercise;
      return { session: { ...state.session, exercises } };
    }),

  updateNotes: (exerciseIndex, notes, notesPinned) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;
      exercises[exerciseIndex] = { ...exercise, notes, notesPinned };
      return { session: { ...state.session, exercises } };
    }),

  updateExerciseRest: (exerciseIndex, seconds) =>
    set((state) => {
      if (!state.session) return state;
      const exercises = [...state.session.exercises];
      const exercise = exercises[exerciseIndex];
      if (!exercise) return state;
      exercises[exerciseIndex] = { ...exercise, restSeconds: seconds };
      return { session: { ...state.session, exercises } };
    }),
}));
