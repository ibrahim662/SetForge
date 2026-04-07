import type { Exercise } from '@/shared/types';

export interface ExerciseRepository {
  getExercises(): Promise<Exercise[]>;
  getExerciseById(id: string): Promise<Exercise | null>;
  searchExercises(query: string): Promise<Exercise[]>;
  getCustomExercises(): Promise<Exercise[]>;
  saveCustomExercise(exercise: Exercise): Promise<void>;
  deleteCustomExercise(id: string): Promise<void>;
}
