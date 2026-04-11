import { z } from 'zod';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import { AppSettingsSchema } from '@/shared/types/schemas';
import type { AppSettings } from '@/shared/types';
import type { SettingsRepository } from './SettingsRepository';

const DEFAULT_SETTINGS: AppSettings = {
  weightUnit: 'kg',
  defaultRestSeconds: 60,
  theme: 'system',
  hapticEnabled: true,
  restTimerCountdownBuzz: true,
  claudeApiKey: '',
  language: 'en',
  notificationsPermission: 'undetermined',
};

export class MmkvSettingsRepository implements SettingsRepository {
  async getSettings(): Promise<AppSettings> {
    const raw = storage.getString(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    try {
      const parsed: unknown = JSON.parse(raw);
      const validated = AppSettingsSchema.parse(parsed);
      return { ...DEFAULT_SETTINGS, ...validated };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    storage.set(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  async clearAllData(): Promise<void> {
    const keys = Object.values(STORAGE_KEYS);
    for (const key of keys) {
      storage.delete(key);
    }
  }

  async exportAllData(): Promise<string> {
    const data: Record<string, unknown> = {};
    const keys = Object.values(STORAGE_KEYS);
    for (const key of keys) {
      const raw = storage.getString(key);
      if (raw) {
        try {
          data[key] = JSON.parse(raw);
        } catch {
          data[key] = raw;
        }
      }
    }
    return JSON.stringify(data, null, 2);
  }

  async importAllData(json: string): Promise<void> {
    const data = JSON.parse(json) as Record<string, unknown>;
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        storage.set(key, value);
      } else {
        storage.set(key, JSON.stringify(value));
      }
    }
  }
}
