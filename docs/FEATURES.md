# Features — SetForge

Product specification for every feature in the app. Written as behavior contracts — specific enough that a developer or AI can implement without asking clarifying questions.

---

## 1. Home Tab

**Purpose:** Quick access to the user's most relevant content. The screen a user sees between sets when checking what's next.

### Behavior
- Shows a **"Continue Workout"** banner if an active session is in progress. Tapping it returns to the active workout screen.
- Shows the **suggested next day** from the user's most-used routine, based on which day they did last (round-robin). Label: "Up Next: Push A".
- Shows the **last 3 completed sessions** as compact cards: routine name, day name, date, duration, total volume.
- Shows a **body weight widget** with today's weight (if logged) + 7-day trend arrow.
- If no routines exist: shows a single CTA card "Create your first routine" → navigates to routine/new.
- Pull-to-refresh updates the suggested next day.

---

## 2. Routine Management

### 2.1 Routine List (Workout Tab)
- Lists all routines as cards: name, number of days, last performed date.
- Long-press reveals: **Edit**, **Duplicate**, **Delete** actions (via a bottom sheet action menu).
- Delete shows a confirmation: "Delete [Name]? This won't delete past sessions."
- Tap on a day card to start a session.

### 2.2 Routine Builder (routine/new, routine/[id])

**Structure:** A routine has a name and multiple days. Each day has an ordered list of exercises.

**Behavior:**
- User enters routine name at the top.
- User taps "+ Add Day" to add a day (default name: "Day 1", "Day 2", etc. — user can rename).
- Within a day, user taps "+ Add Exercise" → opens `ExercisePickerSheet`.
- Each exercise row shows: name, muscle chip, target sets × reps badge, rest time, and a drag handle.
- **Drag-to-reorder:** Long-press drag handle to reorder exercises within a day. Uses Reanimated + gesture handler. IDs are stable UUIDs, never array index. Order field persists.
- Each exercise has an expand button that reveals: sets, reps range (min-max single field, e.g. "8-12"), default weight, rest seconds, and a coaching note field.
- **Auto-save draft:** Every change is saved to MMKV immediately (debounced 500ms). If user closes and reopens mid-edit, a "Restore draft?" banner appears.
- **Abandon guard:** If user taps back and there are unsaved changes vs. the last committed version, show "Discard changes?" confirmation.
- Save button commits the routine. Navigates back to Workout tab.

### 2.3 AI Import (routine/ai-import)

- Text area for pasting a routine description in natural language.
- "Import" button calls Claude API (`settings.claudeApiKey` from settings store).
- System prompt instructs Claude to output structured JSON matching `RoutineTemplate`.
- Loading state while waiting for response.
- Preview the parsed routine — user can review and edit before saving.
- Error state if API key is missing or Claude returns malformed JSON.
- The Claude API key is stored in `sf_settings` MMKV key. It is never sent anywhere except `api.anthropic.com`.

---

## 3. Active Workout Session

This is the most feature-rich and performance-critical screen.

### 3.1 Session Start
- User picks a routine day from Workout tab → navigates to `workout/active`.
- Navigation passes `{ routineId, dayId }`.
- On mount: check if `sf_active_session` exists for the same `{routineId, dayId}`. If yes, show "Restore previous session?" banner.
- Pre-fill sets from the last completed session for this day (weight + reps per exercise). Pre-filled values show with a **blue tint**. Label: "prev" badge on those rows.
- Use a stable boolean ref to prevent double-initialization (React StrictMode double-mount).

### 3.2 Session Header
- Routine name + day name.
- Live elapsed timer: format as `mm:ss` up to 59:59, then `h:mm:ss`. Uses an integer seconds counter (Zustand), incremented every second via `setInterval`. **Not** computed from `Date.now()`.
- The elapsed counter must continue accumulating when the app is backgrounded. Use `AppState` change events to detect foreground return and add the gap using `Date.now()` delta — but the stored state is still an integer counter.

### 3.3 Exercise Cards
Each exercise is a card containing:
- Exercise name, muscle chip.
- "How to" button → opens `ExerciseDetailSheet` (bottom sheet with GIF + coaching notes).
- **Swap** button → opens `ExerciseSwapSheet` to replace with a different exercise.
- **Skip** button (swipe left on the card) → marks exercise as skipped, moves to next.
- Set rows (see 3.4).
- "+ Add Set" button at the bottom of the card.
- Drag handle to reorder **exercises during the session** — this reorder also **updates the routine template permanently**. The user is reordering their program, not just this session.

### 3.4 Set Rows
Each row contains:
- Set number (1, 2, 3...).
- Weight input (numeric, DM Mono, large touch target, decimal-pad keyboard). Shows in user's preferred unit (kg/lbs).
- Reps input (numeric, same styling).
- Checkmark button (complete set).
- Swipe-left to reveal a **Delete** action. Deletion shows a toast with **Undo** action for 3 seconds.

**Set states:**
- **Pending** (not started): default background (`bg-card`).
- **Pre-filled** (previous session data): subtle blue tint (`accent-primary-muted`), "prev" text badge.
- **Completed**: green tint (`semantic-success-muted`), checkmark becomes a filled circle.

**On checkmark tap:**
1. If rest timer is active: show toast "Rest timer running" with actions "Log Anyway" and "Skip Rest".
2. If rest timer is not active:
   - Mark set as completed.
   - Check for PR: compare `weight × max_reps` vs `getPersonalRecord(exerciseId)`. If PR, show gold "PR" badge on the row + `Haptics.impactAsync('heavy')`.
   - Start rest timer automatically (with default rest seconds from the routine or settings).
3. Weight/reps values on completion are saved to the active session store.

**PR detection:** `isPR = weight * reps > (personalRecord?.weightKg ?? 0) * (personalRecord?.reps ?? 0)`

### 3.5 Pinned Notes
Each exercise has an optional coaching note field accessible via a "Note" button. Notes persist across sessions (stored in the exercise template). Shown as a yellow-tinted collapsible under the exercise name.

### 3.6 Rest Timer

**Visual states:**
1. **Collapsed pill** (default after rest starts): shows remaining time in a small pill anchored above the tab bar or as a floating header pill. Tapping expands to full view.
2. **Expanded sheet** (on tap or completion): large circular progress ring, remaining time in center, ±10 second buttons, "Skip" button.

**Behavior:**
- Integer countdown (not date arithmetic).
- On completion: `Haptics.notificationAsync('success')`, ring fills, bell animation. Pill persists showing "0:00" for 2 seconds then auto-dismisses.
- When app is backgrounded with timer active: schedule a local notification via `expo-notifications` for the completion time. Cancel notification when timer is dismissed or app returns to foreground.
- Timer survives navigation within the workout (stored in Zustand `restTimerStore`).

### 3.7 Finish Workout
- "Finish" button at the bottom of the exercises list.
- Only enabled if at least 1 set has been completed.
- Confirmation: "End workout? You've completed X sets." — Yes / Cancel.
- On confirm:
  1. Compute total volume (sum of weight × reps for all completed sets, in kg).
  2. Check and record PRs for all completed exercises.
  3. Save `WorkoutSession` via repository.
  4. Clear `sf_active_session`.
  5. Navigate to `workout/summary` with session data.

### 3.8 Abandon Workout
- If user navigates back (swipe or hardware back) and at least 1 set has been completed, intercept with "Abandon workout?" modal.
- Options: "Keep Training" (dismiss) or "Abandon" (destructive — clears active session, navigates to Workout tab).
- If no sets have been completed, navigate back without confirmation.

### 3.9 Crash Recovery
- Every 30 seconds, the active session state is written to `sf_active_session` via repository.
- On next app launch, if `sf_active_session` is non-null, show "You have an unfinished workout from [time ago]" banner on Home tab. Tap to restore.

---

## 4. Post-Workout Summary

Shown immediately after finishing. Navigation: `workout/summary`.

### Content
- **Duration** (formatted as "X min Y sec" or "X hrs Y min").
- **Total Volume** in user's unit. Delta vs. last session for this day: "+12 kg (+8%)" in green, or "-5 kg (-3%)" in red.
- **PRs Set**: list of exercises where a new PR was set this session.
- **Exercise breakdown**: accordion list of each exercise with sets × weight × reps.
- **Share** button: generates a summary text and opens system share sheet.
- "Done" button → navigates back to Home tab (clearing the workout stack).

---

## 5. Progress Tab

### 5.1 Workout History
- Chronological list (FlashList) of all completed sessions.
- Each session card: date, routine name, duration, volume.
- Tap session → expansion or detail screen showing per-exercise breakdown.

### 5.2 Per-Exercise Charts
- Searchable exercise selector (filtered to exercises the user has actually logged).
- Two chart tabs: **Max Weight** (line chart, 1RM estimated if multiple reps) and **Volume** (bar chart, KG per session).
- Date range selector: 1M / 3M / 6M / 1Y / All.
- Charts built with Victory Native (Skia-based).

### 5.3 PR Board
- Grid of exercise cards showing current personal record: weight × reps, and the date it was set.
- Sorted by muscle group.

### 5.4 Body Weight
- Line chart of body weight entries + 7-day rolling average trend line.
- Input field to log today's weight (pinned at bottom).
- Shows BMI and trend delta ("↑ 0.3 kg this week").

---

## 6. Exercise Library

### 6.1 Browse
- Full-screen searchable list (FlashList) of all exercises.
- Each row: 48×48 GIF thumbnail (with initials placeholder fallback), exercise name, muscle chip, equipment label.
- Filter bar: horizontal scrollable pill row for muscle group (chips auto-colored by muscle token). Equipment type filter as a separate picker.
- "Custom" filter toggle shows only user-created exercises.

### 6.2 Exercise Detail Sheet
- Triggered by tapping an exercise row.
- Opens as a bottom sheet (portal-based).
- GIF display via `expo-image` (full-width 4:3, `contentFit: 'contain'`, cached automatically).
- Exercise name, muscle group chip, equipment label.
- Coaching notes (expandable if long).
- "Add to Routine" button if on Library tab (shortcut to routine picker).

### 6.3 Custom Exercise Creation
- Accessible via FAB on Library tab.
- Fields: name (required), muscle group (picker), equipment (picker), coaching notes.
- Optional media: photo or video upload via `expo-image-picker`. Stored as local file URI in phase 1 (not base64 — base64 in MMKV is inefficient for large media). In phase 2, upload to Supabase Storage.
- Saved to `sf_custom_exercises` via repository.

---

## 7. Settings

| Setting | Type | Default | Storage |
|---------|------|---------|---------|
| Weight unit | `kg` / `lbs` | `kg` | `sf_settings` |
| Default rest timer | seconds | `90` | `sf_settings` |
| Theme | `light` / `dark` / `system` | `system` | `sf_settings` |
| Haptic feedback | boolean | `true` | `sf_settings` |
| Claude API key | string | `''` | `sf_settings` |

**Data export:** Tapping "Export Data" writes a JSON file (all MMKV collections) and opens the system share sheet via `expo-sharing`.

**Data import:** Tapping "Import Data" opens `expo-document-picker` for a `.json` file. Validates structure with Zod before overwriting. Shows "Are you sure? This will replace all existing data." confirmation.

**Clear all data:** Confirmation: "This cannot be undone." Clears all MMKV keys in the `sf_*` namespace.

---

## 8. Weight Unit Handling

- **Always store in kilograms.** The unit preference only affects display.
- `shared/utils/formatWeight.ts` handles the conversion:
  ```typescript
  function formatWeight(kg: number, unit: 'kg' | 'lbs'): string {
    if (unit === 'lbs') return `${(kg * 2.20462).toFixed(1)} lbs`;
    return `${kg} kg`;
  }
  function kgFromInput(value: number, unit: 'kg' | 'lbs'): number {
    if (unit === 'lbs') return value / 2.20462;
    return value;
  }
  ```
- Input fields show the value converted to the user's unit. On save, convert back to kg.

---

## 9. Edge Cases and Non-Obvious Requirements

| Scenario | Required Behavior |
|----------|-------------------|
| User logs 0-rep set | Disallow — checkmark button disabled if reps field is 0 or empty |
| User logs 0-weight set | Allow (bodyweight exercises) |
| Two PRs in one session | Both are recorded; PR board shows only the highest for each exercise |
| Timer fires while phone is locked | Notification appears on lock screen, sound + vibration |
| User changes weight unit mid-session | All values re-display correctly; stored values are unaffected (always kg) |
| User tries to start a session with no exercises in the day | Show error toast: "Add exercises to this day first" |
| App crashes during active workout | Recovery via `sf_active_session` on next launch |
| Exercise in session was deleted from library | Session still uses the denormalized name/muscleGroup stored at session start |
| Routine has 0 exercises | Cannot be started; show "Add exercises to use this routine" |
| Pull-to-refresh on progress tab | Re-queries all sessions from repository |
| User has 1000+ sessions | FlashList handles this; charts load only queried range |
