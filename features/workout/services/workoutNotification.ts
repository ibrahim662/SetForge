/**
 * Android-only persistent workout session notification.
 *
 * Displays a non-dismissible ongoing notification in the Android status bar and
 * notification drawer while a workout session is active. The notification:
 *  - Cannot be swiped away by the user (sticky / isOngoing = true)
 *  - Survives the app being backgrounded or killed (Android notification manager
 *    persists ongoing notifications independently of the app process)
 *  - Disappears only when stopWorkoutNotificationAsync() is called (i.e. on
 *    finishSession or abandonSession)
 *  - Tapping it navigates back into the active workout screen
 *
 * iOS: Handled by Live Activity — this entire module is a no-op on iOS.
 */

import { Platform } from 'react-native';

type NotificationsModule = typeof import('expo-notifications');
let Notifications: NotificationsModule | null = null;

// Always attempt to load expo-notifications regardless of execution environment.
// The try/catch handles the rare case where the module is truly unavailable.
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications') as NotificationsModule;
} catch {
  /* expo-notifications not available in this environment */
}

// setNotificationHandler is required by expo-notifications to present
// notifications when the app is in the foreground. Without it, the first
// notification posted during an active session will be silently dropped.
if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

// v2 channel — forces Android to create a fresh channel with HIGH importance.
// Channel settings are cached by Android OS and cannot be changed after first
// creation; using a new ID guarantees the correct importance level on first run.
export const WORKOUT_NOTIF_CHANNEL_ID = 'setforge-workout-v2';
// Fixed identifier so re-posting with the same ID updates in-place (no flicker).
export const WORKOUT_NOTIF_ID = 'setforge-workout-active';

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/**
 * Creates (or ensures) the notification channel for the workout notification.
 * HIGH importance = appears in status bar + heads-up banner on first trigger.
 * Subsequent updates with the same identifier replace in-place without re-alerting.
 */
async function ensureChannelAsync(): Promise<void> {
  if (!Notifications) return;
  await Notifications.setNotificationChannelAsync(WORKOUT_NOTIF_CHANNEL_ID, {
    name: 'Active Workout',
    importance: Notifications.AndroidImportance.HIGH,
    sound: null,
    enableVibrate: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    showBadge: false,
  });
}

/**
 * Post (or update) the persistent workout notification.
 * Called when a session starts and every 60 seconds while in the foreground.
 * Re-posting with the same identifier updates the existing notification in-place.
 */
export async function startWorkoutNotificationAsync(
  dayName: string,
  elapsedSeconds: number,
  completedSets: number,
  routineId: string,
  dayId: string,
): Promise<void> {
  if (Platform.OS !== 'android' || !Notifications) return;
  try {
    await ensureChannelAsync();
    await Notifications.scheduleNotificationAsync({
      identifier: WORKOUT_NOTIF_ID,
      content: {
        title: `💪 ${dayName}`,
        body: `${formatElapsed(elapsedSeconds)} · ${completedSets} sets done`,
        sound: false,
        sticky: true,
        vibrate: [],
        color: '#D4F53C',
        priority: 'high',
        data: {
          notificationType: 'workout',
          routineId,
          dayId,
        },
      },
      trigger: { channelId: WORKOUT_NOTIF_CHANNEL_ID },
    });
    if (__DEV__) {
      console.log(`[Notification] posted — ${dayName} / ${formatElapsed(elapsedSeconds)}`);
    }
  } catch (err) {
    if (__DEV__) {
      console.error('[Notification] scheduleNotificationAsync failed:', err);
    }
  }
}

/** Alias used when updating mid-session (same implementation). */
export const updateWorkoutNotificationAsync = startWorkoutNotificationAsync;

/**
 * Cancel the persistent workout notification.
 * Called by clearSessionState (finish or abandon).
 */
export async function stopWorkoutNotificationAsync(): Promise<void> {
  if (Platform.OS !== 'android' || !Notifications) return;
  try {
    await Notifications.dismissNotificationAsync(WORKOUT_NOTIF_ID);
    if (__DEV__) console.log('[Notification] dismissed');
  } catch (err) {
    if (__DEV__) console.error('[Notification] dismiss failed:', err);
  }
}
