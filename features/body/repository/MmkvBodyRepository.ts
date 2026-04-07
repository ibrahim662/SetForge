import { z } from 'zod';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import { BodyWeightEntrySchema } from '@/shared/types/schemas';
import type { BodyWeightEntry } from '@/shared/types';
import type { BodyRepository } from './BodyRepository';

export class MmkvBodyRepository implements BodyRepository {
  async getEntries(): Promise<BodyWeightEntry[]> {
    const raw = storage.getString(STORAGE_KEYS.BODY_WEIGHT);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return z.array(BodyWeightEntrySchema).parse(parsed) as BodyWeightEntry[];
    } catch {
      return [];
    }
  }

  async saveEntry(entry: BodyWeightEntry): Promise<void> {
    const entries = await this.getEntries();
    // Append-only: always add a new entry, never overwrite
    entries.unshift(entry);
    storage.set(STORAGE_KEYS.BODY_WEIGHT, JSON.stringify(entries));
  }

  async deleteEntry(id: string): Promise<void> {
    const entries = await this.getEntries();
    const filtered = entries.filter((e) => e.id !== id);
    storage.set(STORAGE_KEYS.BODY_WEIGHT, JSON.stringify(filtered));
  }

  async getLatestEntry(): Promise<BodyWeightEntry | null> {
    const entries = await this.getEntries();
    return entries[0] ?? null;
  }
}
