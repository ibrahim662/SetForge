import { create } from 'zustand';
import type { RestTimerState } from '@/shared/types';

interface RestTimerStore extends RestTimerState {
  startTimer: (totalSeconds: number, exerciseName: string) => void;
  tick: () => void;
  adjustTime: (delta: number) => void;
  skipTimer: () => void;
  toggleExpanded: () => void;
  setExpanded: (expanded: boolean) => void;
  reset: () => void;
}

export const useRestTimerStore = create<RestTimerStore>((set) => ({
  totalSeconds: 0,
  elapsedSeconds: 0,
  isActive: false,
  isExpanded: false,
  triggerExerciseName: '',

  startTimer: (totalSeconds, exerciseName) =>
    set({
      totalSeconds,
      elapsedSeconds: 0,
      isActive: true,
      isExpanded: false,
      triggerExerciseName: exerciseName,
    }),

  tick: () =>
    set((state) => {
      if (!state.isActive) return state;
      const next = state.elapsedSeconds + 1;
      if (next >= state.totalSeconds) {
        return { ...state, elapsedSeconds: state.totalSeconds, isActive: false };
      }
      return { ...state, elapsedSeconds: next };
    }),

  adjustTime: (delta) =>
    set((state) => {
      const newTotal = Math.max(10, state.totalSeconds + delta);
      return { ...state, totalSeconds: newTotal };
    }),

  skipTimer: () =>
    set({
      isActive: false,
      elapsedSeconds: 0,
      totalSeconds: 0,
      isExpanded: false,
      triggerExerciseName: '',
    }),

  toggleExpanded: () =>
    set((state) => ({ isExpanded: !state.isExpanded })),

  setExpanded: (expanded) => set({ isExpanded: expanded }),

  reset: () =>
    set({
      totalSeconds: 0,
      elapsedSeconds: 0,
      isActive: false,
      isExpanded: false,
      triggerExerciseName: '',
    }),
}));
