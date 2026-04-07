import type { RoutineTemplate } from '@/shared/types';

export interface RoutineRepository {
  getRoutines(): Promise<RoutineTemplate[]>;
  getRoutineById(id: string): Promise<RoutineTemplate | null>;
  saveRoutine(routine: RoutineTemplate): Promise<void>;
  deleteRoutine(id: string): Promise<void>;
  duplicateRoutine(id: string): Promise<RoutineTemplate | null>;
}
