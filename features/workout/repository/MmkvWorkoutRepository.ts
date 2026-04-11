import { z } from 'zod';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import {
  WorkoutSessionSchema,
  ActiveSessionStateSchema,
  PersonalRecordSchema,
} from '@/shared/types/schemas';
import type {
  WorkoutSession,
  ActiveSessionState,
  PersonalRecord,
} from '@/shared/types';
import type { WorkoutRepository } from './WorkoutRepository';

export class MmkvWorkoutRepository implements WorkoutRepository {
  async getSessions(): Promise<WorkoutSession[]> {
    const raw = storage.getString(STORAGE_KEYS.SESSIONS);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return z.array(WorkoutSessionSchema).parse(parsed) as WorkoutSession[];
    } catch (err) {
      if (__DEV__) {
        console.error('[SetForge] getSessions parse failed — returning empty array. Session data may be malformed.', err);
      }
      return [];
    }
  }

  async saveSession(session: WorkoutSession): Promise<void> {
    const sessions = await this.getSessions();
    const idx = sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      sessions[idx] = session;
    } else {
      sessions.unshift(session);
    }
    storage.set(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }

  async getSessionById(id: string): Promise<WorkoutSession | null> {
    const sessions = await this.getSessions();
    return sessions.find((s) => s.id === id) ?? null;
  }

  async deleteSession(id: string): Promise<void> {
    const sessions = await this.getSessions();
    const filtered = sessions.filter((s) => s.id !== id);
    storage.set(STORAGE_KEYS.SESSIONS, JSON.stringify(filtered));
  }

  async saveActiveSession(state: ActiveSessionState): Promise<void> {
    storage.set(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(state));
  }

  async getActiveSession(): Promise<ActiveSessionState | null> {
    const raw = storage.getString(STORAGE_KEYS.ACTIVE_SESSION);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return ActiveSessionStateSchema.parse(parsed) as ActiveSessionState;
    } catch {
      return null;
    }
  }

  async clearActiveSession(): Promise<void> {
    storage.delete(STORAGE_KEYS.ACTIVE_SESSION);
  }

  async getPersonalRecord(exerciseId: string): Promise<PersonalRecord | null> {
    const records = await this.getAllPersonalRecords();
    return records[exerciseId] ?? null;
  }

  async getAllPersonalRecords(): Promise<Record<string, PersonalRecord>> {
    const raw = storage.getString(STORAGE_KEYS.PERSONAL_RECORDS);
    if (!raw) return {};
    try {
      const parsed: unknown = JSON.parse(raw);
      const obj = z.record(z.string(), PersonalRecordSchema).parse(parsed);
      return obj as Record<string, PersonalRecord>;
    } catch {
      return {};
    }
  }

  async savePersonalRecord(record: PersonalRecord): Promise<void> {
    const records = await this.getAllPersonalRecords();
    records[record.exerciseId] = record;
    storage.set(STORAGE_KEYS.PERSONAL_RECORDS, JSON.stringify(records));
  }

  async getLastSessionForDay(
    routineId: string,
    dayId: string,
  ): Promise<WorkoutSession | null> {
    const sessions = await this.getSessions();
    return (
      sessions.find(
        (s) =>
          s.routineId === routineId &&
          s.dayId === dayId &&
          s.completedAt !== null,
      ) ?? null
    );
  }

  async getVolumeHistory(
    exerciseId: string,
    limit: number,
  ): Promise<Array<{ date: string; volumeKg: number }>> {
    const sessions = await this.getSessions();
    const results: Array<{ date: string; volumeKg: number }> = [];

    for (const session of sessions) {
      if (session.completedAt === null) continue;
      for (const ex of session.exercises) {
        if (ex.exerciseId === exerciseId) {
          const vol = ex.sets
            .filter((s) => !s.isWarmup)
            .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
          results.push({
            date: new Date(session.startedAt).toISOString().slice(0, 10),
            volumeKg: vol,
          });
        }
      }
      if (results.length >= limit) break;
    }

    return results;
  }

  async updateSessionNote(sessionId: string, note: string): Promise<void> {
    const sessions = await this.getSessions();
    const idx = sessions.findIndex((s) => s.id === sessionId);
    if (idx >= 0) {
      sessions[idx] = { ...sessions[idx], notes: note };
      storage.set(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    }
  }

  async getMaxWeightForExercise(exerciseId: string): Promise<number> {
    const sessions = await this.getSessions();
    let maxWeight = 0;
    for (const session of sessions) {
      if (session.completedAt === null) continue;
      for (const ex of session.exercises) {
        if (ex.exerciseId === exerciseId) {
          for (const set of ex.sets) {
            if (set.completedAt > 0 && set.weightKg > maxWeight) {
              maxWeight = set.weightKg;
            }
          }
        }
      }
    }
    return maxWeight;
  }

  async getPreviousBestSet(exerciseId: string, excludeSessionId: string): Promise<{ weightKg: number; reps: number; achievedAt: number } | null> {
    const sessions = await this.getSessions();
    let bestSet: { weightKg: number; reps: number; achievedAt: number } | null = null;
    
    for (const session of sessions) {
      if (session.id === excludeSessionId || session.completedAt === null) continue;
      for (const ex of session.exercises) {
        if (ex.exerciseId === exerciseId) {
          for (const set of ex.sets) {
            if (set.completedAt > 0) {
              if (!bestSet || set.weightKg > bestSet.weightKg || (set.weightKg === bestSet.weightKg && set.reps > bestSet.reps)) {
                bestSet = { weightKg: set.weightKg, reps: set.reps, achievedAt: session.completedAt };
              }
            }
          }
        }
      }
    }
    return bestSet;
  }

  async getLastLoggedSetsForExercise(exerciseId: string): Promise<{
    sets: Array<{ weightKg: number; reps: number; isWarmup: boolean; setType?: string }>;
    notes: string;
    notesPinned: boolean;
  } | null> {
    // Sessions are stored newest-first (saveSession uses unshift).
    // Return the completed sets + notes from the most recent session containing this exercise.
    const sessions = await this.getSessions();
    for (const session of sessions) {
      if (session.completedAt === null) continue;
      for (const ex of session.exercises) {
        if (ex.exerciseId === exerciseId) {
          const completed = ex.sets.filter((s) => s.completedAt > 0);
          if (completed.length > 0) {
            return {
              sets: completed.map((s) => ({
                weightKg: s.weightKg,
                reps: s.reps,
                isWarmup: s.isWarmup ?? false,
                setType: s.setType,
              })),
              notes: ex.notes ?? '',
              notesPinned: ex.notesPinned ?? false,
            };
          }
        }
      }
    }
    return null;
  }

  async getSessionsForExercise(
    exerciseId: string,
    limit = 20,
  ): Promise<Array<{
    sessionId: string;
    date: number;
    sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
    maxWeight: number;
    totalVolume: number;
  }>> {
    const sessions = await this.getSessions();
    const results: Array<{
      sessionId: string;
      date: number;
      sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
      maxWeight: number;
      totalVolume: number;
    }> = [];

    for (const session of sessions) {
      if (session.completedAt === null) continue;
      for (const ex of session.exercises) {
        if (ex.exerciseId !== exerciseId) continue;
        const completed = ex.sets.filter((s) => s.completedAt > 0);
        if (completed.length === 0) continue;
        const maxWeight = Math.max(...completed.map((s) => s.weightKg));
        const totalVolume = completed.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
        results.push({
          sessionId: session.id,
          date: session.completedAt,
          sets: completed.map((s) => ({
            weightKg: s.weightKg,
            reps: s.reps,
            isWarmup: s.isWarmup ?? false,
          })),
          maxWeight,
          totalVolume,
        });
        break; // one exercise block per session
      }
      if (results.length >= limit) break;
    }

    return results;
  }
}
