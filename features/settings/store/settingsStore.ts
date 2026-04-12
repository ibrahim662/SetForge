import { create } from 'zustand';
import type { AppSettings } from '@/shared/types';

interface SettingsStore extends AppSettings {
  isLoaded: boolean;
  setSettings: (settings: AppSettings) => void;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  weightUnit: 'kg',
  defaultRestSeconds: 60,
  theme: 'system',
  hapticEnabled: true,
  restTimerCountdownBuzz: true,
  claudeApiKey: '',
  language: 'en',
  notificationsPermission: 'undetermined' as const,
  hasSeenExerciseInfoHint: false,
  isLoaded: false,
  setSettings: (settings) => set({ ...settings, isLoaded: true }),
  updateSetting: (key, value) => set((state) => ({ ...state, [key]: value })),
}));
