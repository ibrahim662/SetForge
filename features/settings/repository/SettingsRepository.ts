import type { AppSettings } from '@/shared/types';

export interface SettingsRepository {
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
  clearAllData(): Promise<void>;
  exportAllData(): Promise<string>;
  importAllData(json: string): Promise<void>;
}
