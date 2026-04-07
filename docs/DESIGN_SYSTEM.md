# Design System — SetForge (Forge Dark)

---

## 1. Design Philosophy

This app is used **in a gym, mid-workout, under physical fatigue, often one-handed.** Every design decision serves legibility and speed. Decoration is always secondary to function.

**Core principles:**
- **Clarity first.** If a user thinks for more than 0.5 seconds about what to tap, the UI has failed.
- **Tap speed over aesthetic.** Tap targets are large. Inputs are large. Nothing requires precision.
- **Dark-first.** Gym lighting varies wildly. Dark mode is the default. The "Forge Dark" system is near-black with electric lime.
- **Meaningful color only.** Color communicates state — completed, pending, PR, danger. Never decoration.
- **Hierarchy through size and weight, not color variety.** Max 2 accent colors per screen.

**Brand identity:** Nike Training Club × Gymshark × Whoop. Near-black surfaces, surgical typography, electric lime accent.

---

## 2. Fonts

### Headings: Barlow Condensed
Used for the app title, section headers, and bold displays.

| Tailwind class | Font | Weight |
|----------------|------|--------|
| `font-heading` | BarlowCondensed_700Bold | 700 |
| `font-heading-medium` | BarlowCondensed_500Medium | 500 |
| `font-heading-bold` | BarlowCondensed_700Bold | 700 |

### Primary UI: DM Sans
Used for all body text, labels, buttons.

| Tailwind class | Font | Weight |
|----------------|------|--------|
| `font-sans` | DM_Sans_400Regular | 400 |
| `font-sans-medium` | DM_Sans_500Medium | 500 |
| `font-sans-bold` | DM_Sans_700Bold | 700 |

### Numeric: DM Mono
Used for **all** weight, rep, timer, and volume displays.

| Tailwind class | Font | Weight |
|----------------|------|--------|
| `font-mono` | DM_Mono_400Regular | 400 |
| `font-mono-medium` | DM_Mono_500Medium | 500 |

**Rule: All number displays must use `font-mono`.**

---

## 3. Color Tokens

All colors live in `shared/design/tokens.ts`. **Never hardcode hex/RGB values in components.**

### Dark Theme (default)

```typescript
const darkTokens = {
  // Backgrounds
  'bg-primary':     '#0F0F0F',     // App background
  'bg-secondary':   '#1A1A1A',     // Cards
  'bg-tertiary':    '#242424',     // Inputs, elevated surfaces
  'bg-overlay':     'rgba(0,0,0,0.85)',

  // Accent (Electric Lime)
  'accent':         '#D4F53C',
  'accent-dim':     '#B8D832',
  'accent-muted':   'rgba(212,245,60,0.12)',

  // Text
  'text-primary':   '#F5F5F0',     // Warm white
  'text-secondary': '#8A8A8A',
  'text-tertiary':  '#555555',
  'text-inverse':   '#0F0F0F',     // Dark text on lime accent

  // Borders
  'border-subtle':  'rgba(255,255,255,0.06)',
  'border-default': 'rgba(255,255,255,0.10)',
  'border-strong':  'rgba(255,255,255,0.18)',

  // Semantic
  'success':        '#4ADE80',
  'success-muted':  'rgba(74,222,128,0.15)',
  'warning':        '#FBBF24',
  'warning-muted':  'rgba(251,191,36,0.15)',
  'danger':         '#F87171',
  'danger-muted':   'rgba(248,113,113,0.15)',
  'info':           '#60A5FA',
  'info-muted':     'rgba(96,165,250,0.15)',

  // Muscle Groups (8 categories)
  'muscle-chest':     '#F87171',   // + -muted at 0.15 opacity
  'muscle-back':      '#60A5FA',
  'muscle-legs':      '#4ADE80',
  'muscle-shoulders': '#FBBF24',
  'muscle-arms':      '#C084FC',
  'muscle-core':      '#FB923C',
  'muscle-cardio':    '#22D3EE',
  'muscle-other':     '#8A8A8A',

  // Rest Timer
  'rest-timer-ring':  '#D4F53C',
  'rest-timer-track': 'rgba(212,245,60,0.15)',

  // Rep Zones
  'zone-strength':    '#F87171',
  'zone-hypertrophy': '#60A5FA',
  'zone-endurance':   '#4ADE80',
};
```

### Shadows

```typescript
const shadows = {
  sm:  { shadowOpacity: 0.08, shadowRadius: 4 },
  md:  { shadowOpacity: 0.14, shadowRadius: 12 },
  lg:  { shadowOpacity: 0.20, shadowRadius: 24 },
  fab: { shadowColor: '#D4F53C', shadowOpacity: 0.35, shadowRadius: 16 },
};
```

---

## 4. Spacing & Radius

### Spacing
| Token | Size |
|-------|------|
| `xs` | 4px |
| `sm` | 8px |
| `md` | 12px |
| `lg` | 16px |
| `xl` | 24px |
| `2xl`-`6xl` | 32-64px |

### Border Radius
| Token | Size | Use |
|-------|------|-----|
| `rounded-lg` | 12px | Inputs, set rows |
| `rounded-xl` | 16px | Settings cards |
| `rounded-2xl` | 20px | Main cards (default) |
| `rounded-full` | 9999px | Chips, FAB, pills |

---

## 5. Component Patterns

### Cards
`bg-bg-secondary border border-border-subtle rounded-2xl p-lg`

### Buttons
- **Primary:** `bg-accent text-text-inverse rounded-2xl`
- **Secondary:** `bg-bg-tertiary text-text-primary`
- **Ghost:** `text-accent`
- **Danger:** `bg-danger-muted text-danger`

### Pill Toggles
Container: `bg-bg-tertiary rounded-xl p-xs`
Active: `bg-accent text-text-inverse`
Inactive: `text-text-secondary`

### Filter Chips
Active: `bg-accent text-text-inverse rounded-full`
Inactive: `bg-bg-tertiary text-text-secondary rounded-full`

### Bottom Sheets
`@gorhom/bottom-sheet` (portal-based). Background `#1A1A1A`, handle `rgba(255,255,255,0.18)`.

### FAB
`bg-accent rounded-full w-[56px] h-[56px]` with `shadows.fab` (lime glow). Text: `text-text-inverse`.

---

## 6. State Colors

| State | Style |
|-------|-------|
| Completed set | `bg-success-muted` + green checkmark |
| Prefilled set | `bg-accent-muted` |
| Empty set | `bg-bg-secondary` |
| PR achieved | `text-warning` badge |
| Skipped exercise | `opacity-50` + line-through |
| Danger/Delete | `text-danger` or `bg-danger-muted` |
| Timer active | Lime countdown |
| Timer complete | Green "Rest Complete!" |

---

## 7. Rest Timer

### Collapsed Pill
Below header: mini progress ring + countdown + exercise name.
`bg-rest-timer-bg border border-border-subtle rounded-2xl`

### Expanded Bottom Sheet
160px circular ring with countdown. Buttons: -10s, +10s, +30s. Skip: full-width lime.
Ring: `rest-timer-ring` (#D4F53C). Track: `rest-timer-track`.

---

## 8. Animation Rules

- All animations: **Reanimated 3**. Never `Animated` from `react-native`.
- Button press: spring scale 0.97.
- All lists: **FlashList**. Never FlatList or ScrollView.map().
- Modals/sheets: `@gorhom/bottom-sheet` (portal-based).
