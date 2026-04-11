import { z } from 'zod';

export const LoggedSetSchema = z.object({
  id: z.string(),
  weightKg: z.number().nonnegative(),
  reps: z.number().int().nonnegative(),
  completedAt: z.number(),
  isPR: z.boolean().optional().default(false),
  isWarmup: z.boolean().optional().default(false),
  setType: z.enum(['working', 'warmup', 'dropset', 'failure']).optional(),
});

export const LoggedExerciseSchema = z.object({
  id: z.string(),
  exerciseId: z.string().optional().default(''),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  sets: z.array(LoggedSetSchema),
  order: z.number().int().nonnegative(),
  skipped: z.boolean(),
  notes: z.string().optional(),
  notesPinned: z.boolean().optional(),
});

export const WorkoutSessionSchema = z.object({
  id: z.string(),
  routineId: z.string(),
  dayId: z.string(),
  routineName: z.string(),
  dayName: z.string(),
  startedAt: z.number(),
  completedAt: z.number().nullable(),
  durationSeconds: z.number().nonnegative(),
  exercises: z.array(LoggedExerciseSchema),
  totalVolumeKg: z.number().nonnegative(),
  notes: z.string().optional(),
});

export const ExerciseTemplateSchema = z.object({
  id: z.string(),
  exerciseId: z.string(),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  gifUrl: z.string().optional(),
  sets: z.number().int().positive(),
  repsMin: z.number().int().positive(),
  repsMax: z.number().int().positive(),
  defaultWeightKg: z.number().nonnegative().nullable(),
  restSeconds: z.number().int().nonnegative().optional(),
  notes: z.string(),
  order: z.number().int().nonnegative(),
});

export const WorkoutDaySchema = z.object({
  id: z.string(),
  routineId: z.string(),
  name: z.string(),
  focus: z.string().optional(),
  exercises: z.array(ExerciseTemplateSchema),
  dayIndex: z.number().int().nonnegative(),
  isRestDay: z.boolean().optional().default(false),
});

export const RoutineTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  days: z.array(WorkoutDaySchema),
  createdAt: z.number(),
  updatedAt: z.number(),
  isArchived: z.boolean(),
});

export const ExerciseSchema = z.object({
  id: z.string(),
  name: z.string(),
  muscleGroup: z.string(),
  secondaryMuscles: z.array(z.string()).default([]),
  customMuscles: z.array(z.string()).optional(),
  equipment: z.string(),
  notes: z.string(),
  instructions: z.array(z.string()).default([]),
  gifUrl: z.string().optional(),
  isCustom: z.boolean(),
  customMediaUri: z.string().optional(),
});

export const BodyWeightEntrySchema = z.object({
  id: z.string(),
  weightKg: z.number().nonnegative(),
  date: z.string(),
  notes: z.string().optional(),
});

export const AppSettingsSchema = z.object({
  weightUnit: z.enum(['kg', 'lbs']),
  defaultRestSeconds: z.number().int().positive(),
  theme: z.enum(['light', 'dark', 'system']),
  hapticEnabled: z.boolean(),
  restTimerCountdownBuzz: z.boolean().optional().default(true),
  claudeApiKey: z.string(),
  language: z.enum(['en', 'fr', 'ar']),
  notificationsPermission: z.enum(['granted', 'denied', 'undetermined']).optional(),
});

export const ActiveExerciseSchema = z.object({
  id: z.string(),
  exerciseId: z.string(),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  gifUrl: z.string().optional(),
  notes: z.string().optional(),
  notesPinned: z.boolean().optional(),
  targetSets: z.number().int().positive(),
  targetRepsMin: z.number().int().positive(),
  targetRepsMax: z.number().int().positive(),
  targetWeightKg: z.number().nonnegative().nullable(),
  restSeconds: z.number().int().nonnegative(),
  order: z.number().int().nonnegative(),
  prefillWeightKg: z.number().nullable(),
  prefillReps: z.number().int().nullable(),
  prefillSets: z.array(z.object({ weightKg: z.number(), reps: z.number().int() })).optional(),
  completedSets: z.array(LoggedSetSchema),
  skipped: z.boolean(),
});

export const ActiveSessionStateSchema = z.object({
  sessionId: z.string(),
  routineId: z.string(),
  dayId: z.string(),
  routineName: z.string(),
  dayName: z.string(),
  startedAt: z.number(),
  elapsedSeconds: z.number().int().nonnegative(),
  exercises: z.array(ActiveExerciseSchema),
  currentExerciseIndex: z.number().int().nonnegative(),
});

export const PersonalRecordSchema = z.object({
  exerciseId: z.string(),
  exerciseName: z.string(),
  weightKg: z.number().nonnegative(),
  reps: z.number().int().positive(),
  e1rm: z.number().nonnegative(),
  achievedAt: z.number(),
  sessionId: z.string(),
});
