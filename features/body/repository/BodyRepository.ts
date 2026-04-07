import type { BodyWeightEntry } from '@/shared/types';

export interface BodyRepository {
  getEntries(): Promise<BodyWeightEntry[]>;
  saveEntry(entry: BodyWeightEntry): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  getLatestEntry(): Promise<BodyWeightEntry | null>;
}
