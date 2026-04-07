import type { WorkoutSession } from '@/shared/types';

export interface ProgressRepository {
  getSessions(): Promise<WorkoutSession[]>;
  getSessionsByDateRange(
    startDate: number,
    endDate: number,
  ): Promise<WorkoutSession[]>;
  getExerciseMaxWeightHistory(
    exerciseId: string,
    limit: number,
  ): Promise<Array<{ date: string; maxWeightKg: number; reps: number }>>;
}
