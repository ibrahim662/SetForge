import { create } from 'zustand';

interface AppDataEventsState {
  clearTick: number;
  bumpClearTick: () => void;
}

export const useAppDataEventsStore = create<AppDataEventsState>((set) => ({
  clearTick: 0,
  bumpClearTick: () => set((state) => ({ clearTick: state.clearTick + 1 })),
}));

export function notifyAllDataCleared() {
  useAppDataEventsStore.getState().bumpClearTick();
}
