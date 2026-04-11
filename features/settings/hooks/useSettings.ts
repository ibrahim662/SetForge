import { useCallback } from 'react';
import { useSettingsRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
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
  }, [repo]);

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
