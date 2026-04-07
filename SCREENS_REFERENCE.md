# SCREENS_REFERENCE.md — SetForge UX Specification

> **Purpose:** Exhaustive behavioral and visual specification of every screen in the source PWA (workout-track). Use this document to build an identical experience in React Native / Expo (SetForge). Every decision — spacing, animation timing, gesture threshold, empty state — is documented here.

---

## Table of Contents

1. [Design System Reference](#1-design-system-reference)
2. [Navigation Shell](#2-navigation-shell)
3. [Home Tab](#3-home-tab)
4. [Workout Tab](#4-workout-tab)
5. [Active Workout Screen](#5-active-workout-screen)
6. [Rest Timer](#6-rest-timer)
7. [Exercise Info Modal](#7-exercise-info-modal)
8. [Exercise Swap Modal](#8-exercise-swap-modal)
9. [Post-Workout Summary](#9-post-workout-summary)
10. [Progress Tab](#10-progress-tab)
11. [Library Tab](#11-library-tab)
12. [Routine Editor](#12-routine-editor)
13. [AI Import](#13-ai-import)
14. [Settings Screen](#14-settings-screen)

---

## 1. Design System Reference

### 1.1 Color Tokens

Two themes: **dark** (default) and **light**. In dark mode, `dark` class is set on `<html>`.

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `base` | `#fafafa` | `#09090b` | Page backgrounds |
| `surface` | `#ffffff` | `#18181b` | Cards, header bars |
| `elevated` | `#f4f4f5` | `#27272a` | Inputs, secondary buttons |
| `inset` | `#e4e4e7` | `#3f3f46` | Input fields within cards |
| `primary` | `#09090b` | `#fafafa` | Primary text |
| `secondary` | `#52525b` | `#a1a1aa` | Body text, labels |
| `tertiary` | `#a1a1aa` | `#71717a` | Hints, timestamps |
| `inverted` | `#fafafa` | `#09090b` | Text on accent/filled buttons |
| `line` | `#e4e4e7` | `#27272a` | Card borders |
| `line-strong` | `#d4d4d8` | `#3f3f46` | Dashed borders, dividers |
| `accent` | `#ea580c` | `#f97316` | Primary CTA brand orange |
| `accent-muted` | `rgba(234,88,12,0.08)` | `rgba(249,115,22,0.12)` | Tinted backgrounds |
| `accent-fg` | `#c2410c` | `#fb923c` | Accent text on surface |
| `success` | `#16a34a` | `#22c55e` | Completed sets, saves |
| `success-muted` | `rgba(22,163,74,0.08)` | `rgba(34,197,94,0.12)` | Completed row tint |
| `danger` | `#dc2626` | `#ef4444` | Delete, abandon, errors |
| `danger-muted` | `rgba(220,38,38,0.06)` | `rgba(239,68,68,0.10)` | Danger zone bg |
| `warning` | `#d97706` | `#eab308` | PRs, amber notes |
| `warning-muted` | `rgba(217,119,6,0.08)` | `rgba(234,179,8,0.10)` | Pinned note tint |
| `info` | `#2563eb` | `#3b82f6` | Pre-filled (prev) data |
| `info-muted` | `rgba(37,99,235,0.08)` | `rgba(59,130,246,0.12)` | Pre-filled input tint |

### 1.2 Typography

- **Font family:** System default — `-apple-system, BlinkMacSystemFont, SF Pro Text, Segoe UI, Roboto, sans-serif`
- **Letter spacing:** `-0.011em` on body
- **Anti-aliasing:** `-webkit-font-smoothing: antialiased`
- **Monospace/numeric class (`num`):** `ui-monospace, SF Mono, Menlo` with `font-variant-numeric: tabular-nums` and `letter-spacing: -0.02em` — applied to timer displays, weight values, rep counts

### 1.3 Interaction Animations

| Class | Effect | Timing |
|-------|--------|--------|
| `tap-scale` | Active: `scale(0.97)` | `0.1s cubic-bezier(0.4,0,0.2,1)` |
| `tap-bounce` | Active: `scale(0.92)` | `0.2s cubic-bezier(0.34,1.56,0.64,1)` (spring) |

### 1.4 Screen Transition Animations

| Class | Trigger | Keyframes | Duration |
|-------|---------|-----------|----------|
| `fade-in` | Same tab re-enter | `opacity 0→1` | 0.2s |
| `slide-in-right` | Navigating to higher-index tab | `translateX(20%)→0, opacity 0→1` | 0.3s |
| `slide-in-left` | Navigating to lower-index tab | `translateX(-20%)→0, opacity 0→1` | 0.3s |
| `slide-up` | Bottom sheets, modals | `translateY(100%)→0` | 0.4s spring `cubic-bezier(0.34,1.56,0.64,1)` |
| `pop-in` | PR badge appearing | `scale(0.5)→1.08→1, opacity 0→1` | 0.3s spring |

### 1.5 Muscle Group Color Map

Used throughout the app for exercise chips, card left borders.

| Muscle | `bg` | `text` | `border` |
|--------|------|--------|----------|
| Chest | `bg-red-600/20` | `text-red-300` | `border-red-500` |
| Back | `bg-blue-600/20` | `text-blue-300` | `border-blue-500` |
| Legs | `bg-green-600/20` | `text-green-300` | `border-green-500` |
| Shoulders | `bg-yellow-600/20` | `text-yellow-300` | `border-yellow-500` |
| Arms | `bg-purple-600/20` | `text-purple-300` | `border-purple-500` |
| Core / Abs | `bg-orange-600/20` | `text-orange-300` | `border-orange-500` |
| Other | `bg-zinc-600/20` | `text-zinc-300` | `border-zinc-500` |

### 1.6 Rep-Range Badge Colors

The "reps badge" on exercise cards uses zone-based coloring based on the target rep range midpoint.

| Reps midpoint | Color |
|---------------|-------|
| ≤ 5 | `bg-red-600/20 text-red-300` (strength) |
| 6–11 | `bg-orange-600/20 text-orange-300` (hypertrophy) |
| 12–19 | `bg-yellow-600/20 text-yellow-300` (volume) |
| ≥ 20 | `bg-green-600/20 text-green-300` (endurance) |

### 1.7 Routine Card Colors (Gradient Map)

Nine gradient options for routine cards: `indigo`, `blue`, `purple`, `green`, `red`, `orange`, `pink`, `teal`, `cyan`. Each renders as `bg-linear-to-br from-{color}-600 to-{color}-700`.

---

## 2. Navigation Shell

### 2.1 Bottom Tab Bar

**Position:** fixed at the bottom, spans full width. Background: `surface`. Top border: 1px `line`. Bottom padding: `env(safe-area-inset-bottom)` (handles iOS home bar).

**Tabs (left to right):**
1. **Home** — house icon, path `/`
2. **Workout** — lightning bolt icon, path `/workout`
3. **Progress** — bar chart icon, path `/progress`
4. **Library** — open book icon, path `/library`
5. **Settings** — gear icon, path `/settings`

**Tab button specs:**
- Width: `min-w-[64px]`, height: `min-h-[48px]`
- Layout: column flexbox, centered
- Icon: 24×24, SVG stroke-based
  - Active: `strokeWidth={2.5}`, color `accent-fg`
  - Inactive: `strokeWidth={1.5}`, color `tertiary`
- Label: `text-[10px] font-medium`, 2px margin top

**Tap interaction:** `tap-scale` class (scales to 0.97 on press).

**Transition behavior:** Navigating right (increasing tab index) plays `slide-in-right`; navigating left plays `slide-in-left`; re-selecting the active tab plays `fade-in`. Tab index order: Home=0, Workout=1, Progress=2, Library=3, Settings=4.

### 2.2 Full-Screen Routes

The routes `/workout/active`, `/workout/summary`, `/settings`, `/routine/new`, `/routine/edit/:id`, `/routine/import` render outside the tab bar layout. They have their own header bar.

---

## 3. Home Tab

**Route:** `/`  
**Background:** `base`  
**Entry animation:** `fade-in`

### 3.1 Header

Top of the page, no sticky/fixed behavior. 16px horizontal padding.
- Primary: "Workout Tracker" — `text-2xl font-extrabold tracking-tight`, color `primary`
- Subtitle: "Your routines" — `text-sm`, color `tertiary`

No settings button in the header — settings are accessed via the tab bar.

### 3.2 Status Banners

Three banners can appear in this order below the header, each with `mb-6`:

#### A. Draft Recovery Banner

Visible when: `routineDraft` is non-null in context (a routine was started but not saved).

Appearance:
- Background: `accent-muted` (`rgba(234,88,12,0.08)`)
- Border: `border-accent/20`
- `rounded-2xl p-4`
- Label: "Unfinished routine" — `text-xs text-accent-fg uppercase tracking-wider font-medium mb-1`
- Routine name: `text-sm text-primary font-medium`
- Two side-by-side buttons (`flex gap-2 mt-3`):
  - **Resume** — `bg-accent text-inverted px-4 py-2 rounded-xl text-sm font-medium` — navigates to `/routine/new`
  - **Discard** — `bg-elevated text-secondary px-4 py-2 rounded-xl text-sm font-medium` — clears draft

#### B. Active Session Banner

Visible when: `activeSession` is non-null (a workout is in progress, persisted to storage on crash).

Appearance:
- Background: `success-muted`
- Border: `border-success/20`
- `rounded-2xl p-4`
- Row: animated pulse dot (2.5×2.5 rounded-full `bg-success animate-pulse`) + "Workout in progress" label (`text-xs text-success uppercase tracking-wider font-medium`)
- Day name: `text-sm text-primary`
- Sets count: "X sets completed" — `text-xs text-secondary mt-0.5`
- **Continue Workout** button — `bg-success text-inverted px-4 py-2 rounded-xl text-sm font-medium mt-3` — navigates to `/workout/active` with `{ routineId, dayId }` from theactive session

#### C. Suggestion Card

Visible when: at least one routine exists. Computes "next suggested day" from session history using a round-robin algorithm across routine days.

Appearance:
- Background: `surface`
- Border: `border-line`
- `rounded-2xl p-4`
- Label: "Today's suggestion" — `text-xs text-tertiary uppercase tracking-wider mb-1`
- Text content:
  - If no sessions yet: "Start with {first day name} from {routine name}"
  - Otherwise: "Next up: {suggested day name} from {routine name}"
- **Start Workout** button — `bg-accent text-inverted px-4 py-2 rounded-xl text-sm font-medium mt-3` — navigates to `/workout` with `{ routineId, dayIndex }`

### 3.3 Routine Grid

2-column grid, `gap-3`. Renders all routines.

**Each card:**
- Container: `tap-scale relative bg-linear-to-br {gradient} rounded-2xl p-4 cursor-pointer select-none min-h-[120px] flex flex-col justify-between`
- Gradient chosen from the `colorMap` based on `routine.color`
- Top section: routine name (`font-bold text-sm leading-tight text-white`) + days count (`text-white/60 text-xs mt-1`)
- Bottom: "last performed" text — `text-white/50 text-[10px] mt-2`
  - Values: "Never" / "Today" / "Yesterday" / "{N} days ago" — computed by comparing `sessions.finishedAt` against current date

**Tap behavior:** Tapping a card navigates to `/workout` with `{ routineId }`.

**Tap is blocked if a context menu is currently open.**

### 3.4 Long-Press Context Menu

**Trigger:** Holding down on a routine card for 500ms (timer started on `touchstart`/`mousedown`).

**Reveals a floating context menu** at the touch coordinates:
- Position: `fixed`, `z-50`
- Left: `Math.min(touchX, window.innerWidth - 180)` — clamped to prevent overflow
- Top: `touchY`
- Background: `surface`, `rounded-xl border border-line py-1 min-w-[160px]`
- Shadow: `0 10px 25px rgba(0,0,0,0.15)`
- Entry animation: `fade-in`

Three menu items (each `px-4 py-3 text-sm`, with a leading 16×16 SVG icon):
1. **Edit** (pencil icon) — text `primary` — navigates to `/routine/edit/{id}`
2. **Duplicate** (copy icon) — text `primary` — calls `duplicateRoutine(id)` immediately (no confirmation)
3. **Delete** (trash icon) — text `danger` — opens delete confirmation sheet (does not delete immediately)

**Dismissal:** Tapping anywhere outside the menu closes it (document click listener).

### 3.5 Delete Confirmation Sheet

**Trigger:** Tapping "Delete" in the context menu.

**Renders via portal** (appended to `document.body`), `z-[70]`.

Overlay: `fixed inset-0 bg-black/50` — tapping the overlay cancels/closes.

Bottom sheet:
- `bg-surface rounded-t-3xl p-6 space-y-3`
- Entry animation: `slideUp 0.25s cubic-bezier(0.34,1.56,0.64,1)`
- Title: "Delete "{routine name}"?" — `text-base font-bold text-primary`
- Body: "This will permanently remove the routine and cannot be undone." — `text-sm text-secondary`
- Two buttons (`flex gap-3 pt-1`):
  - **Cancel** — `flex-1 py-3 rounded-xl bg-elevated text-secondary font-medium text-sm` — closes sheet
  - **Delete** — `flex-1 py-3 rounded-xl bg-danger text-inverted font-semibold text-sm` — calls `deleteRoutine(id)`, closes sheet

### 3.6 FAB (Floating Action Button)

**Position:** `fixed bottom-[88px] right-[20px] z-[60]`  
(88px from bottom = approximately tab bar height + 8px clearance)

**Appearance:**
- `w-14 h-14 bg-accent rounded-full`
- Icon: 28×28 `+` (plus), `text-inverted`, `strokeWidth={2.5}`
- Shadow: `0 4px 14px rgba(0,0,0,0.25)`
- Interaction: `tap-bounce` class (spring scale to 0.92)

**Action:** Navigates to `/routine/new`.

**Renders via portal** (appended to `document.body`) to appear above all content.

### 3.7 Empty State

When no routines exist: the grid is simply empty. The suggestion card does not appear. The FAB is always visible. No explicit empty-state message is shown on this tab.

---

## 4. Workout Tab

**Route:** `/workout`  
**Background:** `base`  
**Entry animation:** `fade-in`

### 4.1 Empty State

When no routines exist:
- Vertically and horizontally centered (`flex flex-col items-center justify-center h-full text-center`)
- Text: "No routines yet" — `text-tertiary text-lg`
- **Create Routine** button — `bg-accent px-6 py-3 rounded-xl text-sm font-medium text-inverted mt-4` — navigates to `/routine/new`

### 4.2 Header

"Select Workout" — `text-xl font-extrabold tracking-tight mb-4`

### 4.3 Routine Selector Chips

Visible only when more than one routine exists.

Horizontal scroll container (`flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1`).

Each chip:
- `tap-scale flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap`
- **Selected:** `bg-accent text-inverted`
- **Unselected:** `bg-elevated text-secondary`

Selecting a chip immediately updates the displayed day cards below.

The tab can be navigated to with `location.state = { routineId, dayIndex }` from other screens (e.g., the suggestion card on Home), which pre-selects the right routine chip.

### 4.4 Day Cards

Vertical list (`space-y-3`) of all days in the selected routine.

**Each card:**
- Container: `bg-surface rounded-2xl p-4 border border-line`
- Header row (`flex items-center justify-between mb-3`):
  - Left side:
    - "Day N" label — `text-xs text-tertiary uppercase tracking-wider`
    - Day name — `font-bold text-base text-primary`
    - Focus subtitle — `text-xs text-secondary` (e.g., "Chest, Triceps")
  - Right side: **Start** button — `tap-scale bg-accent text-inverted px-5 py-2.5 rounded-xl text-sm font-semibold min-h-[44px]`

**Exercise preview list** (below header):
- `space-y-1`
- Each item: `flex items-center gap-2 text-xs text-secondary`
  - Bullet: 4×4 rounded-full dot, color `tertiary`
  - Exercise name
  - `·` separator (color `tertiary`)
  - Sets × reps: e.g. "3×8–12" (if repsMin ≠ repsMax) or "3×10" (if equal), color `tertiary`

**Start button action:** Navigates to `/workout/active` with `{ routineId: routine.id, dayId: day.id }`.

---

## 5. Active Workout Screen

**Route:** `/workout/active`  
**Requires navigation state:** `{ routineId: string; dayId: string }`  
**Full-screen** — no tab bar. Background: `base`.

This is the most complex screen. It manages the entire in-gym workout session.

### 5.1 Session Initialization

On mount, the screen initializes exactly once (guarded by an `initialized.current` ref to prevent double-init in React Strict Mode):

1. **Check for crash recovery:** If `activeSession` in context matches `{ routineId, dayId }`, restore that session's exercises (weights, reps, completed states) exactly as saved.
2. **Otherwise, fresh start:** Load exercises from the matching routine day template. For each exercise, pre-populate sets with data from the last recorded session for this routine+day (the "prefill" feature):
   - Each pre-populated set gets a `prefilled: true` flag.
   - Pre-filled sets render with a blue tint and a "prev" badge.
3. Each exercise gets a stable `_dragId: uuid()` for drag-and-drop reordering.
4. Elapsed timer starts from 0 (or from `returnElapsed` if navigating back from the summary screen).

When navigating **back** from the summary screen, the screen restores the session using `location.state.returnElapsed` for the timer.

### 5.2 Header Bar

**Container:** `bg-surface border-b border-line` — fixed at top, does not scroll.

Layout: `flex items-center justify-between px-4 py-3`

**Left:** chevron-left button — `tap-scale` — triggers abandon guard (see §5.9)

**Center:** Day name — `font-bold text-base text-primary truncate` (flex-1, mx-2)

**Right side (two elements):**
- Elapsed timer — `text-xs text-secondary num` — format: `M:SS` (e.g. "1:07"). Updates every second via `setInterval`.
- **Finish** button:
  - When `completedSets > 0`: `bg-success text-inverted px-4 py-2 rounded-xl text-sm font-semibold` — shows "Finish N/M" where N=completedSets, M=totalSets
  - When `completedSets === 0`: `bg-elevated text-secondary px-4 py-2 rounded-xl text-sm font-semibold` (disabled-looking, but still tappable — no sets logged warning)
  - Action: saves state and navigates to `/workout/summary`

### 5.3 Scrollable Exercise List

Below the header. Scrollable, `pb-32` bottom padding to clear the rest timer pill.

Each exercise renders as a **SortableExerciseCard** (dnd-kit sortable item).

### 5.4 Exercise Card

**Container:**
- `bg-surface rounded-2xl border-l-4 {muscleColor.border} border border-line overflow-hidden mb-3`
- When `ex.skipped === true`: additional `opacity-50`

**Drag handle:**
- 6-dot grid icon (3 rows × 2 dots)
- Position: top-left of the card header
- `touch-none cursor-grab active:cursor-grabbing text-tertiary p-3 pt-5`
- Activates after 8px of pointer movement (dnd-kit `activationConstraint: { distance: 8 }`)

**Exercise header row** (beside drag handle):
- Exercise name — `font-bold text-base`
- Info button (circle-i icon, `min-w-[44px] min-h-[44px]`) — opens ExerciseModal
- **Chips row** (below name, `flex items-center flex-wrap gap-1.5 mt-1`):
  - Muscle chip: `text-[10px] px-2 py-0.5 rounded-full {mc.bg} {mc.text}`
  - Equipment chip: `text-[10px] px-2 py-0.5 rounded-full bg-elevated text-secondary`
  - Reps range badge: `text-[10px] px-2 py-0.5 rounded-full {zone bg} {zone text}` — e.g. "8–12 reps"
  - If `ex.skipped`: amber badge "Skipped" — `text-[10px] px-2 py-0.5 rounded-full bg-warning-muted text-warning`

### 5.5 Pinned Note Display

When `ex.notesPinned === true` AND `ex.notes` is non-empty, an amber block appears **above the sets table** inside the card:

```
┌─────────────────────────────────────────────┐
│ 📌 {note text}                               │
└─────────────────────────────────────────────┘
```

- Container: `mx-4 mb-2 p-2 bg-warning-muted border border-warning/20 rounded-lg`
- Content: 📌 emoji + `text-xs text-warning`

### 5.6 Set Grid

**Column layout:** `grid-cols-[32px_1fr_1fr_48px]` (4 columns)

**Column header row:**
- "Set" / "Weight" / "Reps" / checkmark icon — `text-[10px] text-tertiary text-center py-1`

**Each set row:**

Row background:
- Completed: `bg-green-900/10`
- Pre-filled + not completed: `bg-blue-900/10`
- Default: transparent

**Col 1 — Set Number:**
- Set number: `text-sm text-secondary font-medium text-center`
- If `set.prefilled === true` AND not completed: "prev" badge below the number — `text-[8px] text-info block text-center`

**Col 2 — Weight:**
- Minus button (`−`): `w-8 h-[52px] rounded-lg bg-elevated text-secondary text-lg font-light` — decrements weight by 2.5
- Input field: `h-[52px] w-full text-center text-sm font-semibold rounded-lg outline-none`
  - Pre-filled + not completed: `bg-info-muted text-info`
  - Completed: `bg-elevated text-success`
  - Default: `bg-elevated text-primary`
- Plus button (`+`): same as minus — increments by 2.5
- **Long pressing** `−`/`+` is NOT supported — single taps only

**Col 3 — Reps:**
- Same layout as weight column
- `−`/`+` increment by 1
- Input colors same as weight

**Col 4 — Checkmark:**
- Button: `w-10 h-10 rounded-xl`
  - Incomplete: `bg-elevated text-tertiary`
  - Completed: `bg-success text-inverted` — shows checkmark SVG
  - PR set: instead of checkmark icon, shows "PR" text — `font-extrabold text-inverted` — with `pop-in` animation on first appearance

**Tapping checkmark (incomplete → complete):**
- If rest timer is currently active: does NOT complete the set immediately. Instead shows a toast: "Still resting — log anyway?" with two action buttons: "Stop timer" and "Log anyway"
- If rest timer is NOT active: marks set as completed, starts rest timer

**Tapping checkmark (complete → incomplete):** Immediately un-completes the set. Does NOT start/stop rest timer.

**PR detection rule:** `set.weight > pr.weight || (set.weight === pr.weight && set.reps > pr.reps)`

### 5.7 Swipe-to-Delete Set Row

Sets can be deleted by swiping left. The implementation uses touch gesture tracking on each row.

**Constants:**
- `MAX_SWIPE = 80` px — maximum left reveal
- `REVEAL_THRESHOLD = 60` px — if release beyond this, snaps to revealed; otherwise snaps to 0

**Behavior:**
1. Touch/drag starts: tracks horizontal delta via `onTouchMove`
2. Limits translation to `[-MAX_SWIPE, 0]` (only leftward)
3. On release:
   - If offset < `-REVEAL_THRESHOLD`: snaps to `-80px` (trash revealed, 80px wide `bg-danger` area on the right)
   - If offset ≥ `-REVEAL_THRESHOLD`: snaps back to 0 (trash hidden)
4. **Tap the trash button** to confirm deletion (never auto-deletes on swipe release)
5. After deletion: shows undo toast for 3000ms with "Undo" action that re-inserts the set

Transition: spring snap with `transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1)` on release only.

### 5.8 Set Action Buttons (Below Sets)

Row of three small buttons below each exercise's set table:

`flex gap-2 px-4 pb-3`

Each button: `text-[11px] text-secondary px-3 py-1.5 rounded-lg bg-elevated tap-scale`

1. **Add Set** — appends a new set (copies last set's weight/reps, marks as not completed, not prefilled)
2. **Copy↓** — copies the last completed set's weight and reps down to all subsequent uncompleted sets in this exercise

Wait — looking at code more carefully: the three buttons are **Skip**, **Swap**, and **Notes**. And separately there are "Add Set" and "Copy↓" buttons. Let me clarify the exact layout:

**Bottom action row (Skip / Swap / Notes):**
- Below the set grid area
- `flex gap-2 px-4 pb-2`
- Each: `text-[11px] text-secondary px-3 py-1.5 rounded-lg bg-elevated tap-scale`
- **Skip:** Toggles `ex.skipped`. When skipped, chips show amber "Skipped" badge and card dims to opacity-50.
- **Swap:** Opens ExerciseSwapModal (see §8). On selection: replaces the exercise template in the current session AND persists the swap to the routine template.
- **Notes:** Toggles inline notes panel expansion

**Add Set / Copy↓ row:**
- `flex gap-2 px-4 pb-3`
- **Add Set** (`+ Add Set`): text `accent-fg`, `text-xs`, `py-1.5 px-3 bg-elevated rounded-lg` — adds set
- **Copy↓** (`Copy ↓`): text `accent-fg`, `text-xs`, `py-1.5 px-3 bg-elevated rounded-lg` — copies last set's values downward

### 5.9 Notes Panel

Toggled by the "Notes" action button. Expands below the set table.

**Header row:** `flex items-center justify-between px-4 py-2`
- "NOTES" label — `text-[10px] text-tertiary uppercase tracking-wider`
- **Pin / Pinned** button — `📌 Pin` or `📌 Pinned`
  - When pinned: `bg-warning-muted text-warning` tint
  - When unpinned: `text-tertiary`
  - `text-xs px-3 py-1.5 rounded-lg tap-scale`
  - `animated` — pinned class adds amber background

**Textarea:** `h-16 w-full bg-elevated rounded-lg p-2 text-sm text-secondary outline-none resize-none mx-4 mb-2`

**On textarea blur:** If `notesPinned === true`, the note text is persisted back to the routine template (the `ExerciseTemplate.notes` field updated via `updateRoutine`).

**Coaching note:** Below the textarea, shows the template's original `notes` field (the coaching cue from the library) as `text-[10px] text-tertiary italic px-4` — acts as a reference while the user writes their own note.

### 5.10 Drag-to-Reorder Exercises

Uses dnd-kit `DndContext + SortableContext`. Each exercise card is a `useSortable` item identified by its `_dragId`.

- Sensor: `PointerSensor` with `activationConstraint: { distance: 8 }`
- Dragging card: `opacity-50`
- On drag end: reorders exercises in local state AND **persists the new order to the routine template via `updateRoutine()`** — so the order is saved permanently

### 5.11 Auto-Save

Every 30 seconds, a `setInterval` writes the current exercise state (without `_dragId` fields) to `activeSession` in context + localStorage. This enables crash recovery.

### 5.12 Abandon Guard

Tapping the back button (chevron in header) when `completedSets > 0` shows the **Abandon Sheet** instead of navigating away.

If `completedSets === 0`, navigates back directly without confirmation.

**Abandon Sheet:**
- Renders via portal, `z-[200]` (above rest timer at z-100)
- Overlay: `fixed inset-0 bg-black/60`
- Sheet: `bg-surface rounded-t-3xl p-6 space-y-3`
- Title: "Abandon Workout?" — `text-lg font-bold text-primary`
- Body: "You have X completed sets. This data will be lost." — `text-sm text-secondary`
- Two buttons:
  - **Keep Training** — `flex-1 py-4 rounded-2xl bg-elevated text-secondary font-medium` — closes sheet
  - **Abandon** — `flex-1 py-4 rounded-2xl bg-danger text-inverted font-bold` — clears `activeSession`, navigates back
- **Rest timer is hidden while abandon sheet is open** (`hidden` prop passed to RestTimer)

### 5.13 Finish Flow

Tapping **Finish** in the header:
1. Writes current state to `activeSession` (ensures crash recovery until summary is saved)
2. Computes `durationSeconds` from elapsed
3. Navigates to `/workout/summary` with the full `SummaryState`:
   ```
   {
     routineId, dayId, dayName,
     startedAt: ISO string,
     durationSeconds: number,
     elapsedSeconds: number,  ← used if user goes Back from summary
     exercises: LoggedExercise[]  ← stripped of _dragId
   }
   ```

---

## 6. Rest Timer

**Triggered by:** completing a set in Active Workout  
**Renders via:** portal, `z-[100]`

Default duration comes from `settings.defaultRestSeconds` (60, 90, 120, or 180s). Each time a new set is completed, the rest timer **remounts** (via an incrementing `key` prop) — this gives a fresh countdown.

### 6.1 Minimized (Pill) State

Default state when not expanded.

**Appearance:**
- `fixed left-4 right-4 bg-surface border border-line rounded-2xl p-3`
- Bottom: `88px` (clears tab bar)
- `z-[60]`
- Shadow: `0 4px 20px rgba(0,0,0,0.2)`

**Content (`flex items-center justify-between`):**
- Left: ⏱ emoji + `text-sm font-bold num` showing "{M:SS} remaining" — turns `text-success` when remaining = 0
- Right: "tap to expand" — `text-xs text-tertiary`

**Tapping the pill:** Expands to full-screen overlay state.

**When `hidden` prop is true** (abandon sheet is open): renders `null` — pill is not visible.

### 6.2 Expanded (Full-Screen Overlay) State

**Triggered by tapping the pill.**

**Overlay:** `fixed inset-0 bg-black/70` — tapping the overlay minimizes back to pill state.

**Bottom sheet** (inside overlay, `onClick={stopPropagation}` to prevent collapse):
- `bg-surface border-t border-line rounded-t-3xl p-6`
- Bottom padding: `max(24px, env(safe-area-inset-bottom))`
- Entry animation: `slide-up` (spring)

**Header row (`flex items-center justify-between mb-4`):**
- "Rest Timer" — `font-bold text-lg text-primary`
- Two buttons (both `tap-scale text-tertiary p-2 min-w-[44px] min-h-[44px]`):
  - Chevron-down icon: minimizes to pill
  - × icon: dismisses rest timer entirely (calls `onDismiss`)

**Center controls row (`flex items-center justify-center gap-4 mb-4`):**

**−10 button:**
- `tap-scale w-14 h-14 rounded-2xl bg-elevated` — column layout
- Minus icon (24×24, `text-secondary`)
- "10s" label — `text-[10px] text-tertiary`
- Action: `remaining = max(5, remaining - 10)`, `maxDuration = max(10, maxDuration - 10)`, resumes timer if stopped

**Circular Progress Ring (center, 144×144):**
- SVG with two circles at cx=50, cy=50, r=45, rotated -90°
- Track circle: stroke `var(--ds-ring-track)`, strokeWidth=5
- Progress circle: stroke `var(--ds-ring-active)` (or `var(--ds-success)` when remaining=0), strokeWidth=5
  - `strokeDasharray = 2π×45 ≈ 282.7`
  - `strokeDashoffset = circumference × (1 - progress/100)`
  - Progress = `(maxDuration - remaining) / maxDuration × 100`
  - `strokeLinecap="round"`
  - Transition: `transition-all duration-700 ease-out`
- Center label: remaining time in `M:SS` format, `text-4xl font-bold num`
  - Color: `text-success` when remaining = 0, `text-primary` otherwise

**+10 button:** Same as −10 but adds 10 to both remaining and maxDuration.

**Preset row (`flex justify-center gap-2 mb-2`):**
- Four presets: 60s, 90s, 120s, 180s
- Each: `tap-scale px-4 py-2 rounded-xl text-sm font-medium min-h-[44px]`
  - Selected (matches current `selectedPreset`): `bg-accent text-inverted`
  - Unselected: `bg-elevated text-secondary`
- Tapping a preset: sets remaining, maxDuration, resets progress, restarts timer

**When remaining = 0:**
- "Time's up! Get back to work" — `text-center text-success text-sm font-medium mt-2`
- Phone vibrates: `navigator.vibrate(300)` (if supported)
- `onTimerEnd` callback fires (triggers toast in ActiveWorkout)
- Timer auto-minimizes to pill state (so user sees it clearly over the workout)

---

## 7. Exercise Info Modal

**Trigger:** Tapping the info (ⓘ) button on any exercise card in Active Workout.

**Renders via portal**, `z-[100]`.

**Overlay:** `fixed inset-0 bg-black/70` — tapping closes.

**Bottom sheet** (`slide-up`):
- `bg-surface w-full rounded-t-3xl max-h-[85vh] overflow-y-auto`
- Bottom padding: `max(24px, env(safe-area-inset-bottom))`

**Header row:**
- Exercise name — `text-xl font-bold`
- × close button — `tap-scale text-tertiary p-2 min-w-[44px] min-h-[44px]`

**GIF / Media (full-width, 4:3 ratio):**
- `<ExerciseGif>` component, `size="full"`, full width
- Priority: `exercise.customMediaBase64` → then `exercise.gifUrl`
- On load failure OR missing URL: colored placeholder showing 2-letter initials in the muscle group color

**Info chips row:**
- Muscle group chip: `text-xs px-2.5 py-1 rounded-full {mc.bg} {mc.text}`
- Equipment chip: `text-xs px-2.5 py-1 rounded-full bg-elevated text-secondary`

**Coaching Notes card:**
- `bg-elevated rounded-xl p-4`
- "Coaching Notes" heading — `text-sm font-semibold mb-2`
- Notes text — `text-sm text-secondary leading-relaxed`

---

## 8. Exercise Swap Modal

**Trigger:** Tapping "Swap" on an exercise card in Active Workout.

**Renders via portal**, `z-[100]`.

**Overlay:** `fixed inset-0 bg-black/70` — tapping closes.

**Bottom sheet** (`slide-up`, max-height 85vh, flex column):
- `bg-surface w-full rounded-t-3xl`
- Bottom padding: `max(24px, env(safe-area-inset-bottom))`

**Top section (sticky header, `p-4 border-b border-line`):**
- "Swap Exercise" — `text-lg font-bold`
- × close button
- Search input: `w-full bg-elevated rounded-xl px-4 py-3 text-sm text-primary outline-none mb-2`
- Muscle filter chip row: horizontal scroll, same chip style as Library (accent=selected, elevated=unselected)
  - Options: All, Chest, Back, Legs, Shoulders, Arms, Core, Other
- Custom filter button: `★ Custom` — `bg-warning text-inverted` when active, `bg-elevated text-warning` when inactive

**Scrollable exercise list (fills remaining height, `flex-1 overflow-y-auto p-4 space-y-2`):**
- Each item: `tap-scale w-full text-left bg-elevated rounded-xl p-3 flex items-center gap-3`
  - `<ExerciseGif>` thumb (48×48)
  - Exercise name — `text-sm font-medium truncate`
  - Muscle group (colored) + equipment — `text-xs text-secondary`
  - Right chevron

**On selection:** Calls `onSelect(exercise)` which:
1. Replaces the exercise in the current workout session
2. Persists the swap to the routine template (updates the day's exercise list permanently)
3. Closes the modal

---

## 9. Post-Workout Summary

**Route:** `/workout/summary`  
**Requires navigation state:** `SummaryState` (see §5.13)  
**Full-screen.** Background: `base`. Entry animation: `fade-in`.

### 9.1 Pre-Save State

**"Back to workout" button** (shown before saving):
- `text-secondary mb-4 flex items-center gap-1 text-sm tap-scale`
- Left chevron + "Back to workout"
- Action: navigates back to `/workout/active` with `{ routineId, dayId, returnElapsed: elapsedSeconds }` — restores the session

**Header:**
- 🏋️ emoji — `text-4xl mb-2`
- "Workout Complete!" — `text-2xl font-extrabold tracking-tight`
- Day name — `text-secondary text-sm mt-1`

### 9.2 Stats Grid (3 columns)

`grid grid-cols-3 gap-3 mb-6`

Each card: `bg-surface rounded-2xl p-3 text-center border border-line`

| Column | Value | Color | Label |
|--------|-------|-------|-------|
| Duration | `formatDuration(durationSeconds)` | `text-accent-fg` | "Duration" |
| Volume | `Math.round(convertWeight(totalVolume, unit))` with thousands separator | `text-success` | "{unit} Volume" |
| Sets | `totalSets` (completed sets only, skipped exercises excluded) | `text-warning` | "Sets" |

**Volume delta** (shown below volume number when a previous session for this day exists):
- `+NNN {unit}` in `text-success` if improved
- `-NNN {unit}` in `text-danger` if decreased
- `text-[10px] mt-0.5 font-medium`

All numbers displayed with `num` class (monospace, tabular).

### 9.3 PR Highlight Block

Only shown when one or more personal records were broken during this session.

- `bg-warning-muted border border-warning/20 rounded-2xl p-4 mb-6`
- "🏆 Personal Records!" — `text-sm font-bold text-warning mb-2`
- For each PR: "{exercise name} — {weight}{unit} × {reps}" — `text-sm text-primary`

PR detection: for each completed set, checks if `set.weight > pr.weight || (set.weight === pr.weight && set.reps > pr.reps)`. Only one PR per exercise is shown (first qualifying set).

### 9.4 Exercise Summary List

`space-y-2 mb-6`

**"Exercise Summary" heading:** `text-sm font-semibold text-secondary mb-2`

**Skipped exercises:** Shown as `flex items-center gap-2 text-sm text-tertiary` with strikethrough name + "Skipped" label in `text-warning`.

**Completed exercises:** `bg-surface rounded-xl p-3 border border-line`
- Header row: exercise name (`text-sm font-medium`) + "{N} sets · {volume} {unit}" (`text-xs text-secondary`)
- Set pills row: each completed set shown as `{weight}×{reps}` in `text-[10px] text-tertiary num`

### 9.5 Session Note

Before saving: a `<textarea>` appears:
- `w-full bg-surface rounded-xl p-3 text-sm text-secondary border border-line outline-none resize-none h-20 mb-4`
- Placeholder: "Add a session note (optional)..."

### 9.6 Save Button

`tap-bounce w-full bg-accent text-inverted py-4 rounded-2xl font-semibold text-base`

**On tap:**
1. Creates a `WorkoutSession` object with a new `uuid()` ID
2. Calls `addSession(session)`
3. Calls `setActiveSession(null)` to clear crash-recovery state
4. Sets `saved = true`
5. Spawns **confetti animation**: 30 pieces dropped from random horizontal positions, each 10×10px, random color from `[indigo, green, yellow, red, cyan, orange]`, random `animationDelay` 0–0.5s, random shape (round or square). Animation: `confettiFall 2.5s ease-in forwards` — falls from off-screen top to bottom.

### 9.7 Post-Save State

"Back to workout" button disappears. "Save Workout" button disappears. Shows:
- "Saved!" — `text-success font-semibold`
- **Done** button — `bg-accent text-inverted px-8 py-3 rounded-xl font-semibold tap-scale` — navigates to `/`

---

## 10. Progress Tab

**Route:** `/progress`  
**Background:** `base`  
**Entry animation:** `fade-in`

### 10.1 Header

"Progress" — `text-xl font-extrabold tracking-tight mb-4`

### 10.2 Sub-Tab Pill Selector

`flex gap-1.5 mb-4 bg-elevated rounded-xl p-1`

Four tabs: **History**, **Exercises**, **PRs**, **Body**

Each: `tap-scale flex-1 py-2 rounded-lg text-xs font-medium`
- Active: `bg-accent text-inverted`
- Inactive: `text-tertiary` (no background)

### 10.3 History Sub-Tab

Reverse-chronological list of all saved sessions.

**Empty state:** "No workouts yet. Start training!" — `text-tertiary text-sm text-center py-8`

**Session row (collapsible):**
- Outer: `bg-surface rounded-xl border border-line overflow-hidden`
- Header button (full width, `p-3 flex items-center justify-between`):
  - Left: day name (`text-sm font-medium`) + date line (`text-xs text-secondary`)
    - Date format: "Mon, Jan 1 · 1h 02m · 12,345 kg"
    - Duration uses `formatDuration(durationSeconds)` — format "1h 02m" or "45m"
    - Volume uses `convertWeight(vol, unit)` + thousands separator + unit
  - Right: chevron (rotates 180° when expanded)

**Expanded detail** (`px-3 pb-3 space-y-1.5 border-t border-line pt-2`):
- Each exercise: `text-xs`
  - Skipped: name with `text-tertiary line-through` + no set data
  - Completed: name `font-medium text-secondary` + set list `text-tertiary ml-2` (e.g. "50×10, 55×8")
- Session note (if present): `text-xs text-tertiary italic mt-1`

### 10.4 Exercises Sub-Tab

Allows exploring strength/volume progression for any specific exercise.

**"Most trained" quick-pick** (shown when no exercise is selected and sessions exist):
- Label: "Most trained" — `text-xs text-tertiary mb-2`
- Up to 5 chips: exercise name + "(N)" count — `tap-scale bg-elevated rounded-lg px-3 py-1.5 text-xs text-secondary`
- Tapping pre-fills and selects that exercise

**Search input:** `w-full bg-surface rounded-xl px-4 py-3 text-sm text-primary border border-line outline-none mb-3`

**Autocomplete dropdown** (shown when typing, no selection yet):
- `space-y-1 mb-3 max-h-48 overflow-y-auto`
- Up to 10 results, each: `tap-scale w-full text-left bg-elevated rounded-lg p-2 text-sm`
- Tapping selects the exercise and populates the charts

**Charts section** (shown when exercise selected AND data exists):
- Back link: left-chevron + "Back" — `text-xs text-tertiary`
- Two charts stacked (`space-y-4`):

**Chart 1 — Max Weight:**
- `bg-surface rounded-xl p-4 border border-line`
- Title: "Max Weight ({unit})"
- `recharts LineChart`, height 180px
- X-axis: session date (Mon DD), `fontSize: 10`, color `var(--ds-tertiary)`
- Y-axis: `fontSize: 10`, `width: 40`
- Tooltip: dark bg `var(--ds-tooltip-bg)`, `fontSize: 12`, `borderRadius: 8`
- Line: stroke `var(--ds-accent)`, `strokeWidth: 2`, dots r=3

**Chart 2 — Volume:**
- Same container style
- Title: "Volume ({unit})"
- `recharts AreaChart`, height 180px
- Area: stroke `var(--ds-success)`, fill `var(--ds-success-muted)`, `strokeWidth: 2`

**Data points:** One per session that includes the selected exercise. Max weight = heaviest completed set. Volume = sum of `weight × reps` for all completed sets.

**No data state:** "No data yet for {exercise name}" — `text-tertiary text-sm text-center py-8`

### 10.5 PRs Sub-Tab

Sorted list of all-time personal records, sorted by weight descending.

**Empty state:** "No records yet. Start lifting!" — `text-tertiary text-sm text-center py-8`

**PR row:**
- `bg-surface rounded-xl p-3 border border-line flex items-center justify-between`
- Left: exercise name (`text-sm font-medium text-primary`) + date (`text-xs text-secondary`, format "Jan 1, 2025")
- Right: weight (`text-base font-bold text-primary num` + `text-xs font-medium text-secondary` unit) + "× N reps" (`text-xs text-secondary`)

### 10.6 Body Sub-Tab

Body weight tracking with a 7-day rolling average chart.

**Description text:** "Track your body weight over time. The rolling average smooths out daily fluctuations." — `text-xs text-tertiary mb-3`

**Log input row (`flex gap-2 mb-4`):**
- Number input: `flex-1 bg-surface rounded-xl px-4 py-3 text-sm text-primary border border-line outline-none`
- Placeholder: "Weight ({unit})"
- **Log** button: `tap-scale bg-accent text-inverted px-5 py-3 rounded-xl text-sm font-medium min-h-[44px]`

**7-Day Trend Card** (shown when ≥ 2 entries exist):
- `bg-surface rounded-xl p-3 border border-line mb-4 flex items-center gap-3`
- Arrow indicator: ↑ `text-danger` (gaining) / ↓ `text-success` (losing) / → `text-tertiary` (stable, diff < 0.1kg)
- Text: "+/-{value} {unit}" or "Stable"
- Subtitle: "7-day trend" — `text-[10px] text-tertiary`

**Line Chart:**
- `bg-surface rounded-xl p-4 border border-line mb-4`
- Title: "Body Weight ({unit})"
- `recharts LineChart`, height 200px
- Two lines:
  1. "Weight" (actual) — stroke `var(--ds-accent)`, `strokeWidth: 2`, dots r=3
  2. "7-day avg" (rolling average) — stroke `var(--ds-warning)`, `strokeWidth: 2`, `strokeDasharray="4 4"`, no dots
- Y-axis domain: `['dataMin - 2', 'dataMax + 2']`

**Log history list (below chart):**
- Reverse-chronological
- Each: `flex items-center justify-between bg-surface rounded-lg p-2.5 border border-line text-sm`
- Date: `text-secondary` / Weight + unit: `font-medium`

---

## 11. Library Tab

**Route:** `/library`  
**Background:** `base`  
**Entry animation:** `fade-in`

### 11.1 Header

`flex items-center justify-between mb-4`
- "Exercise Library" — `text-xl font-extrabold tracking-tight`
- **+ Custom** button — `tap-scale bg-accent text-inverted px-3 py-1.5 rounded-lg text-xs font-medium` — toggles the custom exercise creation form

### 11.2 Custom Exercise Creation Form

Toggled by "+ Custom" button. Shown above the search/filter area.

`bg-surface rounded-2xl p-4 border border-line mb-4 space-y-3`

**Fields:**
1. **Name input:** `w-full bg-elevated rounded-xl px-4 py-3 text-sm text-primary outline-none`
2. **Muscle + Equipment row** (`flex gap-2`):
   - Muscle group select: `flex-1 bg-elevated rounded-xl px-3 py-2.5 text-sm text-primary outline-none` — options: Chest, Back, Legs, Shoulders, Arms, Core, Other
   - Equipment select: `flex-1 bg-elevated rounded-xl px-3 py-2.5 text-sm text-primary outline-none` — options: barbell, dumbbell, cable, machine, bodyweight, other
3. **Notes textarea:** `w-full bg-elevated rounded-xl px-4 py-2 text-sm text-primary outline-none resize-none h-16` — placeholder "Notes (optional)"
4. **Media upload button:**
   - `tap-scale bg-elevated text-secondary px-4 py-2 rounded-xl text-xs font-medium`
   - Label: "Add GIF / Image (max 5MB)" or "Media added ✓" after selection
   - Opens hidden file input (`accept="image/*,video/*"`)
   - File size limit: 5MB — shows `alert('File too large. Max 5MB.')` if exceeded
   - If media present: small "Remove" link in `text-danger text-xs`
5. **Media preview** (when file selected):
   - `relative rounded-xl overflow-hidden` 160px tall
   - Image: `<img>` with `object-cover`
   - Video: `<video autoPlay muted loop playsInline>` with `object-cover`
   - Remove button: `absolute top-2 right-2 w-8 h-8 bg-black/60 rounded-full` × icon
6. **Create Exercise** button: `tap-scale w-full bg-accent text-inverted py-3 rounded-xl text-sm font-semibold`

**Validation:** Name must be non-empty (button is tappable regardless, but `trim()` check inside).

**On create:** Generates `uuid()` ID, sets `isCustom: true`, stores `customMediaBase64` (base64 data URL from FileReader), adds to `customExercises` array in context.

### 11.3 Search Bar

`w-full bg-surface rounded-xl px-4 py-3 text-sm text-primary border border-line outline-none mb-3`

Filters live as the user types.

### 11.4 Muscle Group Filter Chips

Horizontal scroll row: All, Chest, Back, Legs, Shoulders, Arms, Core, Other

`flex gap-1.5 overflow-x-auto scrollbar-hide mb-2 pb-1`

Each: `tap-scale flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium`
- Selected: `bg-accent text-inverted`
- Unselected: `bg-elevated text-secondary`

### 11.5 Equipment Filter Chips

Second row, same style. Options: All, barbell, dumbbell, cable, machine, bodyweight, other.

### 11.6 Custom-Only Filter

Single button below equipment chips: `★ Custom only`
- Active: `bg-warning text-inverted`
- Inactive: `bg-elevated text-warning`

### 11.7 Results Count

`{N} exercises` — `text-xs text-tertiary mb-2`

### 11.8 Exercise List

`space-y-2`

Each row: `tap-scale w-full text-left bg-surface rounded-xl p-3 border border-line flex items-center gap-3`

- **Thumbnail:** `<ExerciseGif url={customMediaBase64 ?? gifUrl} name={name} size="thumb" muscleGroup={muscleGroup}>` — 48×48 rounded square, colored initials placeholder on failure
- **Text block** (`min-w-0 flex-1`):
  - Name — `text-sm font-medium truncate`
  - Chips row: muscle group (muscle color), equipment `text-[10px] text-tertiary`, "Custom" label in `text-warning` if custom
- **Right chevron** — `w-4 h-4 text-tertiary flex-shrink-0`

**On tap:** Opens ExerciseModal (see §7).

---

## 12. Routine Editor

**Routes:** `/routine/new` (new), `/routine/edit/:id` (edit)  
**Full-screen.** Background: `base`.

### 12.1 Header Bar

`bg-surface border-b border-line p-4 flex items-center justify-between`

- **Left:** chevron-back button — triggers discard guard if dirty
- **Center:** "Edit Routine" or "New Routine" — `font-bold`
- **Right:** **Save** — `tap-scale text-accent-fg font-semibold text-sm`

### 12.2 Discard Guard

When navigating back with unsaved changes (`name.trim() !== '' || days.length > 0`):

**Discard modal** (bottom sheet, `z-50`):
- Overlay: `rgba(0,0,0,0.5)`
- Sheet: `bg-surface rounded-t-3xl p-6 space-y-3`, `slideUp 0.25s spring`
- Title: "Discard routine?" — `text-base font-bold text-primary`
- Body: "Your changes will be lost." — `text-sm text-secondary`
- **Cancel** — `flex-1 py-3 rounded-xl bg-elevated text-secondary font-medium text-sm`
- **Discard** — `flex-1 py-3 rounded-xl bg-danger text-inverted font-semibold text-sm`
  - Also clears `routineDraft` from context (so the Home banner disappears)

### 12.3 Auto-Save Draft (New Routines Only)

While editing a new routine, every state change saves a draft to context (`routineDraft`). This is how the "Unfinished routine" banner appears on Home. Triggered by: name, color, or days changes.

Draft is cleared when: user saves successfully, or explicitly discards.

### 12.4 Routine Name & Color

**Name input:** `w-full bg-surface rounded-xl px-4 py-3 text-base text-primary border border-line outline-none font-semibold`  
Placeholder: "Routine name"

**Color selector** (`flex gap-2 flex-wrap`):
- 9 circular buttons: `w-8 h-8 rounded-full {colorBgMap[color]} tap-scale`
- Options: indigo, blue, purple, green, red, orange, pink, teal, cyan
- Selected: `ring-2 ring-primary ring-offset-2 ring-offset-base`

### 12.5 AI Import CTA (New Routines Only)

A card below name/color that navigates to `/routine/import`:
- `tap-scale w-full bg-surface border border-line rounded-xl p-4 text-left`
- Left icon: `w-10 h-10 bg-accent-muted rounded-xl` with upload cloud icon `text-accent-fg`
- Title: "Import from file with AI" — `text-sm font-medium`
- Subtitle: "Paste text or upload a file" — `text-xs text-tertiary`

### 12.6 Day Cards

Vertical list of day cards below name/color.

**Day header (collapsible toggle):**
- Full-width button `p-4 flex items-center justify-between`
- Left: "Day N" label (`text-xs text-tertiary`) + day name (`font-semibold text-sm`)
- Right: ▲ / ▼ move buttons (reorders day position, moves expanded state with it) + 🗑 delete button (`text-danger`)
- Tapping header area: collapses/expands that day

**Expanded day content:**
- Name input: `flex-1 bg-elevated rounded-lg px-3 py-2 text-sm text-primary outline-none` — placeholder "Day name (e.g. Push A)"
- Focus input: `flex-1 bg-elevated rounded-lg px-3 py-2 text-sm text-primary outline-none` — placeholder "Focus (e.g. Chest)"

**Exercise list** (inside expanded day):
- Draggable via dnd-kit (`DndContext + SortableContext + useSortable`)
- Sensor: `PointerSensor` with `activationConstraint: { distance: 8 }`

**Each sortable exercise item (`SortableExItem`):**
- `bg-elevated rounded-xl p-3`
- Drag handle: 6-dot icon, `touch-none cursor-grab`, `text-tertiary p-1`
- Exercise name: `text-sm font-medium truncate`
- Remove button: × icon, `text-danger`
- Two inputs in `grid grid-cols-2 gap-2`:
  - **Sets:** number input, label "Sets" (`text-[10px] text-tertiary`), `bg-inset rounded-lg px-2 py-1.5 text-sm text-center`
  - **Target reps:** text input ("8-12" format), label "Target reps", same style
    - On blur: parses with `parseTargetReps()` → extracts `repsMin, repsMax`

**+ Add Exercise button** (when picker is closed):
- `tap-scale w-full py-2 text-sm text-accent-fg font-medium border border-dashed border-line-strong rounded-xl`
- Tapping shows the exercise search picker inline

**Exercise search picker** (inline, below exercises):
- Search input: `w-full bg-elevated rounded-lg px-3 py-2 text-sm text-primary outline-none` — auto-focused
- Results list: `max-h-48 overflow-y-auto space-y-1`
  - Each: `tap-scale w-full text-left bg-elevated rounded-lg p-2 text-sm`
  - Name (`font-medium`) + muscle group (`text-xs text-tertiary ml-2`)
  - Max 20 results shown
- Cancel link: `text-xs text-tertiary`
- On selection: adds exercise to day with defaults `defaultSets: 3, repsMin: 8, repsMax: 12`, closes picker

**+ Add Day button** (below all day cards):
- `tap-scale w-full py-3 text-sm text-accent-fg font-medium bg-surface border border-dashed border-line-strong rounded-xl`

### 12.7 Save Logic

**Save button action:**
1. Strips `_exDragIds` from all days
2. Creates/updates `RoutineTemplate` in context
3. Clears `routineDraft`
4. Navigates to `/`

**For new routines:** calls `addRoutine()`.  
**For edits:** calls `updateRoutine()`, preserves original `createdAt`.

---

## 13. AI Import

**Route:** `/routine/import`  
**Full-screen.** Background: `base`.

**Prerequisites:** Requires a Claude API key (`settings.claudeApiKey` or entered inline).

### 13.1 Header Bar

`bg-surface border-b border-line p-4 flex items-center justify-between`

- Left: chevron-back button
- Center: "AI Import" — `font-bold`
- Right: empty spacer (symmetry)

### 13.2 Input Phase (Before Parse)

**API Key card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Title: "Claude API Key"
- Password input: `w-full bg-elevated rounded-xl px-4 py-3 text-sm text-primary outline-none`
- Note: "Required for AI parsing. Stored only in this session." — `text-[10px] text-tertiary mt-1`
- Pre-filled from `settings.claudeApiKey`

**Workout text card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Title: "Paste your workout program"
- Textarea: `w-full bg-elevated rounded-xl px-4 py-3 text-sm text-primary outline-none resize-none h-40`
- Placeholder shows example format with "DAY 1: Push / - Bench Press 4x8 / ..."

**File upload card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Title: "Or upload a file"
- Dashed border dropzone: `border border-dashed border-line-strong rounded-xl p-4`
- Label: "Choose file (.txt, .csv, .json)"
- Hidden file input: `accept=".txt,.csv,.json,.md"`
- On file select: reads as text and populates the textarea

**Error display** (when API call fails):
- `text-danger text-sm bg-danger-muted rounded-xl p-3`

**Parse button:**
- When idle + text present: `tap-bounce w-full py-4 rounded-2xl font-semibold text-base bg-accent text-inverted` — "Parse with AI"
- When loading: `bg-elevated text-tertiary`, disabled, shows spinning sync icon + "Parsing with AI..."
- When text empty: `bg-elevated text-tertiary`, disabled

**API call:** Sends to `https://api.anthropic.com/v1/messages` with model `claude-sonnet-4-20250514`, prompts Claude to extract JSON structure with `routineName`, `days[]`, `exercises[]`. Parses JSON from response.

### 13.3 Result Phase (After Successful Parse)

**Success banner:**
- `bg-success-muted border border-success/30 rounded-xl p-3`
- "✓ Successfully parsed!" — `text-sm text-success font-medium`

**Editable preview card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Routine name input (editable): `bg-elevated rounded-xl px-4 py-3 text-base outline-none font-semibold mb-3`
- For each parsed day:
  - Container: `mb-3 bg-elevated rounded-xl p-3`
  - Day name input (editable): `bg-inset rounded-lg px-3 py-2 text-sm outline-none font-medium mb-2`
  - Exercise list (display only, not editable): `{name} / {sets}×{repsMin}–{repsMax} · {equipment}` — `text-sm text-secondary` / `text-xs text-tertiary`

**Action buttons row (`flex gap-3`):**
- **Back** — `flex-1 py-3 rounded-xl text-sm font-medium bg-elevated text-secondary` — returns to input phase
- **Create Routine** — `tap-bounce flex-1 py-3 rounded-xl text-sm font-semibold bg-accent text-inverted`
  - Creates routine with `color: 'indigo'` (default), all exercise `muscleGroup: 'Other'`
  - Calls `addRoutine()`, navigates to `/`

---

## 14. Settings Screen

**Route:** `/settings`  
**Full-screen.** Background: `base`.

### 14.1 Header Bar

`bg-surface border-b border-line p-4 flex items-center gap-3`

- Chevron-back button
- "Settings" — `font-bold text-lg`

### 14.2 Content Area

Scrollable (`flex-1 overflow-y-auto p-4 space-y-4`).

---

**Weight Unit card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Title: "Weight Unit" — `text-sm font-semibold mb-3`
- Two buttons (`flex gap-2`):
  - "KG" / "LBS"
  - Each: `tap-scale flex-1 py-3 rounded-xl text-sm font-medium`
  - Selected: `bg-accent text-inverted`
  - Unselected: `bg-elevated text-secondary`

---

**Default Rest Timer card:**
- Same layout as Weight Unit
- Four preset options: 60s / 90s / 120s / 180s
- Selecting updates `settings.defaultRestSeconds`

---

**Theme card:**
- Same layout
- Two options: "dark" / "light" — capitalized via CSS
- Selecting updates `settings.theme` which toggles `dark` class on `<html>`

---

**Claude API Key card:**
- `bg-surface rounded-2xl p-4 border border-line`
- Title: "Claude API Key" — `text-sm font-semibold mb-2`
- Password input: `w-full bg-elevated rounded-xl px-4 py-3 text-sm text-primary outline-none`
- Placeholder: "sk-ant-..."
- Info text: explains purpose and cost ($5 credit covers many imports), external link to `console.anthropic.com` in `text-accent-fg underline`

---

**Data Management card:**
- `bg-surface rounded-2xl p-4 border border-line space-y-3`
- Title: "Data Management" — `text-sm font-semibold`

1. **Export all data as JSON**
   - `tap-scale w-full text-left bg-elevated rounded-xl p-3 text-sm flex items-center gap-3`
   - Download icon + label
   - Action: serializes `{ routines, sessions, bodyWeight, customExercises, settings, exportedAt }` as JSON, triggers download as `workout-tracker-backup-{date}.json`

2. **Import data from JSON**
   - Same row style
   - Toggles reveal of an import sub-form:
     - Dashed border file picker: `Choose JSON file` — hidden file input `accept=".json"`
     - Textarea: `bg-elevated rounded-xl px-4 py-2 text-xs text-primary outline-none resize-none h-24 font-mono` — placeholder "Or paste JSON here..."
     - **Import** button: `tap-scale w-full bg-accent text-inverted py-2 rounded-xl text-sm font-medium`
     - On import: parses JSON, restores each key to context if present. Shows `alert('Invalid JSON')` on parse error.

3. **Download import template**
   - Same row style
   - Action: downloads `IMPORT_TEMPLATE.txt` with example routine structure

---

**Danger Zone card:**
- `bg-danger-muted rounded-2xl p-4 border border-danger/20`
- Title: "Danger Zone" — `text-sm font-semibold text-danger mb-3`

**Before confirmation:**
- "Clear All Data" — `tap-scale w-full bg-danger/10 text-danger border border-danger/30 rounded-xl p-3 text-sm font-medium`

**After tapping (confirmation reveal):**
- Warning text: "This will delete all routines, workout history, and settings. This cannot be undone." — `text-xs text-danger`
- Two buttons (`flex gap-2`):
  - **Cancel** — `flex-1 bg-elevated text-secondary py-3 rounded-xl text-sm tap-scale`
  - **Delete Everything** — `flex-1 bg-danger text-inverted py-3 rounded-xl text-sm font-semibold tap-scale`
    - Action: calls `localStorage.clear()` then `window.location.reload()`

---

**Stats footer:**
- `bg-surface rounded-2xl p-4 border border-line text-xs text-tertiary space-y-1`
- "{N} routines · {N} workouts logged"
- "{N} custom exercises · {N} weight entries"

---

## Appendix: Animation & Interaction Timing Summary

| Action | Animation | Duration | Easing |
|--------|-----------|----------|--------|
| Tab switch (right) | `slide-in-right` | 300ms | `cubic-bezier(0.4,0,0.2,1)` |
| Tab switch (left) | `slide-in-left` | 300ms | `cubic-bezier(0.4,0,0.2,1)` |
| Screen re-enter / fade | `fade-in` | 200ms | `cubic-bezier(0.4,0,0.2,1)` |
| Bottom sheet open | `slide-up` | 400ms | `cubic-bezier(0.34,1.56,0.64,1)` (spring) |
| PR badge appear | `pop-in` | 300ms | `cubic-bezier(0.34,1.56,0.64,1)` (spring) |
| Confetti fall | `confettiFall` | 2500ms | `ease-in` |
| Button press (`tap-scale`) | `scale(0.97)` | 100ms | `cubic-bezier(0.4,0,0.2,1)` |
| Primary CTA press (`tap-bounce`) | `scale(0.92)` | 200ms | spring |
| Rest timer ring progress | `strokeDashoffset` | 700ms | `ease-out` |
| Swipe-to-delete snap | `translateX` | 200ms | spring |
| Long-press context menu trigger | — | 500ms hold | — |
| dnd-kit drag activation | — | 8px movement | — |

## Appendix: Minimum Touch Target Sizes

All interactive elements respect 44×44pt minimum:
- Tab bar buttons: `min-w-[64px] min-h-[48px]`
- Start button on day cards: `min-h-[44px]`
- Exercise info button: `min-w-[44px] min-h-[44px]`
- Rest timer adjust buttons (+10/-10): `w-14 h-14` (56px)
- All modal close buttons: `min-w-[44px] min-h-[44px]`

## Appendix: Safe Area Handling

On all bottom sheets and modals:
```
paddingBottom: max(24px, env(safe-area-inset-bottom))
```

Tab bar bottom padding: `pb-[env(safe-area-inset-bottom)]`

Root: `height: 100dvh` (dynamic viewport height — handles iOS Safari bar).
