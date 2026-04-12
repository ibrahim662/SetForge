# SetForge Architecture Audit

Date: 12 avril 2026

This document describes the codebase as it actually exists today. It is intentionally descriptive rather than aspirational.

## Executive Summary

SetForge is no longer just an Expo managed app with thin route files. The current repository is a hybrid Expo prebuild app with committed native folders, custom config plugins, a custom Android foreground service bridge, global initialization logic inside the root router layout, and a mostly feature-based React Native architecture built around Zustand, MMKV repositories, and Expo Router.

The architecture is directionally strong in a few areas:

- Repository interfaces exist for all persisted business domains.
- Zustand state is scoped by feature and mostly well-bounded.
- Expo Router is used consistently for top-level navigation.
- Reanimated is the dominant animation system.
- FlashList is present for the largest data-heavy lists.

The architecture also diverges from the contract in [CLAUDE.md](CLAUDE.md) in several meaningful ways:

- The app layer is not routing-only. [app/_layout.tsx](app/_layout.tsx) contains app bootstrap, repository wiring, foreground-service startup recovery, push-notification handling, OTA update UI, and a global exercise detail sheet.
- The feature-based structure is real, but incomplete and uneven. Some features have only screens, some have no repository-facing screens of their own, and a few shared directories now contain feature-specific UI.
- MMKV access is not fully isolated to repositories. At least one hook and one service write directly to storage.
- The presentational/container split is inconsistent. Several screens and sheets combine data orchestration, persistence, navigation, media picking, and rendering.
- Multiple large files exceed the 300-line rule by a wide margin.
- The repo contains stale native/plugin code that no longer reflects runtime behavior.
- Several installed packages are clearly direct-runtime dependencies, but a few look unused or only indirectly required.

## Actual Repository Shape

### High-level structure

```text
app/
  _layout.tsx
  +not-found.tsx
  (tabs)/
    _layout.tsx
    index.tsx
    workout.tsx
    progress.tsx
    library.tsx
    settings.tsx
  exercise/
    [id].tsx
  routine/
    new.tsx
    [id].tsx
    ai-import.tsx
  workout/
    active.tsx
    summary.tsx

features/
  body/
    hooks/
    repository/
  home/
    screens/
  library/
    components/
    hooks/
    repository/
    screens/
    store/
  progress/
    components/
    hooks/
    repository/
    screens/
  routine/
    hooks/
    repository/
    screens/
    store/
  settings/
    hooks/
    repository/
    screens/
    store/
  workout/
    components/
    hooks/
    repository/
    screens/
    services/
    store/

shared/
  components/
    layout/
    ui/
    ExerciseDetailSheet/
  context/
  design/
  hooks/
  i18n/
  services/
  storage/
  types/
  utils/

plugins/
  withNativeBlurView/
  withWorkoutForegroundService/

android/
ios/
data/
docs/
scripts/
src/
```

### What lives where

- [app](app) contains Expo Router route files and layouts, but the root layout is also the application bootstrapper and a major orchestration layer.
- [features](features) contains most business logic and most screens.
- [shared](shared) contains reusable UI, theme/tokens, MMKV wrapper, i18n, utilities, and repository context.
- [plugins](plugins) contains Expo config plugins plus native Kotlin source templates that are copied into Android during prebuild.
- [android](android) and [ios](ios) are committed generated native folders, so the repo is operating as a prebuilt Expo app rather than a pure managed-only app.
- [data](data) contains bundled exercise data and a default routine seed.
- [src/data](src/data) exists but is empty.

### Deviations from the planned structure in CLAUDE.md

1. The repo has a [features/home](features/home) feature that is not part of the original folder contract.
2. [shared/services](shared/services) exists even though the original structure did not list a shared services layer.
3. [plugins](plugins) is now a first-class part of the architecture.
4. [android](android) and [ios](ios) are committed and actively modified, which means the project is no longer operating like a purely managed Expo app.
5. [src/data](src/data) is an empty leftover directory while bundled data actually lives in [data](data).
6. Some features do not have the full expected substructure:
   - [features/body](features/body) has hooks and repository only.
   - [features/home](features/home) has screens only.
   - [features/progress](features/progress) has no store.
   - [features/settings](features/settings) has no components folder.
7. [shared/components/ExerciseDetailSheet](shared/components/ExerciseDetailSheet) is not truly shared across unrelated domains; it is effectively feature UI living under shared.

## App Layer and Navigation

### Expo Router structure in practice

Route files are mostly thin wrappers that render feature screens:

- [app/(tabs)/index.tsx](app/(tabs)/index.tsx) renders HomeScreen
- [app/(tabs)/workout.tsx](app/(tabs)/workout.tsx) renders WorkoutScreen
- [app/(tabs)/progress.tsx](app/(tabs)/progress.tsx) renders ProgressScreen
- [app/(tabs)/library.tsx](app/(tabs)/library.tsx) renders LibraryScreen
- [app/(tabs)/settings.tsx](app/(tabs)/settings.tsx) renders SettingsScreen
- [app/exercise/[id].tsx](app/exercise/[id].tsx) wraps ExerciseDetailScreen in an ErrorBoundary
- [app/workout/active.tsx](app/workout/active.tsx) and [app/workout/summary.tsx](app/workout/summary.tsx) wrap workout-specific full-screen flows

The route hierarchy is:

```text
Stack (root)
  (tabs)
    Tabs
      index
      workout
      progress
      library
      settings
  workout/active
  workout/summary
  routine/new
  routine/[id]
  routine/ai-import
  exercise/[id]
```

The root stack is configured in [app/_layout.tsx](app/_layout.tsx). The tabs are configured in [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx), which implements a custom tab bar instead of only declarative screen config.

### What the root layout actually does

[app/_layout.tsx](app/_layout.tsx) is the single biggest architectural concentration point in the app. It does all of the following:

- creates repository singletons for workout, routine, exercise, body, settings, and progress
- provides those repositories through [shared/context/RepositoryContext.tsx](shared/context/RepositoryContext.tsx)
- loads fonts and translations
- loads settings from MMKV and hydrates the settings store
- loads bundled exercise JSON and primes the exercise repository cache
- loads routines, seeds a default routine when none exist, and prefetches GIFs
- restores any active workout session from storage into Zustand
- registers notification handlers and foreground-service recovery hooks
- handles OTA update checks and renders a modal update prompt
- mounts a global [shared/components/ExerciseDetailSheet/index.tsx](shared/components/ExerciseDetailSheet/index.tsx)
- owns the root Stack navigator and screen presentation config

This is a major deviation from the stated rule that route files should contain routing only.

### Navigation patterns actually in use

There are currently three navigation/detail patterns for exercises:

1. Global detail bottom sheet via Zustand store
   - [shared/components/ExerciseDetailSheet/index.tsx](shared/components/ExerciseDetailSheet/index.tsx)
   - mounted globally in [app/_layout.tsx](app/_layout.tsx)
   - opened via [features/library/store/exerciseDetailStore.ts](features/library/store/exerciseDetailStore.ts)
   - still used by [features/library/screens/LibraryScreen.tsx](features/library/screens/LibraryScreen.tsx)

2. Route-based exercise detail screen
   - [app/exercise/[id].tsx](app/exercise/[id].tsx)
   - [features/library/screens/ExerciseDetailScreen.tsx](features/library/screens/ExerciseDetailScreen.tsx)

3. Direct route push from progress
   - [features/progress/components/ExercisesTab.tsx](features/progress/components/ExercisesTab.tsx) now pushes to the route instead of opening the global sheet

That means exercise detail UX is currently mixed rather than unified.

### Navigation guards

Navigation guards are implemented in the two main risky edit flows:

- [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx) uses `usePreventRemove` to guard abandoning an active workout.
- [features/routine/screens/RoutineEditorScreen.tsx](features/routine/screens/RoutineEditorScreen.tsx) uses `usePreventRemove` to guard unsaved routine edits.

Those guards are real and aligned with the intended product behavior.

## State Management Audit

### Zustand stores that actually exist

| Store | File | Owns | Notes |
| --- | --- | --- | --- |
| activeSessionStore | [features/workout/store/activeSessionStore.ts](features/workout/store/activeSessionStore.ts) | In-progress session, exercises, set mutations, elapsed time, notes, reorder state | Large mutating store; central to workout flow |
| restTimerStore | [features/workout/store/restTimerStore.ts](features/workout/store/restTimerStore.ts) | Rest timer countdown, expansion state, triggering exercise | Driven by `useRestTimer`; coordinated with native service/live activity |
| settingsStore | [features/settings/store/settingsStore.ts](features/settings/store/settingsStore.ts) | Theme, units, language, haptics, notifications permission, Claude API key | Hydrated at app startup from repository |
| routineStore | [features/routine/store/routineStore.ts](features/routine/store/routineStore.ts) | Active routine list | Simple list cache |
| exerciseCacheStore | [features/library/store/exerciseCacheStore.ts](features/library/store/exerciseCacheStore.ts) | All exercises loaded into memory | Used by library and add-exercise search |
| exerciseDetailStore | [features/library/store/exerciseDetailStore.ts](features/library/store/exerciseDetailStore.ts) | Globally selected exercise ID for bottom sheet | UI-only store that exists because of the global sheet pattern |

### Ownership and interactions

- `settingsStore` is globally consumed across routing, theme, workout, and progress.
- `activeSessionStore` and `restTimerStore` are separate but tightly coupled through [features/workout/hooks/useActiveSession.ts](features/workout/hooks/useActiveSession.ts), [features/workout/hooks/useRestTimer.ts](features/workout/hooks/useRestTimer.ts), and the foreground-service bridge.
- `routineStore` and `exerciseCacheStore` are effectively caches primed by startup in [app/_layout.tsx](app/_layout.tsx) and refreshed by feature hooks.
- `exerciseDetailStore` only exists because exercise details are partly managed as a global sheet rather than purely via routing.

### Observed strengths

- Stores are feature-scoped instead of being one global monolith.
- Most write-heavy mutation logic for active workout state is centralized in one place.
- Store APIs are typed and explicit.

### Observed issues

1. [features/workout/store/activeSessionStore.ts](features/workout/store/activeSessionStore.ts) is 265 lines and contains a large amount of mutation logic, logging, and business rules. It is a store plus a domain reducer plus part of the workout state machine.
2. The store still contains development logging inside mutations.
3. `exerciseDetailStore` persists a navigation/UI concern that is no longer used consistently across the app.

## Data Layer Audit

### Repository pattern coverage

All six persisted domains have repository interfaces plus MMKV implementations:

- [features/workout/repository/WorkoutRepository.ts](features/workout/repository/WorkoutRepository.ts)
- [features/workout/repository/MmkvWorkoutRepository.ts](features/workout/repository/MmkvWorkoutRepository.ts)
- [features/routine/repository/RoutineRepository.ts](features/routine/repository/RoutineRepository.ts)
- [features/routine/repository/MmkvRoutineRepository.ts](features/routine/repository/MmkvRoutineRepository.ts)
- [features/library/repository/ExerciseRepository.ts](features/library/repository/ExerciseRepository.ts)
- [features/library/repository/MmkvExerciseRepository.ts](features/library/repository/MmkvExerciseRepository.ts)
- [features/body/repository/BodyRepository.ts](features/body/repository/BodyRepository.ts)
- [features/body/repository/MmkvBodyRepository.ts](features/body/repository/MmkvBodyRepository.ts)
- [features/settings/repository/SettingsRepository.ts](features/settings/repository/SettingsRepository.ts)
- [features/settings/repository/MmkvSettingsRepository.ts](features/settings/repository/MmkvSettingsRepository.ts)
- [features/progress/repository/ProgressRepository.ts](features/progress/repository/ProgressRepository.ts)
- [features/progress/repository/MmkvProgressRepository.ts](features/progress/repository/MmkvProgressRepository.ts)

Repositories are injected through [shared/context/RepositoryContext.tsx](shared/context/RepositoryContext.tsx), and that part of the architecture is real.

### Where the repository pattern is clean

The following areas are generally repository-driven and consistent:

- workout session persistence
- routine CRUD
- exercise library and custom exercise persistence
- body-weight persistence
- settings persistence
- progress read model

### Where storage still leaks outside repositories

There are real rule violations here.

1. [features/routine/hooks/useRoutineEditor.ts](features/routine/hooks/useRoutineEditor.ts)
   - Directly reads and writes MMKV draft state via `storage` and `STORAGE_KEYS.ROUTINE_DRAFT`
   - This bypasses the routine repository entirely
   - It is functionally understandable, but it still violates the repository-only rule

2. [features/workout/services/workoutForegroundService.ts](features/workout/services/workoutForegroundService.ts)
   - Directly uses MMKV to persist one-time battery prompt state
   - This is not routed through settings or workout repository
   - It mixes service bridge responsibilities with local persistence

### Additional data-layer observations

- [shared/storage/mmkv.ts](shared/storage/mmkv.ts) includes an in-memory fallback when MMKV native bindings are unavailable. That is pragmatic, but it means runtime behavior differs materially between Expo Go and development builds.
- Settings import/export lives in [features/settings/repository/MmkvSettingsRepository.ts](features/settings/repository/MmkvSettingsRepository.ts), which is the correct layer.
- However, the Settings UI does not complete the workflow:
  - [features/settings/screens/SettingsScreen.tsx](features/settings/screens/SettingsScreen.tsx) calls `exportData()` and then only shows an alert; it does not share or save the returned JSON.
  - The import flow picks a document but does not read the file contents or call `importData(json)`.
- This means the repository supports import/export, but the UI flow is incomplete.

## Component Architecture Audit

### Where the architecture is healthy

A good amount of reusable UI is memoized and fairly focused:

- [shared/components/ui/Button.tsx](shared/components/ui/Button.tsx)
- [shared/components/ui/AnimatedPressable.tsx](shared/components/ui/AnimatedPressable.tsx)
- [features/workout/components/SetRow.tsx](features/workout/components/SetRow.tsx)
- [features/workout/components/WorkoutHeader.tsx](features/workout/components/WorkoutHeader.tsx)
- [features/progress/components/PRsTab.tsx](features/progress/components/PRsTab.tsx)
- [features/library/components/ExerciseRow.tsx](features/library/components/ExerciseRow.tsx)

### Where components/screens are doing too much

#### 1. [app/_layout.tsx](app/_layout.tsx)

Not a route-only file. It combines:

- repository composition
- app initialization
- navigation logic
- update-check orchestration
- notification routing
- global UI mounting
- modal rendering

This file is effectively a root application coordinator, not only a layout.

#### 2. [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx)

540 lines. It combines:

- route param parsing
- navigation guards
- battery prompt scheduling
- drag-and-drop reorder mode
- list rendering
- bottom sheet orchestration
- haptic triggers
- PR banner state
- local view state
- workout interaction callbacks

It is a screen-container plus substantial presentation plus interaction shell.

#### 3. [features/routine/screens/RoutineEditorScreen.tsx](features/routine/screens/RoutineEditorScreen.tsx)

759 lines. It is the most obvious single-file concentration point in the repo.

It combines:

- draft editing
- search/filter UI
- routine mutation logic
- exercise template rendering
- modal/sheet rendering
- navigation guard handling
- large amounts of local UI state

#### 4. [features/home/screens/HomeScreen.tsx](features/home/screens/HomeScreen.tsx)

656 lines. It combines:

- multiple feature hooks
- refresh orchestration
- suggestion logic
- recent session views
- routine cards
- context sheet state
- delete flow state

#### 5. [features/workout/components/ExerciseCard.tsx](features/workout/components/ExerciseCard.tsx)

512 lines. It is still memoized, but it holds a lot of business behavior for a component file:

- PR detection context
- set delete behavior
- mutation callbacks
- modal state
- inline styling decisions
- domain-specific rendering logic

#### 6. [features/library/screens/LibraryScreen.tsx](features/library/screens/LibraryScreen.tsx)

341 lines. It is not only a library screen. It also owns:

- custom exercise creation form
- media picking via image picker
- filter chips
- route/store navigation to details
- exercise persistence through the hook

#### 7. [features/workout/components/AddExerciseSheet.tsx](features/workout/components/AddExerciseSheet.tsx)

358 lines. It combines:

- searchable exercise browser
- custom exercise creator
- image picker
- cache refresh
- two tabs of UI
- imperative sheet lifecycle

### Presentational/container split in practice

The codebase is not using a strict container/presentational split.

What it actually uses is:

- screen-level components that often call hooks and render a lot of markup directly
- a reusable primitive layer in `shared/components/ui`
- some well-encapsulated presentational components in workout/progress/library
- several large mixed-concern screens and sheets

That means the architecture is componentized, but not consistently split into pure presentational trees plus thin data containers.

## Native Modules and Config Plugins

### Custom Android native module actually in use

#### Workout foreground service bridge

Source-of-truth plugin source:

- [plugins/withWorkoutForegroundService/index.ts](plugins/withWorkoutForegroundService/index.ts)
- [plugins/withWorkoutForegroundService/index.js](plugins/withWorkoutForegroundService/index.js)
- [plugins/withWorkoutForegroundService/WorkoutServiceModule.kt](plugins/withWorkoutForegroundService/WorkoutServiceModule.kt)
- [plugins/withWorkoutForegroundService/WorkoutServicePackage.kt](plugins/withWorkoutForegroundService/WorkoutServicePackage.kt)
- [plugins/withWorkoutForegroundService/WorkoutForegroundService.kt](plugins/withWorkoutForegroundService/WorkoutForegroundService.kt)

Generated/copied Android runtime files:

- [android/app/src/main/java/com/setforge/app/WorkoutServiceModule.kt](android/app/src/main/java/com/setforge/app/WorkoutServiceModule.kt)
- [android/app/src/main/java/com/setforge/app/WorkoutServicePackage.kt](android/app/src/main/java/com/setforge/app/WorkoutServicePackage.kt)
- [android/app/src/main/java/com/setforge/app/WorkoutForegroundService.kt](android/app/src/main/java/com/setforge/app/WorkoutForegroundService.kt)

JavaScript bridge consumer:

- [features/workout/services/workoutForegroundService.ts](features/workout/services/workoutForegroundService.ts)

Methods exposed from JS to Kotlin through `NativeModules.WorkoutService`:

- `startService(dayName, startTimeMs, completedSets, routineId, dayId)`
- `updateSets(completedSets)`
- `stopService()`
- `startRest(restEndsAtMs, exerciseName)`
- `stopRest()`

What the service actually does:

- maintains an Android foreground notification for an active workout
- owns a native 1-second tick loop
- handles native rest countdown updates
- vibrates at 3, 2, 1 seconds left
- plays a bell on rest completion
- survives task removal and process recovery better than JS-only logic

### iOS native code actually in repo

There is no custom Swift bridge module in the repository.

The iOS code present in the repo is mostly generated Expo/React Native integration code such as [ios/SetForge/AppDelegate.swift](ios/SetForge/AppDelegate.swift). The app uses `expo-live-activity`, but the native implementation for that package is external, not authored in this repository.

### Config plugins actually present

#### Active plugin

- [plugins/withWorkoutForegroundService/index.ts](plugins/withWorkoutForegroundService/index.ts)
- registered in [app.json](app.json)
- responsibilities:
  - adds Android permissions
  - injects permission-removal rules with `tools:node="remove"`
  - injects the workout foreground service into AndroidManifest
  - copies Kotlin files into Android source
  - copies `bell.wav` into Android raw resources
  - patches MainApplication to register `WorkoutServicePackage`

#### Stale plugin

- [plugins/withNativeBlurView/index.ts](plugins/withNativeBlurView/index.ts)
- [plugins/withNativeBlurView/index.js](plugins/withNativeBlurView/index.js)
- [plugins/withNativeBlurView/BlurViewManager.kt](plugins/withNativeBlurView/BlurViewManager.kt)

This plugin is not registered in [app.json](app.json). It is stale dead code from the previous Android blur approach.

### Native/plugin technical debt

1. Both plugins track `.ts` and compiled `.js` sources in git.
2. Expo executes the JavaScript plugin file, which means `index.ts` and `index.js` can drift.
3. [plugins/withWorkoutForegroundService/index.ts](plugins/withWorkoutForegroundService/index.ts) still contains outdated comments referencing BlurView and BlurViewManager even though `WorkoutServicePackage` now returns `emptyList()` for view managers.
4. Native source exists twice: under [plugins](plugins) as source templates and under [android/app/src/main/java/com/setforge/app](android/app/src/main/java/com/setforge/app) as generated copies. That duplication is operationally useful but a real maintenance risk.

## Technical Debt and Rule Deviations

### Direct violations of CLAUDE.md rules

#### Route files are not routing-only

- [app/_layout.tsx](app/_layout.tsx) is a major orchestration file, not a thin layout.
- [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx) includes a full custom tab bar implementation and styling logic.

#### Repository-only data access is not fully enforced

- [features/routine/hooks/useRoutineEditor.ts](features/routine/hooks/useRoutineEditor.ts)
- [features/workout/services/workoutForegroundService.ts](features/workout/services/workoutForegroundService.ts)

#### Design tokens are not enforced consistently

Hardcoded values still appear widely outside [shared/design/tokens.ts](shared/design/tokens.ts). Examples include:

- [app/_layout.tsx](app/_layout.tsx)
- [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx)
- [features/workout/components/SetRow.tsx](features/workout/components/SetRow.tsx)
- [features/workout/components/ExerciseCard.tsx](features/workout/components/ExerciseCard.tsx)
- [features/workout/components/AddExerciseSheet.tsx](features/workout/components/AddExerciseSheet.tsx)
- [features/workout/components/BatteryOptimizationSheet.tsx](features/workout/components/BatteryOptimizationSheet.tsx)
- [features/workout/components/FloatingRestPill.tsx](features/workout/components/FloatingRestPill.tsx)
- [features/workout/components/RestTimerSheet.tsx](features/workout/components/RestTimerSheet.tsx)
- [features/workout/components/NumpadSheet.tsx](features/workout/components/NumpadSheet.tsx)
- [features/workout/screens/SummaryScreen.tsx](features/workout/screens/SummaryScreen.tsx)
- [shared/components/AppSplash.tsx](shared/components/AppSplash.tsx)
- [shared/components/ExerciseDetailSheet/index.tsx](shared/components/ExerciseDetailSheet/index.tsx)
- [shared/components/ExerciseDetailSheet/PRsTab.tsx](shared/components/ExerciseDetailSheet/PRsTab.tsx)

This is not a minor exception set. It is a repeated pattern.

#### File size limit is routinely exceeded

Largest files in the codebase right now:

| File | Lines |
| --- | ---: |
| [features/routine/screens/RoutineEditorScreen.tsx](features/routine/screens/RoutineEditorScreen.tsx) | 759 |
| [features/home/screens/HomeScreen.tsx](features/home/screens/HomeScreen.tsx) | 656 |
| [scripts/fetchExercises.ts](scripts/fetchExercises.ts) | 614 |
| [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx) | 540 |
| [features/workout/components/ExerciseCard.tsx](features/workout/components/ExerciseCard.tsx) | 512 |
| [app/_layout.tsx](app/_layout.tsx) | 456 |
| [features/workout/hooks/useActiveSession.ts](features/workout/hooks/useActiveSession.ts) | 434 |
| [features/workout/hooks/useRestTimer.ts](features/workout/hooks/useRestTimer.ts) | 398 |
| [features/workout/screens/SummaryScreen.tsx](features/workout/screens/SummaryScreen.tsx) | 374 |
| [features/workout/components/AddExerciseSheet.tsx](features/workout/components/AddExerciseSheet.tsx) | 358 |
| [features/library/screens/LibraryScreen.tsx](features/library/screens/LibraryScreen.tsx) | 341 |
| [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx) | 335 |
| [features/workout/components/SetRow.tsx](features/workout/components/SetRow.tsx) | 312 |
| [features/settings/screens/SettingsScreen.tsx](features/settings/screens/SettingsScreen.tsx) | 304 |

This is one of the clearest places where the codebase has drifted from the declared architecture.

#### TypeScript strictness is mostly good, but not perfect

One explicit `any` exists in the production app code:

- [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx)

Specifically: `const [backAction, setBackAction] = useState<any>(null);`

There was no evidence of `@ts-ignore` or `@ts-expect-error` in the inspected source.

### Other notable debt

1. [plugins/withNativeBlurView](plugins/withNativeBlurView) is stale.
2. [src/data](src/data) is empty and looks abandoned.
3. Comments in the workout foreground-service plugin still mention BlurViewManager even though it is no longer registered.
4. Settings import/export UI is incomplete despite repository support.
5. Exercise detail presentation is split between global sheet state and route navigation.
6. Some stateful UI flows still rely heavily on imperative refs and large screen components rather than extracted flow coordinators.

## Dependencies Audit

Status meanings used below:

- Used directly: imported or clearly wired in app/runtime code inspected in this audit.
- Indirect/runtime: not directly imported in app code during this audit, but likely required by Expo, web, dev-client, or library runtime.
- Likely unused direct dependency: no direct source usage found and no obvious runtime need from current app behavior.

### Runtime dependencies

| Package | Intended role | Current status |
| --- | --- | --- |
| @expo-google-fonts/barlow-condensed | Condensed brand/display font | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| @expo-google-fonts/dm-mono | Monospace numeric font | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| @expo-google-fonts/dm-sans | Primary UI font | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| @gorhom/bottom-sheet | Bottom sheets and modal sheets | Used directly across workout, shared, home |
| @react-navigation/native | Navigation APIs and `usePreventRemove` | Used directly in workout screens and Expo Router integration |
| @shopify/flash-list | High-performance list rendering | Used directly in library/workout and other list-heavy areas |
| @shopify/react-native-skia | Chart peer dependency and chart overlays | Used directly in progress/history chart components |
| date-fns | Date formatting and helpers | Used directly in shared utils and screens |
| expo | Base Expo runtime | Core runtime dependency |
| expo-asset | Asset/plugin support | Registered in [app.json](app.json); no direct source import found |
| expo-audio | Bell/rest sound playback | Used directly in [features/workout/services/restSoundService.ts](features/workout/services/restSoundService.ts) |
| expo-blur | iOS blur and blur target wrapper | Used directly in layouts and shared blur components |
| expo-constants | Runtime environment detection | Used directly in [app/_layout.tsx](app/_layout.tsx), rest timer, live activity |
| expo-dev-client | Custom development client | Indirect/runtime for development builds; no direct source import found |
| expo-document-picker | File import picker | Used directly in [features/settings/screens/SettingsScreen.tsx](features/settings/screens/SettingsScreen.tsx) |
| expo-file-system | File I/O for backup export and import | Used directly in [features/settings/screens/SettingsScreen.tsx](features/settings/screens/SettingsScreen.tsx) |
| expo-font | Font loading plugin/runtime | Used indirectly through font loading stack and app config |
| expo-haptics | Haptic feedback | Used directly in workout, toast, and PR interactions |
| expo-image | Cached image rendering | Used directly in library and workout UI |
| expo-image-picker | Custom exercise media picking | Used directly in library and add-exercise flows |
| expo-linking | Expo linking helper | Likely unused direct dependency; routing currently uses Expo Router and React Native linking bridge in AppDelegate |
| expo-live-activity | iOS live activity integration | Used directly in [features/workout/services/liveActivityService.ts](features/workout/services/liveActivityService.ts) |
| expo-localization | Localization plugin/runtime | Plugin/config present; no direct source import found during audit |
| expo-notifications | Rest completion notifications and handlers | Used directly in app bootstrap, timer hook, and notification service |
| expo-router | File-based routing | Core navigation framework |
| expo-sharing | Share files/data through platform share sheet | Used directly in [features/workout/screens/SummaryScreen.tsx](features/workout/screens/SummaryScreen.tsx) (post-workout share) and settings backup export |
| expo-splash-screen | Splash lifecycle control | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| expo-status-bar | Status bar control | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| expo-system-ui | System UI colors/behavior | Indirect/runtime or possibly unused direct dependency; no direct source import found |
| expo-updates | OTA updates | Used directly in [app/_layout.tsx](app/_layout.tsx) |
| i18next | Translation engine | Used directly in [shared/i18n/index.ts](shared/i18n/index.ts) |
| nativewind | Tailwind-style RN class support | Core styling system used across app |
| react | React runtime | Core runtime dependency |
| react-dom | Web renderer | Indirect/runtime for Expo web; no direct app source import expected |
| react-i18next | React bindings for i18next | Used directly throughout screens/components |
| react-native | Native runtime | Core runtime dependency |
| react-native-draggable-flatlist | Reorderable workout exercise list | Used directly in [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx) |
| react-native-gesture-handler | Gestures and bottom sheets | Core runtime dependency; used through root providers and gesture components |
| react-native-mmkv | On-device persistence | Used directly in [shared/storage/mmkv.ts](shared/storage/mmkv.ts) |
| react-native-reanimated | Animation runtime | Used directly across UI and bottom sheet interactions |
| react-native-safe-area-context | Insets and providers | Used directly in layouts and screens |
| react-native-screens | Native screen primitives for navigation | Indirect/runtime dependency of navigation stack |
| react-native-svg | SVG icons and rings | Used directly in tab icons, rings, and burst animations |
| react-native-web | Web runtime | Indirect/runtime for Expo web |
| react-native-worklets | Worklets support package | Indirect/runtime; no direct source import found |
| tailwindcss | NativeWind compile-time dependency | Used indirectly by NativeWind build pipeline |
| typescript | Type checking and source language | Core build dependency present in runtime dependency list |
| uuid | Stable identifier generation | Removed — no direct source import; app uses [shared/utils/generateId.ts](shared/utils/generateId.ts) exclusively |
| victory-native | Charts | Used directly in progress/history/body chart components |
| zod | Boundary validation | Used directly in repository/type schemas |
| zustand | State management | Used directly for all app stores |

### Dev dependencies

| Package | Intended role | Current status |
| --- | --- | --- |
| @babel/core | Babel build tooling | Standard tooling dependency |
| @types/react | React type definitions | Standard tooling dependency |
| tsx | Script runner for TypeScript scripts | Used by [package.json](package.json) for `fetch-exercises` |

## Performance Audit

### List rendering

#### Positive findings

- FlashList is used in list-heavy areas.
- DraggableFlatList is used intentionally for workout reorder mode.
- BottomSheetFlatList is used where the bottom-sheet library provides optimized list behavior.
- No use of `FlatList` from React Native was found.

#### Rule violations and performance concerns

The codebase still uses many `ScrollView` plus mapped content patterns for item collections, which violates the stated “FlashList for all lists” rule and can become expensive as data grows.

Examples:

- [features/home/screens/HomeScreen.tsx](features/home/screens/HomeScreen.tsx)
- [features/progress/components/HistoryTab.tsx](features/progress/components/HistoryTab.tsx)
- [features/progress/components/ExercisesTab.tsx](features/progress/components/ExercisesTab.tsx)
- [features/progress/components/BodyTab.tsx](features/progress/components/BodyTab.tsx)
- [features/library/screens/LibraryScreen.tsx](features/library/screens/LibraryScreen.tsx)
- [features/library/screens/ExerciseDetailScreen.tsx](features/library/screens/ExerciseDetailScreen.tsx)
- [features/workout/screens/WorkoutScreen.tsx](features/workout/screens/WorkoutScreen.tsx)
- [features/workout/screens/SummaryScreen.tsx](features/workout/screens/SummaryScreen.tsx)
- [features/routine/screens/RoutineEditorScreen.tsx](features/routine/screens/RoutineEditorScreen.tsx)
- [features/settings/screens/SettingsScreen.tsx](features/settings/screens/SettingsScreen.tsx)

Some of these ScrollViews are harmless horizontal chip rows. Others are full-screen scroll containers rendering repeated cards/rows and should be treated as genuine deviations from the list strategy.

### Memoization

#### Good coverage

There is real and widespread `React.memo` usage in shared UI and workout components.

Examples:

- [shared/components/ui/Button.tsx](shared/components/ui/Button.tsx)
- [shared/components/ui/AnimatedPressable.tsx](shared/components/ui/AnimatedPressable.tsx)
- [features/workout/components/SetRow.tsx](features/workout/components/SetRow.tsx)
- [features/workout/components/ExerciseCard.tsx](features/workout/components/ExerciseCard.tsx)
- [features/progress/screens/ProgressScreen.tsx](features/progress/screens/ProgressScreen.tsx)

#### Remaining concerns

- Very large screens still recreate substantial local closures and mixed UI logic even when wrapped in `React.memo`.
- The biggest optimization opportunity is decomposition, not simply more memoization.

### Data fetching patterns

The codebase does not consistently follow “no useEffect for data fetching.”

The hooks themselves often expose `load()` or `loadAll()` functions, but screens still trigger those manually from `useEffect`.

Examples:

- [features/library/screens/LibraryScreen.tsx](features/library/screens/LibraryScreen.tsx) calls `load()` in `useEffect`
- [features/progress/screens/ProgressScreen.tsx](features/progress/screens/ProgressScreen.tsx) calls `loadAll()` and `bodyWeight.load()` in `useEffect`
- [features/home/screens/HomeScreen.tsx](features/home/screens/HomeScreen.tsx) calls `loadRoutines()`, `sessions.load()`, `checkForActiveSession()`, and `bodyWeight.load()` in `useEffect`
- [features/workout/screens/WorkoutScreen.tsx](features/workout/screens/WorkoutScreen.tsx) calls `loadRoutines()` and `sessions.load()` in `useEffect`

So the project has custom hooks for data access, but many screens still own the trigger timing directly.

### Animation thread usage

#### Positive findings

- No use of `Animated` from `react-native` was found.
- Reanimated is the primary animation system.
- Interactive components and shared animated primitives are built on Reanimated.

#### Caveats

- Some heavy screens still combine large React render trees with interactive animation surfaces. Even with UI-thread animations, the JS tree itself is large.
- The largest performance risk is not animation implementation; it is oversized screen composition plus ScrollView-based repeated content.

## Honest Summary of Current Architecture

The codebase is not a mess, but it is no longer the clean, rule-driven architecture described in [CLAUDE.md](CLAUDE.md).

What it actually is today:

- a feature-organized React Native app with strong domain boundaries in repositories and Zustand stores
- a prebuilt Expo app with committed native code and custom Android plugin infrastructure
- a routing setup where most leaf routes are thin, but the root app layout is a major coordinator
- a component system with solid reusable primitives, but many oversized mixed-concern screens
- a data layer that is mostly repository-based, with a few practical but real escape hatches
- a performance profile that is good around animation primitives and some large lists, but inconsistent around repeated ScrollView rendering
- a dependency set that is mostly justified, with a few likely stale or indirect packages still present

If the goal is future refactoring and contributor onboarding, the highest-leverage refactor targets are:

1. split [app/_layout.tsx](app/_layout.tsx) into bootstrap, navigation, and global overlays
2. break down [features/routine/screens/RoutineEditorScreen.tsx](features/routine/screens/RoutineEditorScreen.tsx), [features/home/screens/HomeScreen.tsx](features/home/screens/HomeScreen.tsx), and [features/workout/screens/ActiveWorkoutScreen.tsx](features/workout/screens/ActiveWorkoutScreen.tsx)
3. move draft persistence and battery-prompt persistence behind repositories
4. unify exercise detail navigation to one pattern
5. remove stale native blur plugin files and outdated comments
6. replace repeated ScrollView-based collections with FlashList where the content is truly list-shaped
7. eliminate hardcoded colors and inline visual constants outside token definitions
