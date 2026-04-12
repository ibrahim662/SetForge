/**
 * JavaScript bridge to WorkoutForegroundService (Android only).
 *
 * The native service owns the 1-second notification tick loop, so JS only
 * needs to call:
 *   startWorkoutForegroundService   — when a session begins (or is recovered)
 *   updateWorkoutForegroundSets     — when the completed-sets count changes
 *   stopWorkoutForegroundService    — when the session ends or is abandoned
 *
 * All calls are silent no-ops on iOS and when the native module is absent.
 */
import { NativeModules, Platform } from 'react-native';
import { storage } from '@/shared/storage/mmkv';

const WorkoutService: {
  startService(
    dayName: string,
    startTimeMs: number,
    completedSets: number,
    routineId: string,
    dayId: string,
    sessionId: string,
  ): void;
  updateSets(completedSets: number): void;
  stopService(): void;
  startRest(restEndsAtMs: number, exerciseName: string): void;
  stopRest(): void;
  getWorkoutElapsedSeconds(): Promise<number>;
  consumeLastStoppedElapsedSeconds(sessionId: string): Promise<number>;
} | null = NativeModules.WorkoutService ?? null;

if (__DEV__) {
  console.log('[FGService] NativeModules.WorkoutService present:', WorkoutService !== null);
}

const BATTERY_PROMPT_KEY = 'sf_battery_prompt_shown';
const BATTERY_PROMPT_LAST_ASKED_AT_KEY = 'sf_battery_prompt_last_asked_at';
const BATTERY_PROMPT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function startWorkoutForegroundService(
  dayName: string,
  startTimeMs: number,
  completedSets: number,
  routineId: string,
  dayId: string,
  sessionId: string,
): void {
  if (Platform.OS !== 'android' || !WorkoutService) {
    if (__DEV__) console.log('[FGService] startWorkoutForegroundService — skipped (OS=%s hasModule=%s)', Platform.OS, WorkoutService !== null);
    return;
  }
  if (__DEV__) console.log('[FGService] startWorkoutForegroundService — calling native → dayName=%s startTimeMs=%d sets=%d', dayName, startTimeMs, completedSets);
  WorkoutService.startService(dayName, startTimeMs, completedSets, routineId, dayId, sessionId);
}

export function updateWorkoutForegroundSets(completedSets: number): void {
  if (Platform.OS !== 'android' || !WorkoutService) return;
  if (__DEV__) console.log('[FGService] updateWorkoutForegroundSets — sets=%d', completedSets);
  WorkoutService.updateSets(completedSets);
}

export function stopWorkoutForegroundService(): void {
  if (Platform.OS !== 'android' || !WorkoutService) return;
  if (__DEV__) console.log('[FGService] stopWorkoutForegroundService — calling native stop');
  WorkoutService.stopService();
}

/**
 * Passes the rest-timer endpoint to the foreground service so the
 * notification shows a live countdown (e.g. "⏱ 42s — Legs A").
 * The service's 1-second tick loop handles the native update.
 */
export function startRestInForegroundService(restEndsAtMs: number, exerciseName: string): void {
  if (Platform.OS !== 'android' || !WorkoutService) return;
  if (__DEV__) console.log('[FGService] startRestInForegroundService — restEndsAtMs=%d exercise=%s', restEndsAtMs, exerciseName);
  WorkoutService.startRest?.(restEndsAtMs, exerciseName);
}

/** Clears rest state from the foreground service — reverts to workout display. */
export function stopRestInForegroundService(): void {
  if (Platform.OS !== 'android' || !WorkoutService) return;
  if (__DEV__) console.log('[FGService] stopRestInForegroundService');
  WorkoutService.stopRest?.();
}

/** Returns elapsed workout seconds from the native foreground service ticker. */
export async function getWorkoutElapsedSecondsFromForegroundService(): Promise<number | null> {
  if (Platform.OS !== 'android' || !WorkoutService?.getWorkoutElapsedSeconds) return null;
  try {
    const elapsed = await WorkoutService.getWorkoutElapsedSeconds();
    return Number.isFinite(elapsed) && elapsed >= 0 ? Math.floor(elapsed) : null;
  } catch {
    return null;
  }
}

export async function consumeLastStoppedWorkoutElapsedSeconds(sessionId: string): Promise<number | null> {
  if (Platform.OS !== 'android' || !WorkoutService?.consumeLastStoppedElapsedSeconds) return null;
  try {
    const elapsed = await WorkoutService.consumeLastStoppedElapsedSeconds(sessionId);
    return Number.isFinite(elapsed) && elapsed >= 0 ? Math.floor(elapsed) : null;
  } catch {
    return null;
  }
}

/** Returns true when the battery prompt is eligible to show (max once per 24h until accepted). */
export function shouldShowBatteryOptimizationPrompt(): boolean {
  if (Platform.OS !== 'android') return false;
  if (storage.contains(BATTERY_PROMPT_KEY)) return false;

  const lastAskedAtRaw = storage.getString(BATTERY_PROMPT_LAST_ASKED_AT_KEY);
  const lastAskedAt = lastAskedAtRaw ? Number(lastAskedAtRaw) : 0;
  if (!lastAskedAt) return true;

  return Date.now() - lastAskedAt >= BATTERY_PROMPT_COOLDOWN_MS;
}

/** Persists that the user opened battery settings; prompt should never show again. */
export function markBatteryOptimizationPromptHandled(): void {
  if (Platform.OS !== 'android') return;
  storage.set(BATTERY_PROMPT_KEY, true);
}

/** Persists that the user deferred the prompt; may reappear after cooldown. */
export function markBatteryOptimizationPromptDeferred(): void {
  if (Platform.OS !== 'android') return;
  storage.set(BATTERY_PROMPT_LAST_ASKED_AT_KEY, Date.now());
}
