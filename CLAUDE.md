# CLAUDE.md — SetForge

**Read this file before every single task. It is the authoritative contract for this codebase.**

---

## App Name & Branding

**SetForge** — A mobile-first workout tracker for serious lifters.

- Bundle ID: `com.setforge.app`
- App Store name: SetForge
- Tagline: *Track every rep. Own every PR.*

---

## What This App Is

A React Native / Expo PWA for logging gym workouts. Built for one-handed use under fatigue. No account required in phase 1.

**Target user:** Someone mid-workout, sweaty hands, standing at a rack, who needs to log a set in under 2 seconds.

**Phase 1 — Local-only (current):**
All data lives on-device in MMKV. Zero network dependency for core features. Fully offline.

**Phase 2 — Supabase sync (future):**
Adds optional account creation, cloud backup, and 1300+ exercise library from Supabase. Only the repository layer changes — components and stores are untouched.

---

## Tech Stack

Every library is listed here with its exact purpose. **Do not add any library not on this list without explicit user approval.** If a task seems to require a new dependency, stop and ask.

| Package | Version | Purpose |
|---------|---------|---------|
| `expo` | `~52.0.0` | Managed workflow, SDK, OTA updates |
| `expo-router` | `~4.0.0` | File-based navigation |
| `react-native` | `0.76.x` | Core framework |
| `typescript` | `~5.7.0` | Language — strict mode, no exceptions |
| `nativewind` | `^4.1.0` | Tailwind CSS for React Native |
| `tailwindcss` | `^3.4.0` | NativeWind peer dep (v3, not v4) |
| `zustand` | `^5.0.0` | Global state (active session, settings, exercise cache) |
| `react-native-mmkv` | `^3.0.0` | Fast encrypted on-device persistence |
| `@shopify/flash-list` | `^1.7.0` | All lists — never FlatList |
| `react-native-reanimated` | `~3.16.0` | All animations — never core Animated |
| `react-native-gesture-handler` | `~2.20.0` | Gestures, drag-to-reorder, swipe |
| `@gorhom/bottom-sheet` | `^5.0.0` | Bottom sheets (portal-based) |
| `expo-haptics` | `~14.0.0` | Haptic feedback on completions, PRs |
| `expo-notifications` | `~0.29.0` | Rest timer notification when backgrounded |
| `expo-image` | `~2.0.0` | Cached GIF/image rendering |
| `victory-native` | `^41.0.0` | Progress charts (Skia-based) |
| `@shopify/react-native-skia` | `^1.5.0` | Victory Native peer dep |
| `react-native-safe-area-context` | `4.12.x` | Safe area insets |
| `@expo-google-fonts/dm-sans` | `*` | Primary UI font |
| `@expo-google-fonts/dm-mono` | `*` | Tabular numeric displays |
| `date-fns` | `^4.0.0` | Date formatting only — no moment.js |
| `uuid` | `^11.0.0` | Stable IDs for all entities |
| `zod` | `^3.24.0` | Validation at repository boundaries |
| `expo-document-picker` | `~13.0.0` | JSON import for data restore |
| `expo-sharing` | `~13.0.0` | JSON export |
| `expo-image-picker` | `~16.0.0` | Custom exercise photo/video |

**Phase 2 only (do not install until needed):**
| Package | Purpose |
|---------|---------|
| `@supabase/supabase-js` | Database + Auth + Storage |
| `react-native-url-polyfill` | Supabase peer dep |

---

## Folder Structure — Non-Negotiable

**Feature-based only. Never group by type (components/, hooks/, utils/ at root level).**

```
setforge/
├── app/                          # Expo Router pages — routing ONLY, no logic
│   ├── _layout.tsx               # Root layout: ThemeProvider, GestureHandler, SafeArea
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Tab bar config
│   │   ├── index.tsx             # Home tab → renders features/home/screens/HomeScreen
│   │   ├── workout.tsx           # Workout tab
│   │   ├── progress.tsx          # Progress tab
│   │   ├── library.tsx           # Library tab
│   │   └── settings.tsx          # Settings tab
│   ├── workout/
│   │   ├── active.tsx            # Full-screen active workout (no tab bar)
│   │   └── summary.tsx           # Post-workout summary
│   ├── routine/
│   │   ├── new.tsx
│   │   ├── [id].tsx              # Edit routine
│   │   └── ai-import.tsx
│   └── exercise/
│       └── [id].tsx              # Exercise detail
│
├── features/                     # All business logic — organized by domain
│   ├── workout/
│   │   ├── components/           # Workout-specific components only
│   │   ├── hooks/                # useActiveSession, useRestTimer, etc.
│   │   ├── repository/
│   │   │   ├── WorkoutRepository.ts        # Interface (abstract)
│   │   │   └── MmkvWorkoutRepository.ts    # Phase 1 implementation
│   │   ├── store/
│   │   │   └── activeSessionStore.ts       # Zustand slice
│   │   └── types.ts
│   ├── routine/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── repository/
│   │   │   ├── RoutineRepository.ts
│   │   │   └── MmkvRoutineRepository.ts
│   │   └── types.ts
│   ├── progress/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── repository/
│   │       ├── ProgressRepository.ts
│   │       └── MmkvProgressRepository.ts
│   ├── library/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── repository/
│   │   │   ├── ExerciseRepository.ts
│   │   │   └── MmkvExerciseRepository.ts
│   │   └── types.ts
│   ├── body/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── repository/
│   │       ├── BodyRepository.ts
│   │       └── MmkvBodyRepository.ts
│   └── settings/
│       ├── components/
│       ├── hooks/
│       └── repository/
│           ├── SettingsRepository.ts
│           └── MmkvSettingsRepository.ts
│
├── shared/                       # Truly shared code (used by 2+ features)
│   ├── components/               # Reusable presentational components
│   │   ├── ui/                   # Primitives: Button, Card, Badge, Input, etc.
│   │   └── layout/               # Screen, SafeScreen, etc.
│   ├── hooks/                    # useDebounce, useAppState, etc.
│   ├── utils/                    # Pure functions: formatWeight, formatDuration, etc.
│   ├── types/                    # Shared TypeScript interfaces (see DATA_MODEL.md)
│   └── design/
│       ├── tokens.ts             # All color/spacing/type values — source of truth
│       └── theme.ts              # ThemeContext + useTheme hook
│
├── data/
│   └── exercises.json            # Generated by scripts/fetchExercises.ts
│
├── scripts/
│   └── fetchExercises.ts         # Build-time exercise data pipeline
│
├── supabase/
│   └── migrations/               # SQL migration files (phase 2)
│
├── assets/
│   ├── fonts/                    # Fallback font files
│   └── images/                   # App icons, splash screens
│
└── docs/                         # Architecture and design documentation
    ├── ARCHITECTURE.md
    ├── DESIGN_SYSTEM.md
    ├── FEATURES.md
    ├── DATA_MODEL.md
    └── EXERCISE_DATA.md
```

---

## Coding Rules — Non-Negotiable

Break any of these and the code must be refactored immediately.

### 1. Repository Pattern — Mandatory

**Never call MMKV, AsyncStorage, fetch, or Supabase directly from a component or hook.** Every data operation goes through a repository function.

```typescript
// ✅ CORRECT
const { data: sessions, isLoading } = useWorkoutSessions(); // hook calls repository
// Inside the hook:
const sessions = await workoutRepository.getSessions();

// ❌ WRONG — calling storage directly from a hook or component
const sessionsJson = storage.getString('wt_sessions');
const sessions = JSON.parse(sessionsJson ?? '[]');
```

Each feature's `repository/` folder has:
- `FooRepository.ts` — TypeScript interface only (no implementation)
- `MmkvFooRepository.ts` — Phase 1 MMKV implementation
- (Phase 2) `SupabaseFooRepository.ts` — Drop-in replacement

Dependency injection: repositories are instantiated once in `app/_layout.tsx` and passed via a `RepositoryContext`. Hooks receive the repository via this context, never importing the implementation directly.

### 2. Design Tokens — Mandatory

**No hardcoded hex codes, RGB values, pixel sizes, or font sizes anywhere in any component.** Ever.

```typescript
// ✅ CORRECT
<View className="bg-surface-card p-lg rounded-xl">
  <Text className="text-label-primary font-sans-medium text-base">...</Text>
</View>

// ❌ WRONG
<View style={{ backgroundColor: '#18181F', padding: 16, borderRadius: 12 }}>
  <Text style={{ color: '#F4F4F8', fontSize: 15 }}>...</Text>
</View>
```

The only exception: Reanimated `useAnimatedStyle` with truly dynamic values (e.g., `transform: [{ translateX: offset.value }]`).

### 3. Component Purity — Mandatory

**Every component is either presentational OR a container. Never both.**

- **Presentational:** Receives all data via props. No hooks that fetch data. Can use `useState` for local UI state only.
- **Container:** Calls hooks (which call repositories). Passes data down to presentational components. Renders no meaningful markup itself — one container → one presentational tree.

```typescript
// ✅ CORRECT
// Container
function SetRowContainer({ setId }: { setId: string }) {
  const set = useSet(setId);   // hook → repository
  return <SetRow set={set} onComplete={...} />;
}

// Presentational
function SetRow({ set, onComplete }: SetRowProps) {
  return <Animated.View>...</Animated.View>;  // pure display
}

// ❌ WRONG — god component
function SetRow({ setId }: { setId: string }) {
  const set = useSet(setId);          // fetches data
  return <Animated.View>...</Animated.View>;  // AND renders
}
```

### 4. No Inline Styles Except Dynamic Values

```typescript
// ✅ CORRECT — dynamic animated value
const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: scale.value }],
  opacity: opacity.value,
}));

// ✅ CORRECT — NativeWind class
<View className="bg-surface-card rounded-xl p-lg" />

// ❌ WRONG — static inline style
<View style={{ backgroundColor: tokens.colors.surface.card, borderRadius: 12 }} />
```

### 5. FlashList for All Lists

**Never use `FlatList` or `ScrollView` to render a list of items.**

```typescript
// ✅ CORRECT
import { FlashList } from '@shopify/flash-list';
<FlashList data={exercises} renderItem={renderExercise} estimatedItemSize={72} />

// ❌ WRONG
<FlatList data={exercises} renderItem={renderExercise} />
<ScrollView>{exercises.map(ex => <ExerciseRow key={ex.id} ex={ex} />)}</ScrollView>
```

### 6. Reanimated for All Animations

**Never import `Animated` from `react-native`.** All animations use Reanimated 3.

```typescript
// ✅ CORRECT
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

// ❌ WRONG
import { Animated } from 'react-native';
```

### 7. TypeScript Strict Mode — No Escapes

- `any` is never acceptable. Model unknown shapes properly with `unknown` + Zod parsing.
- `// @ts-ignore` and `// @ts-expect-error` are never acceptable.
- Non-null assertions (`!`) are only acceptable when you have proven the value is non-null in the same file.
- All async functions return typed promises.

### 8. No useEffect for Data Fetching

```typescript
// ✅ CORRECT — custom hook with loading/error/success states
function useWorkoutSessions() {
  const [state, setState] = useState<AsyncState<WorkoutSession[]>>({ status: 'idle' });
  const repo = useWorkoutRepository();

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const sessions = await repo.getSessions();
      setState({ status: 'success', data: sessions });
    } catch (error) {
      setState({ status: 'error', error });
    }
  }, [repo]);

  return { ...state, refetch: load };
}

// ❌ WRONG
useEffect(() => {
  repo.getSessions().then(setSessions);
}, []);
```

### 9. Explicit Async States — Always Three States

Every async operation must handle loading, error, and success — no exceptions.

```typescript
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };
```

### 10. Error Boundaries on Every Screen

Every screen route in `app/` must be wrapped in an `ErrorBoundary`. The `app/_layout.tsx` has a root fallback; each screen adds its own for granular recovery.

### 11. Timer Logic — Integer Counter, Not Date Arithmetic

```typescript
// ✅ CORRECT — running integer, survives background/resume
const elapsedSeconds = useSharedValue(0);
// Increment every second via setInterval, persist to store

// ❌ WRONG — breaks when app is backgrounded
const elapsed = Date.now() - startTime;
```

### 12. Portals for Modals and Bottom Sheets

**Never render a modal inside a transformed container.** Always use `@gorhom/bottom-sheet` (which is portal-based) for bottom sheets. For modals, use Expo Router's modal presentation or a dedicated portal.

### 13. Navigation Guard on Forms

Any screen with unsaved edits must intercept back navigation and show a "Discard changes?" confirmation. Use `usePreventRemove` from `@react-navigation/native`.

### 14. File Size Limit — 300 Lines

If a component file exceeds 300 lines, split it. One responsibility per file. Common splits:
- Extract sub-components to their own files
- Extract hooks to `hooks/`
- Extract constants to a co-located `constants.ts`

### 15. Media URLs — Build-Time or Supabase Only

**Never make runtime API calls to resolve media URLs.** Exercise GIF URLs are either:
- Hardcoded from the CSV script output (phase 1)
- Stored in Supabase Storage (phase 2)

### 16. Bottom Sheet Backdrop Policy — iOS Blur, Android Overlay

Backdrop visuals are intentionally platform-specific:

- **iOS:** Use `expo-blur` for real frosted blur.
- **Android:** Use a dark semi-transparent overlay (`rgba(0,0,0,0.6)`) instead of blur.

Rationale: Android blur behind portal-based bottom sheets is not reliable and may cause render-thread instability on some devices/GPUs. The dark overlay is the stable, product-approved behavior for Android.

---

## Lessons Learned from the PWA Version

These are real mistakes made in the previous React/TypeScript web PWA. Do not repeat them.

| Mistake | Root Cause | Rule |
|---------|------------|------|
| Colors broke in dark mode | Hardcoded hex values everywhere | Rule 2: Design tokens only |
| Storage logic in 30+ components | No repository pattern | Rule 1: Repository pattern |
| Modals clipped inside transformed containers | No portal system | Rule 12: Always use portals |
| Timer broke on background/resume | `Date.now() - startTime` arithmetic | Rule 11: Integer counter |
| GIF loading with runtime API calls | No build-time resolution | Rule 15: Build-time URLs |
| Users lost routine edits on back navigation | No navigation guard | Rule 13: Navigation guard |
| Component files grew to 800+ lines | No size discipline | Rule 14: 300-line limit |
| Inconsistent spacing and typography | No token system | Rule 2: Design tokens |
| Type errors masked with `any` | No TypeScript discipline | Rule 7: No `any` |

---

## State Management — Where State Lives

| State | Location | Why |
|-------|----------|-----|
| Active workout session (in-progress) | Zustand `activeSessionStore` | Cross-component, survives navigation |
| Exercise library cache | Zustand `exerciseCacheStore` | Shared across tabs, rarely changes |
| App settings (theme, unit, etc.) | Zustand `settingsStore` (hydrated from MMKV) | Needed instantly by many components |
| All persisted data (sessions, routines, body) | MMKV via repositories | Source of truth for phase 1 |
| UI state (modal open, input value, tab index) | `useState` in the component | Local, transient |
| Rest timer countdown | Zustand `restTimerStore` | Needs to persist navigation within workout |

---

## MMKV Storage Keys — Never Rename

| Key | Type | Content |
|-----|------|---------|
| `sf_routines` | `RoutineTemplate[]` | All routine templates |
| `sf_sessions` | `WorkoutSession[]` | Completed session history |
| `sf_active_session` | `ActiveSessionState \| null` | In-progress workout (crash recovery) |
| `sf_settings` | `AppSettings` | User preferences |
| `sf_body_weight` | `BodyWeightEntry[]` | Body weight log |
| `sf_custom_exercises` | `Exercise[]` | User-created exercises |
| `sf_exercises_cache` | `{ data: Exercise[], cachedAt: number }` | Phase 2 Supabase cache |

---

## Git Rules

- Commit after every completed feature or fix. Do not batch multiple features into one commit.
- Commit message format: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`
- **Never commit broken code.** Run the build before committing.
- Branch names: `feat/exercise-swap-modal`, `fix/rest-timer-background`, etc.

---

## Build Verification

After every non-trivial change:

```bash
npx expo export --platform ios    # Must complete with 0 errors
npx tsc --noEmit                  # Must complete with 0 errors
```

Target: TypeScript strict, 0 errors, 0 `any` types.

---

## Adding New Features — Checklist

1. **New data shape?** → Update `shared/types/` first
2. **New persisted data?** → Add repository interface + MMKV implementation + MMKV key (document here)
3. **New shared logic?** → Add to `shared/utils/` or `shared/hooks/`
4. **New route?** → Add to `app/` following Expo Router conventions
5. **New dependency?** → Ask the user before adding it
6. **Tailwind dynamic classes?** → Pre-declare in a static map (Tailwind scanner is static)
7. **New exercise coaching note?** → Update `docs/EXERCISE_DATA.md`
8. **Verify build** → `npx tsc --noEmit` must pass
