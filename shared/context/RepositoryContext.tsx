import React, { createContext, useContext } from 'react';
import type { WorkoutRepository } from '@/features/workout/repository/WorkoutRepository';
import type { RoutineRepository } from '@/features/routine/repository/RoutineRepository';
import type { ExerciseRepository } from '@/features/library/repository/ExerciseRepository';
import type { BodyRepository } from '@/features/body/repository/BodyRepository';
import type { SettingsRepository } from '@/features/settings/repository/SettingsRepository';
import type { ProgressRepository } from '@/features/progress/repository/ProgressRepository';

export interface Repositories {
  workout: WorkoutRepository;
  routine: RoutineRepository;
  exercise: ExerciseRepository;
  body: BodyRepository;
  settings: SettingsRepository;
  progress: ProgressRepository;
}

const RepositoryContext = createContext<Repositories | null>(null);

export function RepositoryProvider({
  repos,
  children,
}: {
  repos: Repositories;
  children: React.ReactNode;
}) {
  return (
    <RepositoryContext.Provider value={repos}>
      {children}
    </RepositoryContext.Provider>
  );
}

function useRepositories(): Repositories {
  const ctx = useContext(RepositoryContext);
  if (!ctx) throw new Error('useRepositories must be used within RepositoryProvider');
  return ctx;
}

export function useWorkoutRepository(): WorkoutRepository {
  return useRepositories().workout;
}

export function useRoutineRepository(): RoutineRepository {
  return useRepositories().routine;
}

export function useExerciseRepository(): ExerciseRepository {
  return useRepositories().exercise;
}

export function useBodyRepository(): BodyRepository {
  return useRepositories().body;
}

export function useSettingsRepository(): SettingsRepository {
  return useRepositories().settings;
}

export function useProgressRepository(): ProgressRepository {
  return useRepositories().progress;
}
