import { z } from 'zod';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import { WorkoutSessionSchema } from '@/shared/types/schemas';
import type { WorkoutSession } from '@/shared/types';
import type { ProgressRepository } from './ProgressRepository';

export class MmkvProgressRepository implements ProgressRepository {
  private async getAllSessions(): Promise<WorkoutSession[]> {
    const raw = storage.getString(STORAGE_KEYS.SESSIONS);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return z.array(WorkoutSessionSchema).parse(parsed) as WorkoutSession[];
    } catch {
      return [];
    }
  }

  async getSessions(): Promise<WorkoutSession[]> {
    const sessions = await this.getAllSessions();
    return sessions.filter((s) => s.completedAt !== null);
  }

  async getSessionsByDateRange(
    startDate: number,
    endDate: number,
  ): Promise<WorkoutSession[]> {
    const sessions = await this.getSessions();
    return sessions.filter(
      (s) => s.startedAt >= startDate && s.startedAt <= endDate,
    );
  }

  async getExerciseMaxWeightHistory(
    exerciseId: string,
    limit: number,
  ): Promise<Array<{ date: string; maxWeightKg: number; reps: number }>> {
    const sessions = await this.getSessions();
    const results: Array<{ date: string; maxWeightKg: number; reps: number }> =
      [];

    for (const session of sessions) {
      for (const ex of session.exercises) {
        if (ex.exerciseId === exerciseId && ex.sets.length > 0) {
          const best = ex.sets
            .filter((s) => !s.isWarmup)
            .reduce((max, s) => (s.weightKg > max.weightKg ? s : max), ex.sets[0]);
          if (best) {
            results.push({
              date: new Date(session.startedAt).toISOString().slice(0, 10),
              maxWeightKg: best.weightKg,
              reps: best.reps,
            });
          }
        }
      }
      if (results.length >= limit) break;
    }

    return results;
  }
}
