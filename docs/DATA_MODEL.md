# Data Model — SetForge

All TypeScript types for the application. This file is the single source of truth.
`shared/types/index.ts` must mirror these definitions exactly.

---

## Core Types

```typescript
// shared/types/index.ts

// ─── Primitives ───────────────────────────────────────────────────────────────

/** ISO 8601 date string, e.g. "2025-04-03" */
type ISODate = string;

/** Unix timestamp in milliseconds */
type Timestamp = number;

/** Muscle group names — used throughout for exercise categorization and color tokens */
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

/** Equipment types */
export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'other';

/** Weight unit preference — display only, always stored in kg */
export type WeightUnit = 'kg' | 'lbs';

/** Rep zones for badge coloring */
export type RepZone = 'strength' | 'hypertrophy' | 'endurance';

// ─── Exercise Library ─────────────────────────────────────────────────────────

/**
 * A single exercise definition from the library.
 * Pre-loaded exercises come from the CSV build script.
 * Custom exercises are created by the user.
 */
export interface Exercise {
  /** Unique ID. Pre-loaded: matches CSV id (e.g. "0025"). Custom: uuid(). */
  id: string;
  /** Display name, e.g. "Barbell Bench Press". Used as the join key for coaching notes. */
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  /**
   * Coaching notes. Pre-loaded exercises use custom-written notes (see EXERCISE_DATA.md).
   * Custom exercises: user-written. May be empty string.
   */
  notes: string;
  /**
   * GIF URL. Phase 1: GitHub raw CDN. Phase 2: Supabase Storage URL.
   * Resolved at build time or from Supabase cache — never fetched at runtime from an API.
   */
  gifUrl?: string;
  /** True for user-created exercises, false for pre-loaded dataset */
  isCustom: boolean;
  /**
   * Phase 1: local file URI from expo-image-picker (e.g. file:///...).
   * Phase 2: Supabase Storage path.
   * Takes priority over gifUrl when present.
   */
  customMediaUri?: string;
}

// ─── Routine Template ─────────────────────────────────────────────────────────

/**
 * A training program: named collection of days, each day with exercises.
 * Stored in MMKV as sf_routines (RoutineTemplate[]).
 */
export interface RoutineTemplate {
  id: string;           // uuid
  name: string;         // e.g. "PPL 6-Day"
  description?: string;
  days: WorkoutDay[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  /** Soft-delete: archived routines don't appear in the Workout tab but history remains */
  isArchived: boolean;
}

/**
 * A single training day within a routine, e.g. "Push A".
 * Has an ordered list of exercises with their targets.
 */
export interface WorkoutDay {
  id: string;       // uuid
  routineId: string;
  name: string;     // e.g. "Push A", "Legs", "Day 1"
  exercises: ExerciseTemplate[];
  /** 0-based sort order within the routine */
  dayIndex: number;
}

/**
 * An exercise as it appears in a routine template.
 * Contains performance targets and default rest time.
 */
export interface ExerciseTemplate {
  id: string;           // uuid — stable ID for drag-reorder, never use array index
  /** FK to Exercise.id in the library */
  exerciseId: string;
  /** Denormalized from Exercise — safe to display even if exercise is later deleted/edited */
  exerciseName: string;
  /** Denormalized from Exercise */
  muscleGroup: MuscleGroup;
  /** Pre-resolved at build time or from Supabase — no runtime API fetch */
  gifUrl?: string;
  /** Number of working sets (not including warm-up sets) */
  sets: number;
  /**
   * Rep range stored as min and max.
   * Single rep targets: repsMin === repsMax, e.g. { repsMin: 5, repsMax: 5 }.
   * Display as "5" for equal values, "8–12" for ranges.
   */
  repsMin: number;
  repsMax: number;
  /** Last used or suggested weight in kg. null = first time, user must enter */
  defaultWeightKg: number | null;
  /** Rest time after each set in seconds */
  restSeconds: number;
  /** Pinned coaching note — user-written or default from Exercise.notes */
  notes: string;
  /** 0-based sort order within the day */
  order: number;
}

// ─── Workout Session ──────────────────────────────────────────────────────────

/**
 * A completed (or in-progress) training session.
 * Stored in MMKV as sf_sessions (WorkoutSession[]).
 */
export interface WorkoutSession {
  id: string;       // uuid
  routineId: string;
  dayId: string;
  /** Denormalized for display without needing to join to routines */
  routineName: string;
  dayName: string;
  startedAt: Timestamp;
  /** Null if session was abandoned or is still in progress */
  completedAt: Timestamp | null;
  /** Duration in seconds — matches elapsed timer, not computed from timestamps */
  durationSeconds: number;
  exercises: LoggedExercise[];
  /**
   * Total volume in kg: sum of (weightKg × reps) for all completed sets.
   * Computed and stored at session completion, not re-derived.
   */
  totalVolumeKg: number;
  notes?: string;
}

/**
 * An exercise as it was logged during a session.
 * Contains the actual performed sets.
 */
export interface LoggedExercise {
  id: string;         // uuid
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  sets: LoggedSet[];
  /** Order in which exercise was performed */
  order: number;
  /** True if user explicitly skipped this exercise */
  skipped: boolean;
}

/**
 * A single completed set.
 */
export interface LoggedSet {
  id: string;             // uuid
  /** Weight in kg — convert for display to user's preferred unit */
  weightKg: number;
  reps: number;
  completedAt: Timestamp;
  /**
   * True if this set established a new PR at the time of completion.
   * Computed once and stored — not re-computed on read.
   */
  isPR: boolean;
  /**
   * Warm-up sets are tracked separately and excluded from volume calculations.
   */
  isWarmup: boolean;
}

// ─── Active Session (In-Progress) ────────────────────────────────────────────

/**
 * The state of a workout currently in progress.
 * Stored in MMKV as sf_active_session.
 * Auto-saved every 30 seconds for crash recovery.
 * Cleared on session completion or abandon.
 */
export interface ActiveSessionState {
  sessionId: string;    // uuid — matches the eventual WorkoutSession.id
  routineId: string;
  dayId: string;
  routineName: string;
  dayName: string;
  startedAt: Timestamp;
  /**
   * Running integer counter in seconds.
   * CRITICAL: This is an integer counter, not computed from Date.now().
   * Timer survives backgrounding: on foreground restore, add the backgrounded duration.
   */
  elapsedSeconds: number;
  exercises: ActiveExercise[];
  /** Index of the exercise currently being worked on */
  currentExerciseIndex: number;
}

/**
 * An exercise in the active session, with both targets and logged completions.
 */
export interface ActiveExercise {
  id: string;             // uuid (matches ExerciseTemplate.id)
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  gifUrl?: string;
  notes: string;
  // Targets (from the routine template)
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetWeightKg: number | null;
  restSeconds: number;
  order: number;
  // Pre-fill (from last session for this exercise)
  prefillWeightKg: number | null;
  prefillReps: number | null;
  // Current logged sets (grows as user completes sets)
  completedSets: LoggedSet[];
  skipped: boolean;
}

/**
 * Rest timer state — stored in Zustand restTimerStore.
 * Not persisted to MMKV (timer resets if app is killed during rest).
 */
export interface RestTimerState {
  totalSeconds: number;
  elapsedSeconds: number;
  /** True if countdown is running */
  isActive: boolean;
  /** True if the expanded sheet is visible vs. collapsed pill */
  isExpanded: boolean;
  /** Which set triggered this rest (for display) */
  triggerExerciseName: string;
}

// ─── Body Weight ──────────────────────────────────────────────────────────────

/**
 * A single body weight measurement.
 * Stored in MMKV as sf_body_weight (BodyWeightEntry[]).
 */
export interface BodyWeightEntry {
  id: string;       // uuid
  /** Always stored in kg */
  weightKg: number;
  /** ISO date string, e.g. "2025-04-03". One entry per day (latest wins on same day). */
  date: ISODate;
  notes?: string;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

/**
 * User preferences.
 * Stored in MMKV as sf_settings.
 * Hydrated into Zustand settingsStore on app launch.
 */
export interface AppSettings {
  /** Display unit. All weights stored in kg regardless. Default: 'kg' */
  weightUnit: WeightUnit;
  /** Default rest timer duration in seconds. Default: 90 */
  defaultRestSeconds: number;
  /** Color scheme preference. Default: 'system' */
  theme: 'light' | 'dark' | 'system';
  /** Enable haptic feedback on set completion, PR detection. Default: true */
  hapticEnabled: boolean;
  /** Claude API key for AI routine import. Stored locally, never transmitted except to Anthropic */
  claudeApiKey: string;
}

// ─── Utility / Shared ─────────────────────────────────────────────────────────

/**
 * Generic async operation state. Use in every hook that performs async data loading.
 */
export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

/**
 * Personal record: the set with the highest e1RM (estimated 1-rep max).
 * e1RM = weightKg × (1 + reps / 30)  — Epley formula.
 */
export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  e1rm: number;   // Computed: weightKg × (1 + reps / 30)
  achievedAt: Timestamp;
  sessionId: string;
}
```

---

## Zod Schemas (Repository Boundary Validation)

All data read from MMKV or Supabase must be validated at the repository boundary.

```typescript
// shared/types/schemas.ts
import { z } from 'zod';

export const LoggedSetSchema = z.object({
  id: z.string().uuid(),
  weightKg: z.number().nonnegative(),
  reps: z.number().int().positive(),
  completedAt: z.number(),
  isPR: z.boolean(),
  isWarmup: z.boolean(),
});

export const LoggedExerciseSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string(),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  sets: z.array(LoggedSetSchema),
  order: z.number().int().nonnegative(),
  skipped: z.boolean(),
});

export const WorkoutSessionSchema = z.object({
  id: z.string().uuid(),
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
  id: z.string().uuid(),
  exerciseId: z.string(),
  exerciseName: z.string(),
  muscleGroup: z.string(),
  gifUrl: z.string().optional(),
  sets: z.number().int().positive(),
  repsMin: z.number().int().positive(),
  repsMax: z.number().int().positive(),
  defaultWeightKg: z.number().nonnegative().nullable(),
  restSeconds: z.number().int().positive(),
  notes: z.string(),
  order: z.number().int().nonnegative(),
});

export const WorkoutDaySchema = z.object({
  id: z.string().uuid(),
  routineId: z.string(),
  name: z.string(),
  exercises: z.array(ExerciseTemplateSchema),
  dayIndex: z.number().int().nonnegative(),
});

export const RoutineTemplateSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().optional(),
  days: z.array(WorkoutDaySchema),
  createdAt: z.number(),
  updatedAt: z.number(),
  isArchived: z.boolean(),
});

export const AppSettingsSchema = z.object({
  weightUnit: z.enum(['kg', 'lbs']),
  defaultRestSeconds: z.number().int().positive(),
  theme: z.enum(['light', 'dark', 'system']),
  hapticEnabled: z.boolean(),
  claudeApiKey: z.string(),
});
```

---

## MMKV Key Reference

| Key | TypeScript Type | Notes |
|-----|----------------|-------|
| `sf_routines` | `RoutineTemplate[]` | Array, may be empty `[]` |
| `sf_sessions` | `WorkoutSession[]` | Array, grows unbounded |
| `sf_active_session` | `ActiveSessionState \| null` | Null when no session in progress |
| `sf_settings` | `AppSettings` | Merged with defaults on first read |
| `sf_body_weight` | `BodyWeightEntry[]` | Sorted by date descending |
| `sf_custom_exercises` | `Exercise[]` | isCustom: true for all entries |
| `sf_exercises_cache` | `{ data: Exercise[], cachedAt: Timestamp }` | Phase 2 only |

---

## Supabase Schema (Phase 2 Reference)

When phase 2 is implemented, these tables mirror the above types:

```sql
-- exercises (from CSV build script)
create table exercises (
  id text primary key,           -- CSV row id (e.g. "0025")
  name text not null,
  muscle_group text not null,
  equipment text not null,
  notes text default '',
  gif_url text,                  -- Supabase Storage URL
  is_custom boolean default false,
  user_id uuid references auth.users  -- null for pre-loaded, set for custom
);

-- routine_templates
create table routine_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  description text,
  is_archived boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- workout_days
create table workout_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references routine_templates on delete cascade,
  name text not null,
  day_index integer not null,
  exercises jsonb not null default '[]'  -- ExerciseTemplate[] as JSONB
);

-- workout_sessions
create table workout_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  routine_id uuid,
  day_id uuid,
  routine_name text not null,
  day_name text not null,
  started_at timestamptz not null,
  completed_at timestamptz,
  duration_seconds integer not null default 0,
  exercises jsonb not null default '[]',  -- LoggedExercise[] as JSONB
  total_volume_kg numeric not null default 0
);

-- body_weight_entries
create table body_weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  weight_kg numeric not null,
  date date not null,
  notes text,
  unique(user_id, date)  -- one entry per day per user
);
```

The `SupabaseFooRepository` implementations map snake_case DB columns to camelCase TypeScript fields.
