import { useCallback } from 'react';
import { useSettingsRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useRoutineStore } from '@/features/routine/store/routineStore';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { useRestTimerStore } from '@/features/workout/store/restTimerStore';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { notifyAllDataCleared } from '@/shared/hooks/useAppDataEvents';
import type { AppSettings } from '@/shared/types';

export function useSettings() {
  const repo = useSettingsRepository();
  const store = useSettingsStore();

  const load = useCallback(async () => {
    const settings = await repo.getSettings();
    store.setSettings(settings);
  }, [repo, store]);

  const update = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      store.updateSetting(key, value);
      const current: AppSettings = {
        weightUnit: store.weightUnit,
        defaultRestSeconds: store.defaultRestSeconds,
        theme: store.theme,
        hapticEnabled: store.hapticEnabled,
        restTimerCountdownBuzz: store.restTimerCountdownBuzz,
        claudeApiKey: store.claudeApiKey,
        language: store.language,
        [key]: value,
      };
      await repo.saveSettings(current);
    },
    [repo, store],
  );

  const clearAllData = useCallback(async () => {
    await repo.clearAllData();

    // Immediately reflect the wipe in all global stores.
    useRoutineStore.getState().setRoutines([]);
    useActiveSessionStore.getState().setSession(null);
    useRestTimerStore.getState().reset();
    useExerciseCacheStore.getState().setExercises([]);

    // Settings are recreated from repository defaults after wipe.
    await load();

    // Notify feature hooks with local async state to clear in real time.
    notifyAllDataCleared();
  }, [repo, load]);

  const exportData = useCallback(async () => {
    return repo.exportAllData();
  }, [repo]);

  const importData = useCallback(
    async (json: string) => {
      await repo.importAllData(json);
      await load();
    },
    [repo, load],
  );

  return {
    settings: store,
    load,
    update,
    clearAllData,
    exportData,
    importData,
  };
}
