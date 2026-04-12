import { useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import { useRestTimerStore } from '@/features/workout/store/restTimerStore';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';
import Constants from 'expo-constants';
import {
  startRestActivity,
  updateRestActivity,
  stopRestActivity,
} from '@/features/workout/services/liveActivityService';
import { playRestCompleteBell } from '@/features/workout/services/restSoundService';
import {
  startRestInForegroundService,
  stopRestInForegroundService,
} from '@/features/workout/services/workoutForegroundService';

// expo-notifications is not available in Expo Go on Android.
type NotificationsModule = typeof import('expo-notifications');
let Notifications: NotificationsModule | null = null;
const isExpoGo = Constants.executionEnvironment === 'storeClient';
if (!isExpoGo) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Notifications = require('expo-notifications') as NotificationsModule;
  } catch { /* not available */ }
}

// ─── Android notification channel IDs ────────────────────────────────────────
const CHANNEL_TIMER = 'rest-timer';        // silent, ongoing countdown notification
// v2: forces a fresh channel to be created with bell.wav and HIGH importance.
// Android caches channel settings permanently — a new ID guarantees the correct
// sound file is wired in on first creation regardless of prior installs.
const CHANNEL_COMPLETE = 'rest-complete-v2'; // high-importance, bell sound on completion

// ─── Module-level singletons ──────────────────────────────────────────────────
// useRestTimer() is mounted in 3 places simultaneously (ActiveWorkoutScreen,
// RestTimerSheet, FloatingRestPill). Module-level vars ensure a single interval,
// single LA activity, and single notification across all instances.
let _interval: ReturnType<typeof setInterval> | null = null;
let _scheduledNotifId: string | null = null;   // pre-scheduled end-notification
let _foregroundNotifId: string | null = null;  // Android foreground ongoing notification
let _completionNotifId: string | null = null;   // delivered completion notification id
let _backgroundTimestamp: number | null = null;
let _timerEndsAt = 0;                          // wall-clock ms when timer should complete
let _hapticEnabled = false;
let _countdownBuzzEnabled = true;
let _channelsReady = false;
let _deliveryLoggingReady = false;
let _scheduledNotifSyncPromise: Promise<void> | null = null;
let _scheduledNotifDesiredVersion = 0;
let _scheduledNotifAppliedVersion = 0;
// Set label for the current rest session (exercise context shown in the LA subtitle).
// Module-level so the background handler can reuse it after a foreground dismissal.
let _currentSetLabel: string | undefined;

interface ScheduledNotifRequest {
  fireAtMs: number;
  exerciseName: string;
  reason: string;
}

interface NotificationTriggerInfo {
  channelId?: string;
  type?: string;
  date?: Date | string | number;
}

let _scheduledNotifDesiredRequest: ScheduledNotifRequest | null = null;

function restLog(_message?: string, _extra?: Record<string, unknown>): void {}

async function logOsNotificationSnapshot(_reason?: string): Promise<void> {}

function ensureOsDeliveryLogging(): void {
  if (!Notifications || _deliveryLoggingReady) return;
  _deliveryLoggingReady = true;

  Notifications.addNotificationReceivedListener((notification) => {
    const request = notification.request;
    const trigger = request.trigger as unknown as { channelId?: string; type?: string } | null;
    const deliveredChannelId = trigger?.channelId ?? 'unknown';
    if (deliveredChannelId === CHANNEL_COMPLETE && AppState.currentState === 'active') {
      void Notifications.dismissNotificationAsync(request.identifier).catch(() => {
        // Best effort. The notification may already have been dismissed.
      });
    }
  });
}

function getTriggerChannelId(trigger: unknown): string | undefined {
  const triggerInfo = trigger as NotificationTriggerInfo | null;
  return triggerInfo?.channelId;
}

async function dismissPresentedCompletionNotifications(): Promise<void> {
  if (!Notifications) return;

  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    const completionIds = presented
      .filter((entry) => getTriggerChannelId(entry.request.trigger) === CHANNEL_COMPLETE)
      .map((entry) => entry.request.identifier);

    if (completionIds.length === 0) {
      restLog('No presented rest-complete notifications to dismiss');
      return;
    }

    restLog('DISMISSING presented rest-complete notifications', {
      notificationIds: completionIds,
    });

    await Promise.all(
      completionIds.map((notificationId) => Notifications.dismissNotificationAsync(notificationId)),
    );

    restLog('DISMISSED presented rest-complete notifications', {
      notificationIds: completionIds,
    });
  } catch (error) {
    restLog('FAILED dismissing presented rest-complete notifications', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function cancelScheduledCompletionNotifications(): Promise<void> {
  if (!Notifications) return;

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const completionIds = scheduled
      .filter((entry) => getTriggerChannelId(entry.trigger) === CHANNEL_COMPLETE)
      .map((entry) => entry.identifier);

    if (completionIds.length === 0) {
      restLog('No scheduled rest-complete notifications to cancel');
      return;
    }

    restLog('CANCELLING scheduled rest-complete notifications sweep', {
      notificationIds: completionIds,
    });

    await Promise.all(
      completionIds.map((notificationId) => Notifications.cancelScheduledNotificationAsync(notificationId)),
    );

    restLog('CANCELLED scheduled rest-complete notifications sweep', {
      notificationIds: completionIds,
    });
  } catch (error) {
    restLog('FAILED cancelling scheduled rest-complete notifications sweep', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function clearGlobalInterval() {
  if (_interval) { clearInterval(_interval); _interval = null; }
}

// ─── Android notification channels ───────────────────────────────────────────
async function ensureAndroidChannels(): Promise<void> {
  if (!Notifications || Platform.OS !== 'android' || _channelsReady) return;
  _channelsReady = true;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_TIMER, {
      name: 'Rest Timer',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: undefined,
      vibrationPattern: null,
      showBadge: false,
      bypassDnd: false,
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_COMPLETE, {
      name: 'Rest Complete',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'bell.wav',   // file in android/app/src/main/res/raw/bell.wav
      vibrationPattern: [0, 200, 80, 200],
      showBadge: false,
      bypassDnd: false,
    });
  } catch { /* channels are best-effort */ }
}

// ─── Android foreground notification ─────────────────────────────────────────
// Shows a persistent notification while resting so the user can see the
// exercise name from the lock screen / shade without opening the app.
// We do NOT update it every second (no Expo foreground service API for 1s intervals).
// Instead, we show it on start and dismiss on completion/skip.
async function showAndroidForegroundNotif(exerciseName: string, totalSeconds: number): Promise<void> {
  if (!Notifications || Platform.OS !== 'android') return;
  await ensureAndroidChannels();
  try {
    restLog('SCHEDULING foreground rest notification', {
      channelId: CHANNEL_TIMER,
      exerciseName,
      totalSeconds,
    });
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u23f1 Resting\u2026',
        body: `Next up: ${exerciseName} \u00b7 ${totalSeconds}s`,
        color: '#D4F53C',
        sticky: true,
        vibrate: [],
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(),
        channelId: CHANNEL_TIMER,
      },
    });
    restLog('SCHEDULED foreground rest notification', { notificationId: id, channelId: CHANNEL_TIMER });
    _foregroundNotifId = id;
  } catch (error) {
    restLog('FAILED scheduling foreground rest notification', {
      channelId: CHANNEL_TIMER,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function dismissAndroidForegroundNotif(): Promise<void> {
  if (!Notifications || !_foregroundNotifId) return;
  try {
    restLog('DISMISSING foreground rest notification', { notificationId: _foregroundNotifId });
    await Notifications.dismissNotificationAsync(_foregroundNotifId);
    restLog('DISMISSED foreground rest notification', { notificationId: _foregroundNotifId });
    _foregroundNotifId = null;
  } catch (error) {
    restLog('FAILED dismissing foreground rest notification', {
      notificationId: _foregroundNotifId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// ─── Completion / background-schedule notifications ──────────────────────────
// Uses a DATE trigger pointing at the exact wall-clock endpoint instead of a
// TIME_INTERVAL so there is no integer-second rounding drift regardless of when
// in the tick cycle the function is called.
async function scheduleBackgroundEndNotif(
  fireAtMs: number,
  exerciseName: string,
): Promise<string | null> {
  if (!Notifications) return null;
  try {
    restLog('SCHEDULING background rest-complete notification', {
      fireAtMs,
      fireAtIso: new Date(fireAtMs).toISOString(),
      exerciseName,
      channelId: CHANNEL_COMPLETE,
    });
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest complete \ud83d\udcaa',
        body: `Time to lift \u2014 ${exerciseName} is waiting`,
        sound: Platform.OS === 'ios' ? 'bell.wav' : true,
        color: '#D4F53C',
        data: { path: '/workout/active' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(fireAtMs),
        channelId: CHANNEL_COMPLETE,
      },
    });
    restLog('SCHEDULED background rest-complete notification', {
      notificationId: id,
      fireAtMs,
      fireAtIso: new Date(fireAtMs).toISOString(),
      exerciseName,
      channelId: CHANNEL_COMPLETE,
    });
    return id;
  } catch (error) {
    restLog('FAILED scheduling background rest-complete notification', {
      fireAtMs,
      exerciseName,
      channelId: CHANNEL_COMPLETE,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

async function fireImmediateCompletionNotif(exerciseName: string): Promise<string | null> {
  if (!Notifications) return null;
  // Channel must be ready before posting — ensureAndroidChannels is idempotent.
  await ensureAndroidChannels();
  try {
    restLog('SCHEDULING immediate rest-complete notification', {
      exerciseName,
      channelId: CHANNEL_COMPLETE,
    });
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest complete \ud83d\udcaa',
        body: `Time to lift \u2014 ${exerciseName} is waiting`,
        sound: Platform.OS === 'ios' ? 'bell.wav' : true,
        color: '#D4F53C',
        data: { path: '/workout/active' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(),
        channelId: CHANNEL_COMPLETE,
      },
    });
    restLog('SCHEDULED immediate rest-complete notification', {
      notificationId: id,
      exerciseName,
      channelId: CHANNEL_COMPLETE,
    });
    return id;
  } catch {
    restLog('FAILED scheduling immediate rest-complete notification', {
      exerciseName,
      channelId: CHANNEL_COMPLETE,
    });
    return null;
  }
}

async function cancelScheduledNotif(id: string | null): Promise<void> {
  if (!Notifications || !id) {
    restLog('SKIP cancel scheduled notification (missing Notifications or id)', { id });
    return;
  }
  try {
    restLog('CANCELLING scheduled notification', { notificationId: id });
    await Notifications.cancelScheduledNotificationAsync(id);
    restLog('CANCELLED scheduled notification', { notificationId: id });
  } catch (error) {
    restLog('FAILED cancelling scheduled notification', {
      notificationId: id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function runScheduledNotifSyncLoop(): Promise<void> {
  while (_scheduledNotifAppliedVersion !== _scheduledNotifDesiredVersion) {
    const processingVersion = _scheduledNotifDesiredVersion;
    const desiredRequest = _scheduledNotifDesiredRequest;

    restLog('BEGIN serialized scheduled notification sync', {
      processingVersion,
      desiredRequest,
      trackedScheduledNotifId: _scheduledNotifId,
    });

    const trackedBefore = _scheduledNotifId;
    if (trackedBefore) {
      await cancelScheduledNotif(trackedBefore);
      if (_scheduledNotifId === trackedBefore) {
        _scheduledNotifId = null;
      }
    } else {
      restLog('No tracked scheduled notification before sync', { processingVersion });
    }

    if (processingVersion !== _scheduledNotifDesiredVersion) {
      restLog('Scheduled notification sync request changed during cancel phase; restarting', {
        processingVersion,
        latestVersion: _scheduledNotifDesiredVersion,
      });
      continue;
    }

    if (desiredRequest) {
      const nextId = await scheduleBackgroundEndNotif(
        desiredRequest.fireAtMs,
        desiredRequest.exerciseName,
      ).catch(() => null);

      if (processingVersion !== _scheduledNotifDesiredVersion) {
        restLog('Scheduled notification result superseded before commit; cancelling obsolete id', {
          processingVersion,
          latestVersion: _scheduledNotifDesiredVersion,
          obsoleteNotificationId: nextId,
          desiredRequest,
        });
        if (nextId) {
          await cancelScheduledNotif(nextId);
        }
        continue;
      }

      _scheduledNotifId = nextId;
    } else {
      _scheduledNotifId = null;
    }

    _scheduledNotifAppliedVersion = processingVersion;

    restLog('END serialized scheduled notification sync', {
      appliedVersion: _scheduledNotifAppliedVersion,
      trackedScheduledNotifId: _scheduledNotifId,
      desiredRequest,
    });

    void logOsNotificationSnapshot(
      desiredRequest
        ? `scheduled-sync-${desiredRequest.reason}`
        : 'scheduled-sync-cleared',
    );
  }
}

function ensureScheduledNotifSyncRunning(): Promise<void> {
  if (!_scheduledNotifSyncPromise) {
    _scheduledNotifSyncPromise = runScheduledNotifSyncLoop()
      .catch((error) => {
        restLog('FAILED serialized scheduled notification sync', {
          error: error instanceof Error ? error.message : String(error),
        });
      })
      .finally(() => {
        _scheduledNotifSyncPromise = null;
        if (_scheduledNotifAppliedVersion !== _scheduledNotifDesiredVersion) {
          void ensureScheduledNotifSyncRunning();
        }
      });
  }

  return _scheduledNotifSyncPromise;
}

function queueScheduledNotifSync(
  desiredRequest: Omit<ScheduledNotifRequest, 'reason'> | null,
  reason: string,
): Promise<void> {
  _scheduledNotifDesiredRequest = desiredRequest
    ? { ...desiredRequest, reason }
    : null;
  _scheduledNotifDesiredVersion += 1;

  restLog('QUEUED serialized scheduled notification sync', {
    reason,
    requestedVersion: _scheduledNotifDesiredVersion,
    desiredRequest: _scheduledNotifDesiredRequest,
    trackedScheduledNotifId: _scheduledNotifId,
  });

  return ensureScheduledNotifSyncRunning();
}

export async function dismissRestCompletionNotificationAsync(): Promise<void> {
  if (!Notifications) return;

  if (_completionNotifId) {
    try {
      restLog('DISMISSING delivered completion notification by tracked id', { notificationId: _completionNotifId });
      await Notifications.dismissNotificationAsync(_completionNotifId);
    } catch {
      /* fall through to broader dismissal */
    }
    restLog('DISMISSED delivered completion notification by tracked id', { notificationId: _completionNotifId });
    _completionNotifId = null;
  }

  if (_scheduledNotifId) {
    try {
      restLog('CANCELLING scheduled completion notification by tracked id', { notificationId: _scheduledNotifId });
      await Notifications.cancelScheduledNotificationAsync(_scheduledNotifId);
    } catch {
      /* may already be consumed or not delivered yet */
    }
    _scheduledNotifId = null;
  }

  await cancelScheduledCompletionNotifications();
  await dismissPresentedCompletionNotifications();
}

// ─── Core interval ────────────────────────────────────────────────────────────
function startGlobalInterval() {
  clearGlobalInterval();
  _interval = setInterval(() => {
    const state = useRestTimerStore.getState();
    if (!state.isActive) { clearGlobalInterval(); return; }

    // Drive completion from the single wall-clock source of truth so the
    // in-app countdown always points to the same moment as the notification.
    const remaining = Math.ceil((_timerEndsAt - Date.now()) / 1000);

    if (remaining <= 0) {
      restLog('COMPLETION event fired in interval tick', {
        triggerExerciseName: state.triggerExerciseName,
        scheduledNotifId: _scheduledNotifId,
        completionNotifId: _completionNotifId,
        foregroundNotifId: _foregroundNotifId,
        timerEndsAt: _timerEndsAt,
        now: Date.now(),
      });
      // ── Timer complete ──
      useRestTimerStore.getState().tick();
      clearGlobalInterval();

      if (_hapticEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Cancel the pre-scheduled notification (completion handled in-app)
      void queueScheduledNotifSync(null, 'interval-completion-clear');
      stopRestInForegroundService();
      void dismissAndroidForegroundNotif();
      stopRestActivity(state.triggerExerciseName, true);
      // Foreground app: play bell in-app only.
      // Background/inactive: let Android notification channel play sound.
      if (Platform.OS === 'android') {
        if (AppState.currentState === 'active') {
          restLog('COMPLETION in active app state; playing in-app bell only');
          void playRestCompleteBell();
        } else {
          restLog('COMPLETION in background/inactive app state; scheduling immediate completion notification');
          void fireImmediateCompletionNotif(state.triggerExerciseName)
            .then((id) => {
              _completionNotifId = id;
              restLog('Tracked completion notification id set from immediate scheduling', {
                completionNotifId: _completionNotifId,
              });
            });
        }
      } else {
        restLog('COMPLETION on iOS; playing in-app bell');
        void playRestCompleteBell();
      }
    } else {
      useRestTimerStore.getState().tick();

      // Countdown haptic: fire at 3s, 2s, 1s remaining
      if (_countdownBuzzEnabled && _hapticEnabled && remaining >= 1 && remaining <= 3) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }
  }, 1000);
}

export function useRestTimer() {
  const store = useRestTimerStore();
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);
  const countdownBuzzEnabled = useSettingsStore((s) => s.restTimerCountdownBuzz);

  useEffect(() => {
    _hapticEnabled = hapticEnabled;
  }, [hapticEnabled]);

  useEffect(() => {
    _countdownBuzzEnabled = countdownBuzzEnabled;
  }, [countdownBuzzEnabled]);

  // Set up Android notification channels once on mount
  useEffect(() => {
    void ensureAndroidChannels();
    ensureOsDeliveryLogging();
    void logOsNotificationSnapshot('useRestTimer-mounted');
    if (AppState.currentState === 'active') {
      void dismissRestCompletionNotificationAsync();
    }
  }, []);

  // Background/foreground handler (singleton: _backgroundTimestamp guards against
  // multiple instances processing the same transition)
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      const state = useRestTimerStore.getState();

      if (nextState === 'background' && state.isActive) {
        if (_backgroundTimestamp !== null) return;
        _backgroundTimestamp = Date.now();
        restLog('APP STATE -> background while timer active', {
          elapsedSeconds: state.elapsedSeconds,
          totalSeconds: state.totalSeconds,
          scheduledNotifId: _scheduledNotifId,
          timerEndsAt: _timerEndsAt,
        });
        clearGlobalInterval();
        void logOsNotificationSnapshot('appstate-background-before-reschedule');

        const remaining = state.totalSeconds - state.elapsedSeconds;
        if (remaining > 0) {
          // Live Activity and scheduled notification both use the same _timerEndsAt
          // so all three surfaces stay in sync even after adjustTime calls.
          startRestActivity(state.triggerExerciseName, _timerEndsAt, _currentSetLabel);
          // Reschedule with the authoritative wall-clock end time.
          await queueScheduledNotifSync(
            {
              fireAtMs: _timerEndsAt,
              exerciseName: state.triggerExerciseName,
            },
            'appstate-background-reschedule',
          );
          void logOsNotificationSnapshot('appstate-background-after-reschedule');
        }
        // Android foreground notification stays visible in the shade.

      } else if (nextState === 'active' && _backgroundTimestamp !== null) {
        restLog('APP STATE -> active from background with active rest context', {
          previousBackgroundTimestamp: _backgroundTimestamp,
          scheduledNotifId: _scheduledNotifId,
          timerEndsAt: _timerEndsAt,
        });
        const ts = _backgroundTimestamp;
        _backgroundTimestamp = null;
        await dismissRestCompletionNotificationAsync();
        void logOsNotificationSnapshot('appstate-active-before-cancel');

        // Cancel the background-scheduled notification
        void queueScheduledNotifSync(null, 'appstate-active-cancel');

        const elapsed = Math.floor((Date.now() - ts) / 1000);
        const current = useRestTimerStore.getState();
        if (current.isActive) {
          // Catch up elapsed seconds
          for (let i = 0; i < elapsed && current.elapsedSeconds + i < current.totalSeconds; i++) {
            useRestTimerStore.getState().tick();
          }
          const updated = useRestTimerStore.getState();
          const newElapsed = Math.min(current.elapsedSeconds + elapsed, current.totalSeconds);

          if (newElapsed >= current.totalSeconds) {
            restLog('Timer already expired while app was backgrounded', {
              newElapsed,
              totalSeconds: current.totalSeconds,
            });
            // Timer expired while backgrounded.
            // The background-scheduled notification already played bell.wav when
            // it was delivered — do NOT call playRestCompleteBell() here.
            if (_hapticEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            stopRestActivity(updated.triggerExerciseName, true);
            stopRestInForegroundService();
            void logOsNotificationSnapshot('appstate-active-expired-after-stop');
            // notification already played bell.wav — do not call playRestCompleteBell()
          } else {
            restLog('Timer still active after returning foreground; resuming interval', {
              newElapsed,
              totalSeconds: current.totalSeconds,
            });
            // Still running — dismiss LA so in-app UI takes over, resume interval.
            // The LA will be restarted next time the user backgrounds the app.
            stopRestActivity(updated.triggerExerciseName, false);
            startGlobalInterval();
            void logOsNotificationSnapshot('appstate-active-resumed-interval');
          }
        }
      }
    });
    return () => sub.remove();
  }, []); // stable — all state via module-level vars / Zustand getState()

  const start = useCallback(async (totalSeconds: number, exerciseName: string, setLabel?: string) => {
    _currentSetLabel = setLabel; // cache for background-handler restarts

    // Single source of truth for when this rest period ends.
    _timerEndsAt = Date.now() + totalSeconds * 1000;
    restLog('START rest timer requested', {
      totalSeconds,
      exerciseName,
      setLabel,
      timerEndsAt: _timerEndsAt,
      timerEndsAtIso: new Date(_timerEndsAt).toISOString(),
      existingScheduledNotifId: _scheduledNotifId,
    });

    store.startTimer(totalSeconds, exerciseName);
    startGlobalInterval();

    // Live Activity and notification both reference the same _timerEndsAt.
    startRestActivity(exerciseName, _timerEndsAt, setLabel);

    // Android: tell the foreground service to show a rest timer countdown.
    // On iOS/Expo Go, this is a no-op and the Live Activity handles visibility.
    startRestInForegroundService(_timerEndsAt, exerciseName);

    // Pre-schedule the completion notification to fire at the exact wall-clock
    // expiry time. This fires even if the app is killed before the timer ends.
    await queueScheduledNotifSync(
      {
        fireAtMs: _timerEndsAt,
        exerciseName,
      },
      'start',
    );
    void logOsNotificationSnapshot('start-after-schedule');
    restLog('START rest timer completed setup', {
      scheduledNotifId: _scheduledNotifId,
      foregroundNotifId: _foregroundNotifId,
      completionNotifId: _completionNotifId,
      timerEndsAt: _timerEndsAt,
    });
  }, [store]);

  const skip = useCallback(() => {
    const exerciseName = useRestTimerStore.getState().triggerExerciseName;
    restLog('SKIP rest timer requested', {
      exerciseName,
      scheduledNotifId: _scheduledNotifId,
      foregroundNotifId: _foregroundNotifId,
      completionNotifId: _completionNotifId,
      timerEndsAt: _timerEndsAt,
    });
    clearGlobalInterval();
    store.skipTimer();
    void queueScheduledNotifSync(null, 'skip');
    stopRestActivity(exerciseName, false);
    stopRestInForegroundService();
    void logOsNotificationSnapshot('skip-after-stop');
  }, [store]);

  const clear = useCallback(() => {
    const exerciseName = useRestTimerStore.getState().triggerExerciseName;
    restLog('CLEAR rest timer requested', {
      exerciseName,
      scheduledNotifId: _scheduledNotifId,
      foregroundNotifId: _foregroundNotifId,
      completionNotifId: _completionNotifId,
      timerEndsAt: _timerEndsAt,
    });
    clearGlobalInterval();
    store.reset();
    // Reset the wall-clock end time so there is no carry-over into the next session.
    _timerEndsAt = 0;
    void queueScheduledNotifSync(null, 'clear');
    stopRestActivity(exerciseName, false);
    stopRestInForegroundService();
    void logOsNotificationSnapshot('clear-after-stop');
  }, [store]);

  const adjustTime = useCallback((delta: number) => {
    const state = useRestTimerStore.getState();
    if (!state.isActive) return;
    restLog('ADJUST rest timer requested', {
      delta,
      previousTimerEndsAt: _timerEndsAt,
      previousScheduledNotifId: _scheduledNotifId,
      triggerExerciseName: state.triggerExerciseName,
    });

    // Shift the single wall-clock end time — this is the only change that matters.
    // Clamp so _timerEndsAt is always at least 1s in the future.
    _timerEndsAt = Math.max(Date.now() + 1000, _timerEndsAt + delta * 1000);

    // Keep the Zustand totalSeconds in sync so the progress ring denominator
    // and the store-derived elapsedSeconds remain consistent.
    store.adjustTime(delta);

    // Reschedule the notification to the new endpoint.
    void queueScheduledNotifSync(
      {
        fireAtMs: _timerEndsAt,
        exerciseName: state.triggerExerciseName,
      },
      'adjustTime',
    ).then(() => {
      void logOsNotificationSnapshot('adjust-after-reschedule');
      restLog('ADJUST rest timer rescheduled completion notification', {
        scheduledNotifId: _scheduledNotifId,
        timerEndsAt: _timerEndsAt,
        timerEndsAtIso: new Date(_timerEndsAt).toISOString(),
      });
    });

    // Keep the Live Activity end time in sync.
    updateRestActivity(state.triggerExerciseName, _timerEndsAt);

    // Tell the Android foreground service about the new endpoint so the
    // notification countdown reflects the adjusted time immediately.
    startRestInForegroundService(_timerEndsAt, state.triggerExerciseName);
  }, [store]);

  // Cleanup on unmount — only kill interval if timer is inactive
  useEffect(() => {
    return () => {
      if (!useRestTimerStore.getState().isActive) {
        clearGlobalInterval();
      }
    };
  }, []);

  return {
    totalSeconds: store.totalSeconds,
    elapsedSeconds: store.elapsedSeconds,
    isActive: store.isActive,
    isExpanded: store.isExpanded,
    triggerExerciseName: store.triggerExerciseName,
    // Derive remaining time from the wall-clock end time when active so all
    // surfaces — in-app countdown, notification, Live Activity — are in sync.
    remainingSeconds: store.isActive
      ? Math.max(0, Math.round((_timerEndsAt - Date.now()) / 1000))
      : Math.max(0, store.totalSeconds - store.elapsedSeconds),
    progress: store.totalSeconds > 0 ? store.elapsedSeconds / store.totalSeconds : 0,
    start,
    skip,
    clear,
    adjustTime,
    toggleExpanded: store.toggleExpanded,
    setExpanded: store.setExpanded,
  };
}
