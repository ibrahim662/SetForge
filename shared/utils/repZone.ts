import type { RepZone } from '../types';

export function getRepZone(reps: number): RepZone {
  if (reps <= 5) return 'strength';
  if (reps <= 12) return 'hypertrophy';
  return 'endurance';
}

export function getRepZoneFromRange(repsMin: number, repsMax: number): RepZone {
  const avg = Math.round((repsMin + repsMax) / 2);
  return getRepZone(avg);
}

export function formatRepRange(repsMin: number, repsMax: number): string {
  if (repsMin === repsMax) return String(repsMin);
  return `${repsMin}–${repsMax}`;
}
