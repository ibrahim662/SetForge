import { useCallback, useRef, useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { generateId } from '@/shared/utils/generateId';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { useWorkoutRepository, useRoutineRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { calculateE1RM } from '@/shared/utils/prDetection';
import {
  startWorkoutNotificationAsync,
  updateWorkoutNotificationAsync,
  stopWorkoutNotificationAsync,
} from '@/features/workout/services/workoutNotification';
import {
  consumeLastStoppedWorkoutElapsedSeconds,
  getWorkoutElapsedSecondsFromForegroundService,
  updateWorkoutForegroundSets,
} from '@/features/workout/services/workoutForegroundService';
import type {
  WorkoutDay,
  ActiveExercise,
  ActiveSessionState,
  WorkoutSession,
  LoggedExercise,
  LoggedSet,
} from '@/shared/types';
import { calculateTotalVolume } from '@/shared/utils/volumeCalc';

export function useActiveSession() {
  const store = useActiveSessionStore();
  const workoutRepo = useWorkoutRepository();
  const routineRepo = useRoutineRepository();
  const settings = useSettingsStore();
  const { clear: clearRestTimer } = useRestTimer();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backgroundTimestamp = useRef<number | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Timer management
  const startTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    timerRef.current = setInterval(() => {
      const session = useActiveSessionStore.getState().session;
      if (session) {
        const next = session.elapsedSeconds + 1;
        useActiveSessionStore.getState().updateElapsed(next);
        // Native foreground service updates elapsed time on its own 1s tick.
        // No JS-driven notification update needed here.
      }
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Cleanup timer on hook unmount to prevent orphaned intervals
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  // Background/foreground handling
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        backgroundTimestamp.current = Date.now();
        stopTimer();
        // Auto-save on background
        const session = useActiveSessionStore.getState().session;
        if (session) {
          workoutRepo.saveActiveSession(session);
        }
      } else if (nextState === 'active' && backgroundTimestamp.current) {
        const elapsed = Math.floor(
          (Date.now() - backgroundTimestamp.current) / 1000,
        );
        backgroundTimestamp.current = null;
        const session = useActiveSessionStore.getState().session;
        if (session) {
          const newElapsed = session.elapsedSeconds + elapsed;
          useActiveSessionStore.getState().updateElapsed(newElapsed);
          startTimer();
          // Update the set count in the foreground service notification on resume.
          if (Platform.OS === 'android') {
            const completedSets = session.exercises.reduce(
              (acc, ex) => acc + ex.completedSets.filter((s) => s.completedAt > 0).length,
              0,
            );
            updateWorkoutForegroundSets(completedSets);
          }
        }
      }
    });

    return () => sub.remove();
  }, [startTimer, stopTimer, workoutRepo]);

  // Auto-save every 30 seconds
  useEffect(() => {
    autoSaveRef.current = setInterval(() => {
      const session = useActiveSessionStore.getState().session;
      if (session) {
        workoutRepo.saveActiveSession(session);
      }
    }, 30000);

    return () => {
      if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    };
  }, [workoutRepo]);

  const startSession = useCallback(
    async (
      routineId: string,
      routineName: string,
      day: WorkoutDay,
    ) => {
      // Check for existing active session
      const existing = await workoutRepo.getActiveSession();
      // Resume path: existing session, same routine+day — restore without re-seeding.
      if (
        existing &&
        existing.routineId === routineId &&
        existing.dayId === day.id
      ) {
        const nativeElapsed = await getWorkoutElapsedSecondsFromForegroundService();
        const stoppedElapsed = nativeElapsed === null
          ? await consumeLastStoppedWorkoutElapsedSeconds(existing.sessionId)
          : null;
        const restoredElapsed = nativeElapsed ?? stoppedElapsed ?? existing.elapsedSeconds;
        const restoredSession: ActiveSessionState = {
          ...existing,
          elapsedSeconds: restoredElapsed,
        };

        store.setSession(restoredSession);
        startTimer();
        if (Platform.OS === 'android') {
          const completedSets = restoredSession.exercises.reduce(
            (acc, ex) => acc + ex.completedSets.filter((s) => s.completedAt > 0).length,
            0,
          );
          void startWorkoutNotificationAsync(
            restoredSession.dayName, restoredSession.elapsedSeconds, completedSets,
            restoredSession.routineId, restoredSession.dayId, restoredSession.sessionId,
          );
        }
        return restoredSession;
      }

      // Always look up the most recent logged sets for each exercise across ALL sessions
      // by exerciseId — no routine or day constraints. This ensures consistent pre-fill
      // whether the exercise was done on this day, a different day, or a different routine.
      const exercises: ActiveExercise[] = await Promise.all(day.exercises.map(async (et) => {
        let completedPrevSets: LoggedSet[] = [];
        let prevNotes = et.notes;
        let prevNotesPinned = false;

        if (et.exerciseId) {
          const prevData = await workoutRepo.getLastLoggedSetsForExercise(et.exerciseId);
          if (prevData && prevData.sets.length > 0) {
            completedPrevSets = prevData.sets.map((s) => ({
              id: '',
              weightKg: s.weightKg,
              reps: s.reps,
              completedAt: 1, // non-zero so the slot-count logic below keeps them
              isPR: false,
              isWarmup: s.isWarmup,
              setType: s.setType as LoggedSet['setType'],
            }));
            prevNotes = prevData.notes || et.notes;
            prevNotesPinned = prevData.notesPinned;
          }
        }

        // Set count comes from the previous session's completed sets when
        // available; falls back to the routine template only when there is no
        // prior session for this exercise.
        const slotCount = completedPrevSets.length > 0 ? completedPrevSets.length : et.sets;

        // Build initial sets: carry over weight/reps from the previous session
        // so the inputs are pre-filled, but completedAt is 0 so they count as
        // incomplete. Set-type and warmup flag are also preserved.
        const initialSets: LoggedSet[] = completedPrevSets.length > 0
          ? completedPrevSets.map((prevSet) => ({
              id: generateId(),
              weightKg: prevSet.weightKg,
              reps: prevSet.reps,
              completedAt: 0,
              isPR: false,
              isWarmup: prevSet.isWarmup,
              setType: prevSet.setType,
            }))
          : Array.from({ length: slotCount }, () => ({
              id: generateId(),
              weightKg: 0,
              reps: 0,
              completedAt: 0,
              isPR: false,
              isWarmup: false,
            }));

        const firstPrevSet = completedPrevSets[0];

        return {
          id: et.id,
          exerciseId: et.exerciseId,
          exerciseName: et.exerciseName,
          muscleGroup: et.muscleGroup,
          gifUrl: et.gifUrl,
          notes: prevNotes,
          notesPinned: prevNotesPinned,
          targetSets: et.sets,
          targetRepsMin: et.repsMin,
          targetRepsMax: et.repsMax,
          targetWeightKg: et.defaultWeightKg,
          restSeconds: et.restSeconds ?? useSettingsStore.getState().defaultRestSeconds,
          order: et.order,
          prefillWeightKg: firstPrevSet?.weightKg ?? null,
          prefillReps: firstPrevSet?.reps ?? null,
          prefillSets: completedPrevSets.length > 0
            ? completedPrevSets.map((s) => ({ weightKg: s.weightKg, reps: s.reps }))
            : undefined,
          completedSets: initialSets,
          skipped: false,
        };
      }));

      const session: ActiveSessionState = {
        sessionId: generateId(),
        routineId,
        dayId: day.id,
        routineName,
        dayName: day.name,
        startedAt: Date.now(),
        elapsedSeconds: 0,
        exercises,
        currentExerciseIndex: 0,
      };

      store.setSession(session);
      await workoutRepo.saveActiveSession(session);
      startTimer();
      // Start the Android persistent workout notification.
      if (Platform.OS === 'android') {
        void startWorkoutNotificationAsync(
          session.dayName, 0, 0, session.routineId, session.dayId, session.sessionId,
        );
      }
      return session;
    },
    [store, workoutRepo, startTimer],
  );

  const clearSessionState = useCallback(async () => {
    stopTimer();
    clearRestTimer();
    // Cancel the Android workout notification alongside the rest timer cleanup.
    void stopWorkoutNotificationAsync();
    await workoutRepo.clearActiveSession();
    store.setSession(null);
  }, [stopTimer, clearRestTimer, workoutRepo, store]);

  const finishSession = useCallback(async () => {
    const session = store.session;
    if (!session) return null;

    stopTimer();

    const loggedExercises: LoggedExercise[] = session.exercises
      .filter((e) => !e.skipped)
      .map((ex) => ({
        id: generateId(),
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        muscleGroup: ex.muscleGroup,
        sets: ex.completedSets.filter((s) => s.completedAt > 0),
        order: ex.order,
        skipped: ex.skipped,
        notes: ex.notes || undefined,
        notesPinned: ex.notesPinned,
      }))
      .filter((ex) => ex.sets.length > 0);

    const totalVolumeKg = calculateTotalVolume(loggedExercises);

    const workoutSession: WorkoutSession = {
      id: session.sessionId,
      routineId: session.routineId,
      dayId: session.dayId,
      routineName: session.routineName,
      dayName: session.dayName,
      startedAt: session.startedAt,
      completedAt: Date.now(),
      durationSeconds: session.elapsedSeconds,
      exercises: loggedExercises,
      totalVolumeKg,
    };

    await workoutRepo.saveSession(workoutSession);

    // After saving the session, extract and store any PRs detected.
    for (const ex of loggedExercises) {
      let bestPRSet: LoggedSet | null = null;
      for (const set of ex.sets) {
        if (set.isPR) {
          if (!bestPRSet || set.weightKg > bestPRSet.weightKg || (set.weightKg === bestPRSet.weightKg && set.reps > bestPRSet.reps)) {
            bestPRSet = set;
          }
        }
      }
      if (bestPRSet) {
        await workoutRepo.savePersonalRecord({
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          weightKg: bestPRSet.weightKg,
          reps: bestPRSet.reps,
          e1rm: calculateE1RM(bestPRSet.weightKg, bestPRSet.reps),
          achievedAt: workoutSession.completedAt ?? Date.now(),
          sessionId: workoutSession.id,
        });
        // Read back immediately to confirm the write persisted to the correct key.
        if (__DEV__) {
          const stored = await workoutRepo.getPersonalRecord(ex.exerciseId);
          if (stored && stored.weightKg === bestPRSet.weightKg) {
            console.log(`[SetForge] PR persisted ✓ — ${ex.exerciseName}: ${stored.weightKg}kg × ${stored.reps} (key: sf_personal_records)`);
          } else {
            console.error(`[SetForge] PR write FAILED for ${ex.exerciseName} — stored:`, stored);
          }
        }
      }
    }

    await clearSessionState();

    return workoutSession;
  }, [store.session, workoutRepo, clearSessionState]);

  const abandonSession = useCallback(async () => {
    await clearSessionState();
  }, [clearSessionState]);

  const restoreSession = useCallback(async () => {
    const existing = await workoutRepo.getActiveSession();
    if (existing) {
      const nativeElapsed = await getWorkoutElapsedSecondsFromForegroundService();
      const stoppedElapsed = nativeElapsed === null
        ? await consumeLastStoppedWorkoutElapsedSeconds(existing.sessionId)
        : null;
      const restoredSession: ActiveSessionState = {
        ...existing,
        elapsedSeconds: nativeElapsed ?? stoppedElapsed ?? existing.elapsedSeconds,
      };
      store.setSession(restoredSession);
      startTimer();
      return restoredSession;
    }
    return null;
  }, [store, workoutRepo, startTimer]);

  const getCompletedSetCount = useCallback(() => {
    const session = store.session;
    if (!session) return 0;
    return session.exercises.reduce(
      (total, ex) =>
        total + ex.completedSets.filter((s) => s.completedAt > 0).length,
      0,
    );
  }, [store.session]);

  const reorderAndPersist = useCallback(
    async (reorderedExercises: ActiveExercise[]) => {
      // Capture IDs before any state mutation
      const session = store.session;
      if (!session) return;
      const { routineId, dayId } = session;

      // Update Zustand store with the new array from DraggableFlatList
      store.reorderExercises(reorderedExercises);

      // Build the updated session (used for active-session persistence below)
      const updatedSession: typeof session = { ...session, exercises: reorderedExercises };

      // Persist active session immediately so crash-recovery restores new order
      await workoutRepo.saveActiveSession(updatedSession);

      // Persist the new order back to the routine template in storage
      const routine = await routineRepo.getRoutineById(routineId);
      if (!routine) return;

      const orderMap = new Map(
        reorderedExercises.map((ex, idx) => [ex.exerciseId, idx]),
      );

      const updatedDays = routine.days.map((day) => {
        if (day.id !== dayId) return day;
        return {
          ...day,
          exercises: day.exercises
            .map((et) => ({
              ...et,
              order: orderMap.has(et.exerciseId)
                ? (orderMap.get(et.exerciseId) as number)
                : et.order,
            }))
            .sort((a, b) => a.order - b.order),
        };
      });

      await routineRepo.saveRoutine({
        ...routine,
        days: updatedDays,
        updatedAt: Date.now(),
      });
    },
    [store, workoutRepo, routineRepo],
  );

  return {
    session: store.session,
    startSession,
    finishSession,
    abandonSession,
    restoreSession,
    getCompletedSetCount,
    addSet: store.addSet,
    removeSet: store.removeSet,
    completeSet: store.completeSet,
    updateSetWeight: store.updateSetWeight,
    updateSetReps: store.updateSetReps,
    updateSetType: store.updateSetType,
    skipExercise: store.skipExercise,
    unskipExercise: store.unskipExercise,
    removeExercise: store.removeExercise,
    addExercise: store.addExercise,
    reorderExercises: store.reorderExercises,
    reorderAndPersist,
    swapExercise: store.swapExercise,
    insertSetAfter: store.insertSetAfter,
    updateNotes: store.updateNotes,
    updateExerciseRest: store.updateExerciseRest,
    setCurrentExerciseIndex: store.setCurrentExerciseIndex,
  };
}
