import { create } from 'zustand';
import type { RoutineTemplate } from '@/shared/types';

interface RoutineStore {
  routines: RoutineTemplate[];
  setRoutines: (routines: RoutineTemplate[]) => void;
  addRoutine: (routine: RoutineTemplate) => void;
  updateRoutine: (routine: RoutineTemplate) => void;
  removeRoutine: (id: string) => void;
}

export const useRoutineStore = create<RoutineStore>((set) => ({
  routines: [],

  setRoutines: (routines) => set({ routines }),

  addRoutine: (routine) =>
    set((state) => ({ routines: [...state.routines, routine] })),

  updateRoutine: (routine) =>
    set((state) => ({
      routines: state.routines.map((r) =>
        r.id === routine.id ? routine : r,
      ),
    })),

  removeRoutine: (id) =>
    set((state) => ({
      routines: state.routines.filter((r) => r.id !== id),
    })),
}));
