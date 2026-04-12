import Constants from 'expo-constants';
import { Platform } from 'react-native';
import i18n, { i18nReady } from '@/shared/i18n';
import exercisesJson from '@/data/exercises.json';
import { createDefaultRoutine } from '@/data/defaultRoutine';
import { prefetchRoutineGifsInBackground } from '@/shared/services/gifPrefetchService';
import {
  consumeLastStoppedWorkoutElapsedSeconds,
  getWorkoutElapsedSecondsFromForegroundService,
  startWorkoutForegroundService,
} from '@/features/workout/services/workoutForegroundService';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useRoutineStore } from '@/features/routine/store/routineStore';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import type { Exercise, AppSettings } from '@/shared/types';
import {
  exerciseRepo,
  routineRepo,
  settingsRepo,
  workoutRepo,
  setBundledExercises,
} from './repositories';

type NotificationsModule = typeof import('expo-notifications');
export let Notifications: NotificationsModule | null = null;
export const isExpoGo = Constants.executionEnvironment === 'storeClient';
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications') as NotificationsModule;
} catch {
  Notifications = null;
}

async function initializeApp(): Promise<void> {
  await i18nReady;

  const settings: AppSettings = await settingsRepo.getSettings();
  useSettingsStore.getState().setSettings(settings);
  await i18n.changeLanguage(settings.language);

  try {
    const data = exercisesJson as { exercises: Exercise[] };
    setBundledExercises(data.exercises);
    console.log(`[SetForge] exercises.json loaded - ${data.exercises.length} exercises`);
  } catch (error) {
    console.warn('exercises.json failed:', error);
    setBundledExercises([]);
  }

  const allExercises = await exerciseRepo.getExercises();
  useExerciseCacheStore.getState().setExercises(allExercises);

  const routines = await routineRepo.getRoutines();
  if (routines.length === 0) {
    const defaultRoutine = createDefaultRoutine();
    await routineRepo.saveRoutine(defaultRoutine);
    useRoutineStore.getState().setRoutines([defaultRoutine]);
    prefetchRoutineGifsInBackground([defaultRoutine]);
  } else {
    const active = routines.filter((routine) => !routine.isArchived);
    useRoutineStore.getState().setRoutines(active);
    prefetchRoutineGifsInBackground(active);
  }

  const savedSession = await workoutRepo.getActiveSession();
  if (savedSession) {
    const nativeElapsed = Platform.OS === 'android'
      ? await getWorkoutElapsedSecondsFromForegroundService()
      : null;
    const stoppedElapsed = Platform.OS === 'android' && nativeElapsed === null
      ? await consumeLastStoppedWorkoutElapsedSeconds(savedSession.sessionId)
      : null;
    const restoredSession = {
      ...savedSession,
      elapsedSeconds: nativeElapsed ?? stoppedElapsed ?? savedSession.elapsedSeconds,
    };

    useActiveSessionStore.getState().setSession(restoredSession);
    if (Platform.OS === 'android') {
      const completedSets = restoredSession.exercises.reduce(
        (acc, exercise) => acc + exercise.completedSets.filter((set) => set.completedAt > 0).length,
        0,
      );
      const startTimeMs = Date.now() - restoredSession.elapsedSeconds * 1_000;
      startWorkoutForegroundService(
        restoredSession.dayName,
        startTimeMs,
        completedSets,
        restoredSession.routineId,
        restoredSession.dayId,
        restoredSession.sessionId,
      );
    }
  }

  if (!isExpoGo && Notifications && settings.notificationsPermission === 'undetermined') {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const resolved = status === 'granted' ? 'granted' : 'denied';
      const updated: AppSettings = { ...settings, notificationsPermission: resolved };
      await settingsRepo.saveSettings(updated);
      useSettingsStore.getState().updateSetting('notificationsPermission', resolved);
    } catch {
      // best effort permission request
    }
  }
}

export const appReady: Promise<void> = (async () => {
  try {
    await initializeApp();
  } catch (error) {
    console.error('Initialization error:', error);
  }
})();
