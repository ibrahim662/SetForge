import { Image } from 'expo-image';
import type { RoutineTemplate } from '@/shared/types';

/**
 * Silently pre-warms the expo-image disk cache for every GIF referenced by
 * the given routines. Fire-and-forget — errors are swallowed so the caller
 * never needs to await or handle failures.
 */
export function prefetchRoutineGifsInBackground(routines: RoutineTemplate[]): void {
  const urls: string[] = [];
  for (const routine of routines) {
    for (const day of routine.days) {
      for (const ex of day.exercises) {
        if (ex.gifUrl && !urls.includes(ex.gifUrl)) {
          urls.push(ex.gifUrl);
        }
      }
    }
  }
  if (urls.length === 0) return;
  void Image.prefetch(urls, 'disk');
}
