import { create } from 'zustand';
import type { Exercise } from '@/shared/types';

interface ExerciseCacheStore {
  exercises: Exercise[];
  isLoaded: boolean;
  setExercises: (exercises: Exercise[]) => void;
}

export const useExerciseCacheStore = create<ExerciseCacheStore>((set) => ({
  exercises: [],
  isLoaded: false,
  setExercises: (exercises) => set({ exercises, isLoaded: true }),
}));
