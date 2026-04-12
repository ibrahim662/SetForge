/**
 * Android-only persistent workout session notification.
 *
 * Displays a non-dismissible ongoing notification in the Android status bar and
 * notification drawer while a workout session is active. The notification:
 *  - Cannot be swiped away by the user (sticky / isOngoing = true)
 *  - Updates every second via WorkoutForegroundService's native Handler loop
 *    (direct NotificationManager.notify — no expo-notifications throttling)
 *  - Survives the app being backgrounded
 *  - Disappears only when stopWorkoutNotificationAsync() is called (i.e. on
 *    finishSession or abandonSession)
 *  - Tapping it navigates back into the active workout screen
 *
 * iOS: Handled by Live Activity — this entire module is a no-op on iOS.
 */

import { Platform } from 'react-native';
import {
  startWorkoutForegroundService,
  updateWorkoutForegroundSets,
  stopWorkoutForegroundService,
} from './workoutForegroundService';

// expo-notifications is still needed for its setNotificationHandler —
// the rest timer END notification is delivered via expo-notifications and
// must be presentable while the app is in the foreground.
type NotificationsModule = typeof import('expo-notifications');
let Notifications: NotificationsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications') as NotificationsModule;
} catch { /* expo-notifications not available */ }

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

/**
 * Start the persistent workout notification (Android foreground service).
 * `elapsedSeconds` is converted to an absolute startTimeMs so the native
 * service can maintain an accurate 1-second tick without JS involvement.
 */
export async function startWorkoutNotificationAsync(
  dayName: string,
  elapsedSeconds: number,
  completedSets: number,
  routineId: string,
  dayId: string,
  sessionId: string,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  const startTimeMs = Date.now() - elapsedSeconds * 1_000;
  startWorkoutForegroundService(dayName, startTimeMs, completedSets, routineId, dayId, sessionId);
}

/**
 * Update only the completed-sets counter in the live notification.
 * The native service handles elapsed time on its own tick loop.
 */
export async function updateWorkoutNotificationAsync(
  _dayName: string,
  _elapsedSeconds: number,
  completedSets: number,
  _routineId: string,
  _dayId: string,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  updateWorkoutForegroundSets(completedSets);
}

/**
 * Stop the foreground service and dismiss the notification.
 * Called by clearSessionState (finish or abandon).
 */
export async function stopWorkoutNotificationAsync(): Promise<void> {
  if (Platform.OS !== 'android') return;
  stopWorkoutForegroundService();
}

