import React, { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import {
  BarlowCondensed_500Medium,
  BarlowCondensed_700Bold,
} from '@expo-google-fonts/barlow-condensed';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider } from '@/shared/design/theme';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import {
  RepositoryProvider,
  type Repositories,
} from '@/shared/context/RepositoryContext';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AppSplash } from '@/shared/components/AppSplash';
import { ExerciseDetailSheet } from '@/shared/components/ExerciseDetailSheet';
import { MmkvWorkoutRepository } from '@/features/workout/repository/MmkvWorkoutRepository';
import { MmkvRoutineRepository } from '@/features/routine/repository/MmkvRoutineRepository';
import {
  MmkvExerciseRepository,
  setBundledExercises,
} from '@/features/library/repository/MmkvExerciseRepository';
import { MmkvBodyRepository } from '@/features/body/repository/MmkvBodyRepository';
import { MmkvSettingsRepository } from '@/features/settings/repository/MmkvSettingsRepository';
import { MmkvProgressRepository } from '@/features/progress/repository/MmkvProgressRepository';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useRoutineStore } from '@/features/routine/store/routineStore';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { createDefaultRoutine } from '@/data/defaultRoutine';
import exercisesJson from '@/data/exercises.json';
import type { Exercise, AppSettings } from '@/shared/types';

import i18n, { i18nReady } from '@/shared/i18n';
import '../global.css';

// ─── Notifications (loaded unconditionally — works in all build types) ─────
type NotificationsModule = typeof import('expo-notifications');
let Notifications: NotificationsModule | null = null;
const isExpoGo = Constants.executionEnvironment === 'storeClient';
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications') as NotificationsModule;
} catch { /* expo-notifications not available */ }

SplashScreen.preventAutoHideAsync();

// Create repo singletons
const workoutRepo = new MmkvWorkoutRepository();
const routineRepo = new MmkvRoutineRepository();
const exerciseRepo = new MmkvExerciseRepository();
const bodyRepo = new MmkvBodyRepository();
const settingsRepo = new MmkvSettingsRepository();
const progressRepo = new MmkvProgressRepository();

const repos: Repositories = {
  workout: workoutRepo,
  routine: routineRepo,
  exercise: exerciseRepo,
  body: bodyRepo,
  settings: settingsRepo,
  progress: progressRepo,
};

// Module-level init — runs before the component tree mounts so translations
// and settings are guaranteed ready on the first render frame.
async function initializeApp(): Promise<void> {
  // Guarantee translations are loaded synchronously before any render
  await i18nReady;

  const settings: AppSettings = await settingsRepo.getSettings();
  useSettingsStore.getState().setSettings(settings);
  // Apply saved language — i18n init'd with device lang, user may have changed it
  await i18n.changeLanguage(settings.language);

  try {
    const data = exercisesJson as { exercises: Exercise[] };
    setBundledExercises(data.exercises);
    console.log(`[SetForge] exercises.json loaded — ${data.exercises.length} exercises`);
  } catch (e) {
    console.warn('exercises.json failed:', e);
    setBundledExercises([]);
  }

  const allExercises = await exerciseRepo.getExercises();
  useExerciseCacheStore.getState().setExercises(allExercises);

  const routines = await routineRepo.getRoutines();
  if (routines.length === 0) {
    const defaultRoutine = createDefaultRoutine();
    await routineRepo.saveRoutine(defaultRoutine);
    useRoutineStore.getState().setRoutines([defaultRoutine]);
  } else {
    useRoutineStore.getState().setRoutines(routines.filter((r) => !r.isArchived));
  }

  // Request notification permissions once, store result
  if (!isExpoGo && Notifications && settings.notificationsPermission === 'undetermined') {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const resolved = status === 'granted' ? 'granted' : 'denied';
      const updated: AppSettings = { ...settings, notificationsPermission: resolved };
      await settingsRepo.saveSettings(updated);
      useSettingsStore.getState().updateSetting('notificationsPermission', resolved);
    } catch { /* permissions are best-effort */ }
  }
}

const _appReady: Promise<void> = (async () => {
  try {
    await initializeApp();
  } catch (error) {
    console.error('Initialization error:', error);
  }
})();

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const theme = useSettingsStore((s) => s.theme);
  const router = useRouter();

  // Navigate to active workout when user taps a rest-complete notification,
  // but only when a session is actually in progress.
  useEffect(() => {
    if (isExpoGo || !Notifications) return;
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      // Workout notification: routineId + dayId are baked into the data payload so
      // navigation works even if the app was killed and the session store is empty.
      if (
        data?.notificationType === 'workout' &&
        typeof data.routineId === 'string' &&
        typeof data.dayId === 'string'
      ) {
        router.navigate({
          pathname: '/workout/active',
          params: { routineId: data.routineId, dayId: data.dayId },
        });
        return;
      }
      // Rest timer notification or any other — navigate to active workout if
      // a session is in progress (works only when the app is still in memory).
      const session = useActiveSessionStore.getState().session;
      if (session) {
        router.navigate({
          pathname: '/workout/active',
          params: { routineId: session.routineId, dayId: session.dayId },
        });
      }
    });
    return () => sub.remove();
  }, [router]);

  const [fontsLoaded] = useFonts({
    DM_Sans_400Regular: DMSans_400Regular,
    DM_Sans_500Medium: DMSans_500Medium,
    DM_Sans_700Bold: DMSans_700Bold,
    DM_Mono_400Regular: DMMono_400Regular,
    DM_Mono_500Medium: DMMono_500Medium,
    BarlowCondensed_500Medium,
    BarlowCondensed_700Bold,
  });

  useEffect(() => {
    let active = true;
    void _appReady.then(() => {
      if (active) setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded && isReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isReady]);

  if (!fontsLoaded || !isReady) {
    return null;
  }

  if (showSplash) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AppSplash onDone={() => setShowSplash(false)} />
      </GestureHandlerRootView>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <RepositoryProvider repos={repos}>
            <ThemeProvider mode={theme}>
              <BottomSheetModalProvider>
              <StatusBar style="auto" />
              <ExerciseDetailSheet />
              <Stack
                screenOptions={{
                  headerShown: false,
                  // ios_from_right = native UIKit parallax push — guaranteed to animate
                  // and feels like every premium iOS fitness app
                  animation: 'ios_from_right',
                  gestureEnabled: true,
                  gestureDirection: 'horizontal',
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen
                  name="workout/active"
                  options={{
                    presentation: 'card',
                    animation: 'slide_from_bottom',
                    gestureEnabled: false,
                  }}
                />
                <Stack.Screen
                  name="workout/summary"
                  options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                  }}
                />
                <Stack.Screen
                  name="routine/new"
                  options={{
                    presentation: 'modal',
                    animation: 'slide_from_bottom',
                  }}
                />
                <Stack.Screen
                  name="routine/[id]"
                  options={{
                    presentation: 'modal',
                    animation: 'slide_from_bottom',
                  }}
                />
                <Stack.Screen
                  name="routine/ai-import"
                  options={{
                    presentation: 'modal',
                    animation: 'slide_from_bottom',
                  }}
                />
                <Stack.Screen
                  name="exercise/[id]"
                  options={{
                    presentation: 'formSheet',
                    animation: 'slide_from_bottom',
                  }}
                />
              </Stack>
              </BottomSheetModalProvider>
            </ThemeProvider>
          </RepositoryProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
