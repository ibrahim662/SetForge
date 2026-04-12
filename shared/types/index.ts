/** ISO 8601 date string, e.g. "2025-04-03" */
export type ISODate = string;

/** Unix timestamp in milliseconds */
export type Timestamp = number;

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Triceps'
  | 'Biceps'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Abs'
  | 'Forearms'
  | 'Traps'
  | 'Other';

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'other';

export type WeightUnit = 'kg' | 'lbs';

export type RepZone = 'strength' | 'hypertrophy' | 'endurance';

// ─── Exercise Library ─────────────────────────────────────────────────────────

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  /** Multi-muscle tags for custom exercises (replaces the single muscleGroup selector). */
  customMuscles?: MuscleGroup[];
  equipment: Equipment;
  notes: string;
  instructions: string[];
  gifUrl?: string;
  isCustom: boolean;
  customMediaUri?: string;
}

// ─── Routine Template ─────────────────────────────────────────────────────────

export interface RoutineTemplate {
  id: string;
  name: string;
  description?: string;
  days: WorkoutDay[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isArchived: boolean;
}

export interface WorkoutDay {
  id: string;
  routineId: string;
  name: string;
  focus?: string;
  exercises: ExerciseTemplate[];
  dayIndex: number;
  isRestDay?: boolean;
}

export interface ExerciseTemplate {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  gifUrl?: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  defaultWeightKg: number | null;
  restSeconds?: number;
  notes: string;
  order: number;
}

// ─── Workout Session ──────────────────────────────────────────────────────────

export interface WorkoutSession {
  id: string;
  routineId: string;
  dayId: string;
  routineName: string;
  dayName: string;
  startedAt: Timestamp;
  completedAt: Timestamp | null;
  durationSeconds: number;
  exercises: LoggedExercise[];
  totalVolumeKg: number;
  notes?: string;
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  sets: LoggedSet[];
  order: number;
  skipped: boolean;
  notes?: string;
  notesPinned?: boolean;
}

export type SetType = 'working' | 'warmup' | 'dropset' | 'failure';

export interface LoggedSet {
  id: string;
  weightKg: number;
  reps: number;
  completedAt: Timestamp;
  isPR: boolean;
  isWarmup: boolean;
  setType?: SetType;
}

// ─── Active Session (In-Progress) ────────────────────────────────────────────

export interface ActiveSessionState {
  sessionId: string;
  routineId: string;
  dayId: string;
  routineName: string;
  dayName: string;
  startedAt: Timestamp;
  elapsedSeconds: number;
  exercises: ActiveExercise[];
  currentExerciseIndex: number;
}

export interface ActiveExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  swappedFromExerciseName?: string;
  muscleGroup: MuscleGroup;
  gifUrl?: string;
  notes: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetWeightKg: number | null;
  restSeconds: number;
  order: number;
  prefillWeightKg: number | null;
  prefillReps: number | null;
  prefillSets?: { weightKg: number; reps: number }[];
  completedSets: LoggedSet[];
  skipped: boolean;
  notesPinned?: boolean;
}

export interface RestTimerState {
  totalSeconds: number;
  elapsedSeconds: number;
  isActive: boolean;
  isExpanded: boolean;
  triggerExerciseName: string;
}

// ─── Body Weight ──────────────────────────────────────────────────────────────

export interface BodyWeightEntry {
  id: string;
  weightKg: number;
  date: ISODate;
  notes?: string;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface AppSettings {
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  theme: 'light' | 'dark' | 'system';
  hapticEnabled: boolean;
  restTimerCountdownBuzz: boolean;
  claudeApiKey: string;
  language: 'en' | 'fr' | 'ar';
  notificationsPermission?: 'granted' | 'denied' | 'undetermined';
  /** Set to true after the user has seen the info-icon hint pulse (first workout). */
  hasSeenExerciseInfoHint?: boolean;
}

// ─── Utility / Shared ─────────────────────────────────────────────────────────

export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  e1rm: number;
  achievedAt: Timestamp;
  sessionId: string;
}
