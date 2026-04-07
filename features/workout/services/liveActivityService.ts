/**
 * liveActivityService.ts
 *
 * iOS Live Activity for the rest timer.
 * Uses expo-live-activity (Software Mansion) — iOS 16.2+ only.
 * All public functions are no-ops on Android or Expo Go.
 *
 * Rewritten from docs: https://www.npmjs.com/package/expo-live-activity
 */

import { Platform } from 'react-native';
import Constants from 'expo-constants';

// ─── Conditional import (expo-live-activity is unavailable in Expo Go) ────────
type LA = typeof import('expo-live-activity');
let LiveActivity: LA | null = null;

if (Platform.OS === 'ios' && Constants.executionEnvironment !== 'storeClient') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    LiveActivity = require('expo-live-activity') as LA;
  } catch { /* not installed */ }
}

// ─── Module state ─────────────────────────────────────────────────────────────
let _activityId: string | undefined;

// ─── Config (static — same for every rest period) ─────────────────────────────
const CONFIG: import('expo-live-activity').LiveActivityConfig = {
  backgroundColor: '#0F0F0F',
  titleColor: '#FFFFFF',
  subtitleColor: '#9E9E9E',
  progressViewTint: '#D4F53C',
  progressViewLabelColor: '#F5F5F0',
  deepLinkUrl: '/workout/active',
  timerType: 'circular',
  padding: { horizontal: 14, top: 8, bottom: 8 },
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Start a new Live Activity for a rest period.
 *
 * If a previous activity exists, it is stopped first.
 * The stop is in its own try/catch so a stale ID never blocks the new start.
 */
export function startRestActivity(
  exerciseName: string,
  endsAtMs: number,
  setLabel?: string,
): void {
  if (!LiveActivity) return;

  // 1. Clean up any previous activity
  if (_activityId !== undefined) {
    try {
      LiveActivity.stopActivity(_activityId, {
        title: exerciseName,
        subtitle: 'Skipped',
        progressBar: { progress: 0 },
      });
    } catch { /* stale or already dismissed — ignore */ }
    _activityId = undefined;
  }

  // 2. Start fresh
  try {
    const id = LiveActivity.startActivity(
      {
        title: exerciseName,
        subtitle: setLabel ?? 'Rest',
        progressBar: { date: endsAtMs },
        dynamicIslandImageName: 'setforge_di',
      },
      CONFIG,
    );
    _activityId = id ?? undefined;
  } catch { /* best-effort */ }
}

/**
 * Update the running Live Activity (e.g. user taps +10 / −10).
 */
export function updateRestActivity(
  exerciseName: string,
  endsAtMs: number,
  setLabel?: string,
): void {
  if (!LiveActivity || _activityId === undefined) return;
  try {
    LiveActivity.updateActivity(_activityId, {
      title: exerciseName,
      subtitle: setLabel ?? 'Rest',
      progressBar: { date: endsAtMs },
      dynamicIslandImageName: 'setforge_di',
    });
  } catch { /* ignore */ }
}

/**
 * Stop the Live Activity.
 */
export function stopRestActivity(
  exerciseName: string,
  completed: boolean,
): void {
  if (!LiveActivity || _activityId === undefined) return;
  try {
    LiveActivity.stopActivity(_activityId, {
      title: exerciseName,
      subtitle: completed ? 'Done ✓' : 'Skipped',
      progressBar: { progress: completed ? 1 : 0 },
    });
  } catch { /* ignore */ }
  _activityId = undefined;
}

/** Returns true if there is a tracked activity in progress. */
export function hasActiveActivity(): boolean {
  return _activityId !== undefined;
}
