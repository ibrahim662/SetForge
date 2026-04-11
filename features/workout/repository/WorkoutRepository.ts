import type {
  WorkoutSession,
  ActiveSessionState,
  PersonalRecord,
} from '@/shared/types';

export interface WorkoutRepository {
  saveSession(session: WorkoutSession): Promise<void>;
  getSessions(): Promise<WorkoutSession[]>;
  getSessionById(id: string): Promise<WorkoutSession | null>;
  deleteSession(id: string): Promise<void>;
  saveActiveSession(state: ActiveSessionState): Promise<void>;
  getActiveSession(): Promise<ActiveSessionState | null>;
  clearActiveSession(): Promise<void>;
  getPersonalRecord(exerciseId: string): Promise<PersonalRecord | null>;
  getAllPersonalRecords(): Promise<Record<string, PersonalRecord>>;
  savePersonalRecord(record: PersonalRecord): Promise<void>;
  getLastSessionForDay(
    routineId: string,
    dayId: string,
  ): Promise<WorkoutSession | null>;
  getVolumeHistory(
    exerciseId: string,
    limit: number,
  ): Promise<Array<{ date: string; volumeKg: number }>>;
  updateSessionNote(sessionId: string, note: string): Promise<void>;
  getMaxWeightForExercise(exerciseId: string): Promise<number>;
  getPreviousBestSet(exerciseId: string, excludeSessionId: string): Promise<{ weightKg: number; reps: number; achievedAt: number } | null>;
  getLastLoggedSetsForExercise(exerciseId: string): Promise<{
    sets: Array<{ weightKg: number; reps: number; isWarmup: boolean; setType?: string }>;
    notes: string;
    notesPinned: boolean;
  } | null>;
  getSessionsForExercise(exerciseId: string, limit?: number): Promise<Array<{
    sessionId: string;
    date: number;
    sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
    maxWeight: number;
    totalVolume: number;
  }>>;
}
