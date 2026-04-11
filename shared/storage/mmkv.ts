import { MMKV } from 'react-native-mmkv';

// Minimal KV interface — the only surface our repositories use.
// This lets us swap in a memory fallback when the native module is absent (e.g. Expo Go).
export interface KVStorage {
  getString(key: string): string | undefined;
  set(key: string, value: string | boolean | number): void;
  delete(key: string): void;
  contains(key: string): boolean;
  getAllKeys(): string[];
}

// In-memory fallback: data lives only for the process lifetime (no persistence).
// Used automatically in Expo Go where the native MMKV TurboModule is unavailable.
class MemoryStorage implements KVStorage {
  private store = new Map<string, string>();

  getString(key: string): string | undefined {
    return this.store.get(key);
  }

  set(key: string, value: string | boolean | number): void {
    this.store.set(key, String(value));
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  contains(key: string): boolean {
    return this.store.has(key);
  }

  getAllKeys(): string[] {
    return Array.from(this.store.keys());
  }
}

function createStorage(): KVStorage {
  try {
    return new MMKV({ id: 'setforge' });
  } catch {
    if (__DEV__) {
      console.warn(
        '[SetForge] MMKV native module unavailable — using in-memory fallback.\n' +
        'Data will not persist. Run a development build for full functionality.',
      );
    }
    return new MemoryStorage();
  }
}

export const storage: KVStorage = createStorage();

export const STORAGE_KEYS = {
  ROUTINES: 'sf_routines',
  SESSIONS: 'sf_sessions',
  ACTIVE_SESSION: 'sf_active_session',
  SETTINGS: 'sf_settings',
  BODY_WEIGHT: 'sf_body_weight',
  CUSTOM_EXERCISES: 'sf_custom_exercises',
  EXERCISES_CACHE: 'sf_exercises_cache',
  PERSONAL_RECORDS: 'sf_personal_records',
  ROUTINE_DRAFT: 'sf_routine_draft',
  ROUTINE_MIGRATION_V1: 'sf_routine_migration_v1',
} as const;
