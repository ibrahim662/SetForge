# Bug Fix: Pre-fill Applying First Exercise Data to All Exercises

## Symptom

When starting a workout session after a previously completed one, every exercise in the routine was pre-filled with the same weight and reps — those of the **first** exercise only.

## Root Causes

Two separate bugs combined to cause this behaviour.

---

### Bug 1 — `exerciseId: ''` in the default routine (primary cause)

**File:** `data/defaultRoutine.ts`

The `makeExercise` helper hardcoded `exerciseId: ''` for every exercise in the default Push/Pull/Legs routine:

```ts
// BEFORE — every exercise had an empty exerciseId
function makeExercise(exerciseName, muscleGroup, ...) {
  return {
    id: generateId(),
    exerciseId: '',   // ← always empty string
    ...
  };
}
```

When `startSession` tried to match the current routine's exercises to the previous session's logged exercises using:

```ts
const lastEx = lastSession?.exercises.find(
  (le) => le.exerciseId === et.exerciseId,
);
```

Since every `ExerciseTemplate.exerciseId` was `''`, and every `LoggedExercise.exerciseId` was also `''` (copied from the template at session creation), the `find()` always returned the **first** element in the logged exercises array — regardless of which exercise was being matched.

**Fix:** Added the real `exerciseId` (sourced from `exercises.json`) as an explicit parameter to `makeExercise`, and provided the correct ID for every exercise in all 6 days:

```ts
// AFTER
function makeExercise(exerciseName, exerciseId, muscleGroup, ...) {
  return {
    id: generateId(),
    exerciseId,   // ← real ID from exercises.json
    ...
  };
}

// Example usage
makeExercise('Barbell Bench Press', '0025', 'Chest', 4, 6, 10, 180, 0),
makeExercise('Incline Dumbbell Press', '1283', 'Chest', 3, 8, 12, 120, 1),
// ...
```

---

### Bug 2 — Single set value broadcast to all set slots (secondary cause)

**File:** `features/workout/hooks/useActiveSession.ts`

Even with correct `exerciseId` matching, the pre-fill logic took only `sets[0]` from the previous session and stamped that single weight/rep value on **every** set slot for that exercise:

```ts
// BEFORE — one value applied to every slot
const lastSet = lastEx?.sets[0];
const prefillWeight = lastSet?.weightKg ?? et.defaultWeightKg ?? 0;
const prefillReps   = lastSet?.reps     ?? et.repsMin;

const initialSets = Array.from({ length: et.sets }, () => ({
  weightKg: prefillWeight,   // same value repeated
  reps: prefillReps,          // same value repeated
  ...
}));
```

**Fix:** Each set slot now reads from the corresponding index in the previous session, falling back to 0/0 (not template defaults) when no prior set exists for that index:

```ts
// AFTER — each slot gets its own previous value
const initialSets = Array.from({ length: et.sets }, (_, i) => {
  const prevSet = lastEx?.sets[i];
  return {
    weightKg: prevSet?.weightKg ?? 0,
    reps:     prevSet?.reps     ?? 0,
    ...
  };
});
```

---

## How the Bugs Were Found

Debug logs were added to `startSession` printing:
- The matched `lastSession` and its exercises
- For each current exercise: its `exerciseId` and whether a match was found
- For each set slot: the resolved weight × reps

The logs immediately revealed `exerciseId=` (empty string) on every exercise, confirming that `find()` could never perform a meaningful lookup.

---

## Files Changed

| File | Change |
|------|--------|
| `data/defaultRoutine.ts` | Added `exerciseId` parameter to `makeExercise`; supplied the correct ID (from `exercises.json`) for all 36 exercises across 6 days |
| `features/workout/hooks/useActiveSession.ts` | Pre-fill each set slot by index (`sets[i]`) instead of broadcasting `sets[0]` to every slot |
