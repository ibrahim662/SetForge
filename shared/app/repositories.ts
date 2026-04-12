import {
  MmkvExerciseRepository,
  setBundledExercises,
} from '@/features/library/repository/MmkvExerciseRepository';
import { MmkvWorkoutRepository } from '@/features/workout/repository/MmkvWorkoutRepository';
import { MmkvRoutineRepository } from '@/features/routine/repository/MmkvRoutineRepository';
import { MmkvBodyRepository } from '@/features/body/repository/MmkvBodyRepository';
import { MmkvSettingsRepository } from '@/features/settings/repository/MmkvSettingsRepository';
import { MmkvProgressRepository } from '@/features/progress/repository/MmkvProgressRepository';
import type { Repositories } from '@/shared/context/RepositoryContext';

export { setBundledExercises };

export const workoutRepo = new MmkvWorkoutRepository();
export const routineRepo = new MmkvRoutineRepository();
export const exerciseRepo = new MmkvExerciseRepository();
export const bodyRepo = new MmkvBodyRepository();
export const settingsRepo = new MmkvSettingsRepository();
export const progressRepo = new MmkvProgressRepository();

export const repos: Repositories = {
  workout: workoutRepo,
  routine: routineRepo,
  exercise: exerciseRepo,
  body: bodyRepo,
  settings: settingsRepo,
  progress: progressRepo,
};
