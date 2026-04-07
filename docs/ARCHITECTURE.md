# Architecture — SetForge

---

## 1. Folder Structure (Full Tree)

```
setforge/
│
├── app/                              # Expo Router — routing only, no business logic
│   ├── _layout.tsx                   # Root: GestureHandlerRootView, ThemeProvider,
│   │                                 #   RepositoryProvider, SafeAreaProvider, fonts
│   ├── +not-found.tsx                # 404 fallback
│   │
│   ├── (tabs)/                       # Tab navigator group (5 tabs)
│   │   ├── _layout.tsx               # Tab bar with custom tab icons
│   │   ├── index.tsx                 # Home tab  → HomeScreen
│   │   ├── workout.tsx               # Workout    → WorkoutScreen
│   │   ├── progress.tsx              # Progress   → ProgressScreen
│   │   ├── library.tsx               # Library    → LibraryScreen
│   │   └── settings.tsx              # Settings   → SettingsScreen
│   │
│   ├── workout/
│   │   ├── active.tsx                # Full-screen active workout, no tab bar
│   │   └── summary.tsx               # Post-workout summary, no tab bar
│   │
│   ├── routine/
│   │   ├── new.tsx                   # Routine builder (create)
│   │   ├── [id].tsx                  # Routine builder (edit, id from params)
│   │   └── ai-import.tsx             # Paste text → Claude API → RoutineTemplate
│   │
│   └── exercise/
│       └── [id].tsx                  # Exercise detail (sheet presentation)
│
├── features/
│   │
│   ├── workout/
│   │   ├── screens/
│   │   │   ├── WorkoutScreen.tsx         # Container: day list, start workout
│   │   │   ├── ActiveWorkoutScreen.tsx   # Container: in-progress session
│   │   │   └── SummaryScreen.tsx         # Container: post-workout stats
│   │   ├── components/
│   │   │   ├── DayCard.tsx               # Routine day card (presentational)
│   │   │   ├── ExerciseCard.tsx          # Exercise card within active session
│   │   │   ├── SetRow.tsx                # Individual set row (weight × reps)
│   │   │   ├── RestTimerSheet.tsx        # Animated rest timer bottom sheet
│   │   │   ├── ExerciseSwapSheet.tsx     # Swap exercise mid-session
│   │   │   ├── AbandonGuard.tsx          # Intercepts back nav with confirmation
│   │   │   └── PRBadge.tsx               # Personal record indicator
│   │   ├── hooks/
│   │   │   ├── useActiveSession.ts       # Read/write active session store
│   │   │   ├── useRestTimer.ts           # Rest timer logic (integer counter)
│   │   │   ├── useSessionPrefill.ts      # Pre-fill sets from last session
│   │   │   └── usePRDetection.ts         # Real-time PR comparison
│   │   ├── repository/
│   │   │   ├── WorkoutRepository.ts      # Interface
│   │   │   └── MmkvWorkoutRepository.ts  # MMKV implementation
│   │   ├── store/
│   │   │   ├── activeSessionStore.ts     # Zustand: in-progress workout
│   │   │   └── restTimerStore.ts         # Zustand: rest timer state
│   │   └── types.ts
│   │
│   ├── routine/
│   │   ├── screens/
│   │   │   ├── RoutineEditorScreen.tsx
│   │   │   └── AIImportScreen.tsx
│   │   ├── components/
│   │   │   ├── DayBuilder.tsx            # Ordered list of exercises in a day
│   │   │   ├── SortableExerciseItem.tsx  # Drag-to-reorder item
│   │   │   ├── ExercisePickerSheet.tsx   # Pick exercise from library
│   │   │   └── RoutineCard.tsx           # Compact routine preview on Home
│   │   ├── hooks/
│   │   │   ├── useRoutines.ts
│   │   │   └── useRoutineEditor.ts       # Draft state, auto-save, abandon guard
│   │   ├── repository/
│   │   │   ├── RoutineRepository.ts
│   │   │   └── MmkvRoutineRepository.ts
│   │   └── types.ts
│   │
│   ├── progress/
│   │   ├── screens/
│   │   │   └── ProgressScreen.tsx
│   │   ├── components/
│   │   │   ├── VolumeChart.tsx
│   │   │   ├── MaxWeightChart.tsx
│   │   │   ├── PRBoard.tsx
│   │   │   └── SessionHistory.tsx
│   │   ├── hooks/
│   │   │   └── useProgress.ts
│   │   └── repository/
│   │       ├── ProgressRepository.ts
│   │       └── MmkvProgressRepository.ts
│   │
│   ├── library/
│   │   ├── screens/
│   │   │   ├── LibraryScreen.tsx
│   │   │   └── ExerciseDetailScreen.tsx
│   │   ├── components/
│   │   │   ├── ExerciseListItem.tsx      # Thumbnail + name + muscle chip
│   │   │   ├── ExerciseGif.tsx           # expo-image wrapper with fallback
│   │   │   ├── MuscleGroupFilter.tsx     # Horizontal pill filter
│   │   │   └── CustomExerciseForm.tsx
│   │   ├── hooks/
│   │   │   └── useExercises.ts
│   │   └── repository/
│   │       ├── ExerciseRepository.ts
│   │       └── MmkvExerciseRepository.ts
│   │
│   ├── body/
│   │   ├── screens/
│   │   │   └── BodyWeightScreen.tsx
│   │   ├── components/
│   │   │   ├── BodyWeightChart.tsx
│   │   │   └── WeightEntryRow.tsx
│   │   ├── hooks/
│   │   │   └── useBodyWeight.ts
│   │   └── repository/
│   │       ├── BodyRepository.ts
│   │       └── MmkvBodyRepository.ts
│   │
│   └── settings/
│       ├── screens/
│       │   └── SettingsScreen.tsx
│       ├── components/
│       │   ├── SettingRow.tsx
│       │   └── DangerZone.tsx
│       ├── hooks/
│       │   └── useSettings.ts
│       └── repository/
│           ├── SettingsRepository.ts
│           └── MmkvSettingsRepository.ts
│
├── shared/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx              # Primary, secondary, ghost, danger variants
│   │   │   ├── Card.tsx                # Standard card surface
│   │   │   ├── Badge.tsx               # Colored label pill
│   │   │   ├── Input.tsx               # Text input with label and error state
│   │   │   ├── NumericInput.tsx        # Large number input for sets/reps/weight
│   │   │   ├── Toast.tsx               # Imperative toast (triggerToast())
│   │   │   ├── ProgressRing.tsx        # Circular progress (rest timer)
│   │   │   └── LoadingScreen.tsx
│   │   └── layout/
│   │       ├── Screen.tsx              # Standard screen with header
│   │       └── FullscreenScreen.tsx    # No tab bar screens
│   ├── hooks/
│   │   ├── useAsyncState.ts            # AsyncState<T> pattern helper
│   │   ├── useDebounce.ts
│   │   ├── useAppState.ts              # Foreground/background detection
│   │   └── usePreventRemove.ts         # Navigation guard wrapper
│   ├── utils/
│   │   ├── formatWeight.ts             # kg ↔ lbs conversion + display
│   │   ├── formatDuration.ts           # Seconds → mm:ss
│   │   ├── formatDate.ts               # date-fns wrappers
│   │   ├── volumeCalc.ts               # Total volume helpers
│   │   └── repZone.ts                  # strength/hypertrophy/endurance classifier
│   ├── types/
│   │   └── index.ts                    # All shared types (see DATA_MODEL.md)
│   └── design/
│       ├── tokens.ts                   # Color/spacing/type values per theme
│       └── theme.ts                    # ThemeContext + useTheme hook
│
├── data/
│   └── exercises.json                  # Generated by scripts/fetchExercises.ts
│
├── scripts/
│   └── fetchExercises.ts
│
└── supabase/
    └── migrations/
```

---

## 2. Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        COMPONENT LAYER                       │
│                                                              │
│  Presentational          Container                           │
│  ┌──────────────┐        ┌─────────────────────────────┐    │
│  │  SetRow      │ ←props─│  SetRowContainer             │    │
│  │  ExerciseCard│        │  calls useActiveSession()    │    │
│  │  PRBadge     │        │  calls useRestTimer()        │    │
│  └──────────────┘        └──────────┬──────────────────┘    │
└─────────────────────────────────────┼──────────────────────┘
                                      │ calls
┌─────────────────────────────────────▼──────────────────────┐
│                         HOOK LAYER                           │
│                                                              │
│  useWorkoutSessions()    useActiveSession()                  │
│  useRoutines()           useRestTimer()                      │
│  useExercises()          useProgress()                       │
│                                                              │
│  Each hook:                                                  │
│  1. Gets repo from RepositoryContext                         │
│  2. Calls async repo method                                  │
│  3. Returns AsyncState<T> { status, data, error }            │
│  4. Reads from / writes to Zustand for shared state          │
└─────────────────────────────────────┬──────────────────────┘
                         ┌────────────┴────────────┐
                         │                          │
┌────────────────────────▼──┐       ┌───────────────▼──────────┐
│    REPOSITORY LAYER        │       │    ZUSTAND STORES         │
│                            │       │                           │
│  Phase 1 (current):        │       │  activeSessionStore       │
│  MmkvWorkoutRepository     │       │  restTimerStore           │
│  MmkvRoutineRepository     │       │  exerciseCacheStore       │
│  MmkvExerciseRepository    │       │  settingsStore            │
│  etc.                      │       │                           │
│                            │       │  Hydrated from MMKV on    │
│  Phase 2 (future):         │       │  app launch, then kept    │
│  SupabaseWorkoutRepository │       │  in memory.               │
│  (same interface, drop-in) │       └───────────────────────────┘
└────────────────┬───────────┘
                 │ reads/writes
┌────────────────▼───────────┐
│    PERSISTENCE LAYER        │
│                             │
│  Phase 1: MMKV              │
│  – Synchronous reads        │
│  – ~30× faster than JSON    │
│  – Keys: sf_* namespace     │
│                             │
│  Phase 2: Supabase          │
│  – Postgres tables          │
│  – Realtime subscriptions   │
│  – Storage for GIFs         │
└─────────────────────────────┘
```

---

## 3. Repository Pattern

### Interface Definition (feature-agnostic contract)

```typescript
// features/workout/repository/WorkoutRepository.ts

export interface WorkoutRepository {
  // Sessions
  saveSession(session: WorkoutSession): Promise<void>;
  getSessions(): Promise<WorkoutSession[]>;
  getSessionById(id: string): Promise<WorkoutSession | null>;
  deleteSession(id: string): Promise<void>;

  // Active session (crash recovery)
  saveActiveSession(state: ActiveSessionState): Promise<void>;
  getActiveSession(): Promise<ActiveSessionState | null>;
  clearActiveSession(): Promise<void>;

  // PRs
  getPersonalRecord(exerciseId: string): Promise<LoggedSet | null>;
  getAllPersonalRecords(): Promise<Record<string, LoggedSet>>;

  // Derived
  getLastSessionForDay(routineId: string, dayId: string): Promise<WorkoutSession | null>;
  getVolumeHistory(exerciseId: string, limit: number): Promise<{ date: string; volumeKg: number }[]>;
}
```

### Phase 1 Implementation (MMKV)

```typescript
// features/workout/repository/MmkvWorkoutRepository.ts

import { MMKV } from 'react-native-mmkv';
import { z } from 'zod';
import { WorkoutRepository } from './WorkoutRepository';
import { WorkoutSession, ActiveSessionState, LoggedSet } from '../../../shared/types';
import { WorkoutSessionSchema } from '../../../shared/types/schemas';

const storage = new MMKV({ id: 'setforge' });

export class MmkvWorkoutRepository implements WorkoutRepository {
  private readonly SESSIONS_KEY = 'sf_sessions';
  private readonly ACTIVE_KEY = 'sf_active_session';

  async getSessions(): Promise<WorkoutSession[]> {
    const raw = storage.getString(this.SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Validate with Zod at the boundary — never trust raw storage
    return z.array(WorkoutSessionSchema).parse(parsed);
  }

  async saveSession(session: WorkoutSession): Promise<void> {
    const sessions = await this.getSessions();
    const existing = sessions.findIndex(s => s.id === session.id);
    if (existing >= 0) {
      sessions[existing] = session;
    } else {
      sessions.push(session);
    }
    storage.set(this.SESSIONS_KEY, JSON.stringify(sessions));
  }

  // ... all other methods
}
```

### Phase 2 Migration (Supabase drop-in)

```typescript
// features/workout/repository/SupabaseWorkoutRepository.ts
// Created ONLY when phase 2 is implemented. Same interface, different storage.

export class SupabaseWorkoutRepository implements WorkoutRepository {
  constructor(private supabase: SupabaseClient) {}

  async getSessions(): Promise<WorkoutSession[]> {
    const { data, error } = await this.supabase
      .from('workout_sessions')
      .select('*')
      .order('started_at', { ascending: false });
    if (error) throw error;
    return data.map(mapDbRowToSession);
  }

  // ... same interface, different storage
}
```

### Dependency Injection

```typescript
// app/_layout.tsx

const mmkvWorkoutRepo = new MmkvWorkoutRepository();
const mmkvRoutineRepo = new MmkvRoutineRepository();
// ... etc.

// In phase 2, simply swap:
// const workoutRepo = new SupabaseWorkoutRepository(supabaseClient);

export default function RootLayout() {
  return (
    <RepositoryProvider
      workout={mmkvWorkoutRepo}
      routine={mmkvRoutineRepo}
      exercise={mmkvExerciseRepo}
      body={mmkvBodyRepo}
      settings={mmkvSettingsRepo}
    >
      <ThemeProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Stack />
        </GestureHandlerRootView>
      </ThemeProvider>
    </RepositoryProvider>
  );
}
```

---

## 4. Navigation Structure

Built with **Expo Router v4** (file-based, wraps React Navigation).

```
Root Stack
├── (tabs)                         # Tab navigator — always visible
│   ├── Home (index)               # Recent sessions, next workout suggestion
│   ├── Workout                    # Routine day picker
│   ├── Progress                   # Charts and PRs
│   ├── Library                    # Exercise browser
│   └── Settings                   # Preferences
│
├── workout/active                 # Full-screen (presentation: fullScreenModal)
│   └── workout/summary            # Full-screen after completion
│
├── routine/new                    # Full-screen (presentation: modal)
├── routine/[id]                   # Full-screen (presentation: modal)
├── routine/ai-import              # Full-screen (presentation: modal)
│
└── exercise/[id]                  # Sheet (presentation: formSheet)

```

**Tab order (left → right):**
1. Home — house icon
2. Workout — dumbbell icon
3. Progress — chart icon
4. Library — book icon
5. Settings — gear icon

**Tab transitions:** Directional slide based on tab index delta. Tab 0→2 = slide left (forward). Tab 2→0 = slide right (back). Built with Reanimated shared element transition.

**Back gestures:**
- Active workout screen: intercepted with `usePreventRemove`, shows "Abandon workout?" sheet
- Routine editor: intercepted with `usePreventRemove` if unsaved changes exist

---

## 5. State Management Zones

```
┌─────────────────────────────────────────────────────────────────────┐
│  ZUSTAND (global, in-memory, hydrated from MMKV on launch)           │
│                                                                       │
│  activeSessionStore      restTimerStore      settingsStore            │
│  ─ routineId             ─ totalSeconds      ─ weightUnit             │
│  ─ dayId                 ─ elapsedSeconds    ─ defaultRestSeconds     │
│  ─ exercises[]           ─ isRunning         ─ theme                  │
│  ─ elapsedSeconds        ─ isExpanded        ─ hapticEnabled          │
│  ─ currentExercise                                                    │
│                          exerciseCacheStore                           │
│                          ─ exercises[]                                │
│                          ─ cachedAt                                   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  COMPONENT LOCAL STATE (useState — UI only, never persisted)         │
│                                                                       │
│  modalOpen          inputValue           tabIndex                     │
│  isEditing          searchQuery          scrollPosition               │
│  filterSelection    isKeyboardVisible    expandedCard                 │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  MMKV (persisted, sync, via repositories only)                       │
│                                                                       │
│  sf_routines            sf_sessions          sf_active_session        │
│  sf_settings            sf_body_weight        sf_custom_exercises      │
│  sf_exercises_cache                                                   │
└─────────────────────────────────────────────────────────────────────┘
```

**Zustand store pattern:**

```typescript
// features/workout/store/activeSessionStore.ts

import { create } from 'zustand';
import { ActiveSessionState } from '../../../shared/types';

interface ActiveSessionStore {
  session: ActiveSessionState | null;
  setSession: (session: ActiveSessionState | null) => void;
  updateElapsed: (seconds: number) => void;
  completeSet: (exerciseIndex: number, setIndex: number, result: LoggedSet) => void;
}

export const useActiveSessionStore = create<ActiveSessionStore>((set) => ({
  session: null,
  setSession: (session) => set({ session }),
  updateElapsed: (seconds) => set((state) => ({
    session: state.session ? { ...state.session, elapsedSeconds: seconds } : null,
  })),
  completeSet: (exerciseIndex, setIndex, result) => set((state) => {
    if (!state.session) return state;
    const exercises = [...state.session.exercises];
    exercises[exerciseIndex] = {
      ...exercises[exerciseIndex],
      sets: exercises[exerciseIndex].sets.map((s, i) => i === setIndex ? result : s),
    };
    return { session: { ...state.session, exercises } };
  }),
}));
```

---

## 6. Phase 2 Migration Plan

**What changes:** Only repository implementations.

**What does NOT change:** Components, hooks (except to handle potential network loading states), Zustand stores, MMKV keys (data migrated on first Supabase login).

**Migration steps:**
1. Install `@supabase/supabase-js` and `react-native-url-polyfill`
2. Create `SupabaseFooRepository.ts` for each feature, implementing the same interface
3. Add auth flow (sign up / sign in screens)
4. On first auth, migrate MMKV data to Supabase via one-time migration script
5. In `app/_layout.tsx`, swap MMKV repos for Supabase repos
6. Add `exerciseCacheStore` hydration from Supabase on first launch
7. Exercise GIF URLs switch from GitHub CDN to Supabase Storage

**Zero component changes needed.** The product requirement for phase 2 is that a logged-in user sees their data on any device. The feature screens themselves have no concept of "where" the data comes from.
