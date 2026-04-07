import type { LoggedSet, LoggedExercise } from '../types';

export function calculateSetVolume(set: LoggedSet): number {
  if (set.isWarmup) return 0;
  return set.weightKg * set.reps;
}

export function calculateExerciseVolume(exercise: LoggedExercise): number {
  return exercise.sets
    .filter(s => !s.isWarmup)
    .reduce((total, set) => total + set.weightKg * set.reps, 0);
}

export function calculateTotalVolume(exercises: LoggedExercise[]): number {
  return exercises.reduce(
    (total, ex) => total + calculateExerciseVolume(ex),
    0,
  );
}
