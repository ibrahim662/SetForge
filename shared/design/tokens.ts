// ─── Forge Dark Design System ────────────────────────────────────────────────
// Inspired by Nike Training, Gymshark, Whoop.
// Near-black surfaces, surgical typography, electric lime accent.
// ─────────────────────────────────────────────────────────────────────────────

export const darkTokens = {
  // ── Backgrounds ──────────────────────────────────────────────────
  'bg-primary':     '#0F0F0F',
  'bg-secondary':   '#1A1A1A',
  'bg-tertiary':    '#242424',
  'bg-overlay':     'rgba(0,0,0,0.85)',

  // ── Accent ───────────────────────────────────────────────────────
  'accent':         '#D4F53C',
  'accent-dim':     '#B8D832',
  'accent-muted':   'rgba(212,245,60,0.12)',

  // ── Text ─────────────────────────────────────────────────────────
  'text-primary':   '#F5F5F0',
  'text-secondary': '#8A8A8A',
  'text-tertiary':  '#555555',
  'text-inverse':   '#0F0F0F',

  // ── Borders ──────────────────────────────────────────────────────
  'border-subtle':  'rgba(255,255,255,0.06)',
  'border-default': 'rgba(255,255,255,0.10)',
  'border-strong':  'rgba(255,255,255,0.18)',

  // ── Semantic ─────────────────────────────────────────────────────
  'success':        '#4ADE80',
  'success-muted':  'rgba(74,222,128,0.15)',
  'warning':        '#FBBF24',
  'warning-muted':  'rgba(251,191,36,0.15)',
  'danger':         '#F87171',
  'danger-muted':   'rgba(248,113,113,0.15)',
  'info':           '#60A5FA',
  'info-muted':     'rgba(96,165,250,0.15)',

  // ── Muscle Groups ────────────────────────────────────────────────
  'muscle-chest':          '#F87171',
  'muscle-chest-muted':    'rgba(248,113,113,0.15)',
  'muscle-back':           '#60A5FA',
  'muscle-back-muted':     'rgba(96,165,250,0.15)',
  'muscle-legs':           '#4ADE80',
  'muscle-legs-muted':     'rgba(74,222,128,0.15)',
  'muscle-shoulders':      '#FBBF24',
  'muscle-shoulders-muted':'rgba(251,191,36,0.15)',
  'muscle-arms':           '#C084FC',
  'muscle-arms-muted':     'rgba(192,132,252,0.15)',
  'muscle-core':           '#FB923C',
  'muscle-core-muted':     'rgba(251,146,60,0.15)',
  'muscle-cardio':         '#22D3EE',
  'muscle-cardio-muted':   'rgba(34,211,238,0.15)',
  'muscle-other':          '#8A8A8A',
  'muscle-other-muted':    'rgba(138,138,138,0.15)',

  // ── Rest Timer ───────────────────────────────────────────────────
  'rest-timer-bg':    '#1A1A1A',
  'rest-timer-ring':  '#D4F53C',
  'rest-timer-track': 'rgba(212,245,60,0.15)',

  // ── Rep Zones ────────────────────────────────────────────────────
  'zone-strength':        '#F87171',
  'zone-strength-muted':  'rgba(248,113,113,0.15)',
  'zone-hypertrophy':     '#60A5FA',
  'zone-hypertrophy-muted': 'rgba(96,165,250,0.15)',
  'zone-endurance':       '#4ADE80',
  'zone-endurance-muted': 'rgba(74,222,128,0.15)',
} as const;

export const lightTokens = {
  // ── Backgrounds ──────────────────────────────────────────────────
  'bg-primary':     '#F5F5F0',
  'bg-secondary':   '#EBEBE6',
  'bg-tertiary':    '#DFDFD9',
  'bg-overlay':     'rgba(0,0,0,0.5)',

  // ── Accent ───────────────────────────────────────────────────────
  'accent':         '#8FB800',
  'accent-dim':     '#7AA300',
  'accent-muted':   'rgba(143,184,0,0.12)',

  // ── Text ─────────────────────────────────────────────────────────
  'text-primary':   '#0F0F0F',
  'text-secondary': '#555555',
  'text-tertiary':  '#8A8A8A',
  'text-inverse':   '#F5F5F0',

  // ── Borders ──────────────────────────────────────────────────────
  'border-subtle':  'rgba(0,0,0,0.06)',
  'border-default': 'rgba(0,0,0,0.10)',
  'border-strong':  'rgba(0,0,0,0.18)',

  // ── Semantic ─────────────────────────────────────────────────────
  'success':        '#16A34A',
  'success-muted':  'rgba(22,163,74,0.12)',
  'warning':        '#D97706',
  'warning-muted':  'rgba(217,119,6,0.12)',
  'danger':         '#DC2626',
  'danger-muted':   'rgba(220,38,38,0.12)',
  'info':           '#2563EB',
  'info-muted':     'rgba(37,99,235,0.12)',

  // ── Muscle Groups ────────────────────────────────────────────────
  'muscle-chest':          '#EF4444',
  'muscle-chest-muted':    'rgba(239,68,68,0.12)',
  'muscle-back':           '#2563EB',
  'muscle-back-muted':     'rgba(37,99,235,0.12)',
  'muscle-legs':           '#16A34A',
  'muscle-legs-muted':     'rgba(22,163,74,0.12)',
  'muscle-shoulders':      '#D97706',
  'muscle-shoulders-muted':'rgba(217,119,6,0.12)',
  'muscle-arms':           '#9333EA',
  'muscle-arms-muted':     'rgba(147,51,234,0.12)',
  'muscle-core':           '#EA580C',
  'muscle-core-muted':     'rgba(234,88,12,0.12)',
  'muscle-cardio':         '#0891B2',
  'muscle-cardio-muted':   'rgba(8,145,178,0.12)',
  'muscle-other':          '#6B7280',
  'muscle-other-muted':    'rgba(107,114,128,0.12)',

  // ── Rest Timer ───────────────────────────────────────────────────
  'rest-timer-bg':    '#EBEBE6',
  'rest-timer-ring':  '#8FB800',
  'rest-timer-track': 'rgba(143,184,0,0.15)',

  // ── Rep Zones ────────────────────────────────────────────────────
  'zone-strength':        '#DC2626',
  'zone-strength-muted':  'rgba(220,38,38,0.12)',
  'zone-hypertrophy':     '#2563EB',
  'zone-hypertrophy-muted': 'rgba(37,99,235,0.12)',
  'zone-endurance':       '#16A34A',
  'zone-endurance-muted': 'rgba(22,163,74,0.12)',
} as const;

export type TokenKey = keyof typeof darkTokens;

export const shadows = {
  none: {},
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius: 24,
    elevation: 12,
  },
  fab: {
    shadowColor: '#D4F53C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
} as const;
