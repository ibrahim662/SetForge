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
    } catch {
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
}
