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
const CHANNEL_TIMER = 'rest-timer';      // silent, ongoing countdown notification
const CHANNEL_COMPLETE = 'rest-complete'; // high-importance, bell sound on completion

// ─── Module-level singletons ──────────────────────────────────────────────────
// useRestTimer() is mounted in 3 places simultaneously (ActiveWorkoutScreen,
// RestTimerSheet, FloatingRestPill). Module-level vars ensure a single interval,
// single LA activity, and single notification across all instances.
let _interval: ReturnType<typeof setInterval> | null = null;
let _scheduledNotifId: string | null = null;   // background end-notification
let _foregroundNotifId: string | null = null;  // Android foreground ongoing notification
let _backgroundTimestamp: number | null = null;
let _hapticEnabled = false;
let _channelsReady = false;
// Set label for the current rest session (exercise context shown in the LA subtitle).
// Module-level so the background handler can reuse it after a foreground dismissal.
let _currentSetLabel: string | undefined;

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
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '\u23f1 Resting\u2026',
        body: `Next up: ${exerciseName} \u00b7 ${totalSeconds}s`,
        color: '#D4F53C',
        sticky: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(),
        channelId: CHANNEL_TIMER,
      },
    });
    _foregroundNotifId = id;
  } catch { /* best-effort */ }
}

async function dismissAndroidForegroundNotif(): Promise<void> {
  if (!Notifications || !_foregroundNotifId) return;
  try {
    await Notifications.dismissNotificationAsync(_foregroundNotifId);
    _foregroundNotifId = null;
  } catch { /* ignore */ }
}

// ─── Completion / background-schedule notifications ──────────────────────────
async function scheduleBackgroundEndNotif(
  seconds: number,
  exerciseName: string,
): Promise<string | null> {
  if (!Notifications) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest complete \ud83d\udcaa',
        body: `Time to lift \u2014 ${exerciseName} is waiting`,
        sound: Platform.OS === 'ios' ? 'bell.wav' : true,
        color: '#D4F53C',
        data: { path: '/workout/active' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: CHANNEL_COMPLETE,
      },
    });
  } catch { return null; }
}

async function fireImmediateCompletionNotif(exerciseName: string): Promise<void> {
  if (!Notifications) return;
  try {
    await Notifications.scheduleNotificationAsync({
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
  } catch { /* ignore */ }
}

async function cancelScheduledNotif(id: string | null): Promise<void> {
  if (!Notifications || !id) return;
  try { await Notifications.cancelScheduledNotificationAsync(id); } catch { /* ignore */ }
}

// ─── Core interval ────────────────────────────────────────────────────────────
function startGlobalInterval() {
  clearGlobalInterval();
  _interval = setInterval(() => {
    const state = useRestTimerStore.getState();
    if (!state.isActive) { clearGlobalInterval(); return; }

    const next = state.elapsedSeconds + 1;
    if (next >= state.totalSeconds) {
      // ── Timer complete ──
      useRestTimerStore.getState().tick();
      clearGlobalInterval();

      if (_hapticEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Fire completion notification, dismiss ongoing notifs, play bell, stop LA
      void fireImmediateCompletionNotif(state.triggerExerciseName);
      void cancelScheduledNotif(_scheduledNotifId);
      _scheduledNotifId = null;
      void dismissAndroidForegroundNotif();
      stopRestActivity(state.triggerExerciseName, true);
      void playRestCompleteBell();
    } else {
      useRestTimerStore.getState().tick();
    }
  }, 1000);
}

export function useRestTimer() {
  const store = useRestTimerStore();
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);

  useEffect(() => {
    _hapticEnabled = hapticEnabled;
  }, [hapticEnabled]);

  // Set up Android notification channels once on mount
  useEffect(() => {
    void ensureAndroidChannels();
  }, []);

  // Background/foreground handler (singleton: _backgroundTimestamp guards against
  // multiple instances processing the same transition)
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      const state = useRestTimerStore.getState();

      if (nextState === 'background' && state.isActive) {
        if (_backgroundTimestamp !== null) return;
        _backgroundTimestamp = Date.now();
        clearGlobalInterval();

        const remaining = state.totalSeconds - state.elapsedSeconds;
        if (remaining > 0) {
          // Update (or start) the Live Activity with corrected end time
          const endsAtMs = Date.now() + remaining * 1000;
          startRestActivity(state.triggerExerciseName, endsAtMs, _currentSetLabel);
          // Schedule a notification to fire when rest ends
          const id = await scheduleBackgroundEndNotif(remaining, state.triggerExerciseName).catch(() => null);
          _scheduledNotifId = id;
        }
        // Android foreground notification stays visible in the shade.

      } else if (nextState === 'active' && _backgroundTimestamp !== null) {
        const ts = _backgroundTimestamp;
        _backgroundTimestamp = null;

        // Cancel the background-scheduled notification
        void cancelScheduledNotif(_scheduledNotifId);
        _scheduledNotifId = null;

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
            // Timer expired while backgrounded.
            // The background-scheduled notification already played bell.wav when
            // it was delivered — do NOT call playRestCompleteBell() here, as that
            // would produce a second bell every time the user taps the notification.
            if (_hapticEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            stopRestActivity(updated.triggerExerciseName, true);
            void dismissAndroidForegroundNotif();
            // notification already played bell.wav — do not call playRestCompleteBell()
          } else {
            // Still running — dismiss LA so in-app UI takes over, resume interval.
            // The LA will be restarted next time the user backgrounds the app.
            stopRestActivity(updated.triggerExerciseName, false);
            startGlobalInterval();
          }
        }
      }
    });
    return () => sub.remove();
  }, []); // stable — all state via module-level vars / Zustand getState()

  const start = useCallback((totalSeconds: number, exerciseName: string, setLabel?: string) => {
    _currentSetLabel = setLabel; // cache for background-handler restarts
    store.startTimer(totalSeconds, exerciseName);
    startGlobalInterval();
    // iOS: start Live Activity with native countdown
    const endsAtMs = Date.now() + totalSeconds * 1000;
    startRestActivity(exerciseName, endsAtMs, setLabel);
    // Android: show persistent foreground notification
    void showAndroidForegroundNotif(exerciseName, totalSeconds);
  }, [store]);

  const skip = useCallback(() => {
    const exerciseName = useRestTimerStore.getState().triggerExerciseName;
    clearGlobalInterval();
    store.skipTimer();
    void cancelScheduledNotif(_scheduledNotifId);
    _scheduledNotifId = null;
    stopRestActivity(exerciseName, false);
    void dismissAndroidForegroundNotif();
  }, [store]);

  const clear = useCallback(() => {
    const exerciseName = useRestTimerStore.getState().triggerExerciseName;
    clearGlobalInterval();
    store.reset();
    void cancelScheduledNotif(_scheduledNotifId);
    _scheduledNotifId = null;
    stopRestActivity(exerciseName, false);
    void dismissAndroidForegroundNotif();
  }, [store]);

  const adjustTime = useCallback((delta: number) => {
    store.adjustTime(delta);
    // Update Live Activity end date to reflect the new total
    const state = useRestTimerStore.getState();
    if (state.isActive) {
      const remaining = Math.max(0, state.totalSeconds - state.elapsedSeconds);
      updateRestActivity(state.triggerExerciseName, Date.now() + remaining * 1000);
    }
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
    remainingSeconds: Math.max(0, store.totalSeconds - store.elapsedSeconds),
    progress: store.totalSeconds > 0 ? store.elapsedSeconds / store.totalSeconds : 0,
    start,
    skip,
    clear,
    adjustTime,
    toggleExpanded: store.toggleExpanded,
    setExpanded: store.setExpanded,
  };
}
