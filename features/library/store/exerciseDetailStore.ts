import { create } from 'zustand';

interface ExerciseDetailState {
  exerciseId: string | null;
  open: (id: string) => void;
  close: () => void;
}

export const useExerciseDetailStore = create<ExerciseDetailState>((set) => ({
  exerciseId: null,
  open: (id) => set({ exerciseId: id }),
  close: () => set({ exerciseId: null }),
}));
