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
}
