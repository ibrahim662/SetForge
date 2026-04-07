import { useCallback, useRef, useEffect } from 'react';
import { AppState } from 'react-native';
import { generateId } from '@/shared/utils/generateId';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { useWorkoutRepository, useRoutineRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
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
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backgroundTimestamp = useRef<number | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Timer management
  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      const session = useActiveSessionStore.getState().session;
      if (session) {
        useActiveSessionStore
          .getState()
          .updateElapsed(session.elapsedSeconds + 1);
      }
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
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
          useActiveSessionStore
            .getState()
            .updateElapsed(session.elapsedSeconds + elapsed);
          startTimer();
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
      if (
        existing &&
        existing.routineId === routineId &&
        existing.dayId === day.id
      ) {
        store.setSession(existing);
        startTimer();
        return existing;
      }

      // Get last session for prefill
      const lastSession = await workoutRepo.getLastSessionForDay(
        routineId,
        day.id,
      );

      const exercises: ActiveExercise[] = day.exercises.map((et) => {
        // Match by exerciseId first, fall back to exerciseName for sessions saved
        // before exerciseId was part of the schema (backward compat).
        const lastEx = lastSession?.exercises.find(
          (le) =>
            (le.exerciseId !== '' && le.exerciseId === et.exerciseId) ||
            (le.exerciseId === '' && le.exerciseName === et.exerciseName),
        );

        // Only completed sets count. Uncompleted sets from the previous session
        // are ignored entirely — treated as if they never happened.
        const completedPrevSets = lastEx?.sets.filter((s) => s.completedAt > 0) ?? [];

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
          notes: lastEx?.notes ?? et.notes,
          notesPinned: lastEx?.notesPinned,
          targetSets: et.sets,
          targetRepsMin: et.repsMin,
          targetRepsMax: et.repsMax,
          targetWeightKg: et.defaultWeightKg,
          restSeconds: et.restSeconds,
          order: et.order,
          prefillWeightKg: firstPrevSet?.weightKg ?? null,
          prefillReps: firstPrevSet?.reps ?? null,
          prefillSets: completedPrevSets.length > 0
            ? completedPrevSets.map((s) => ({ weightKg: s.weightKg, reps: s.reps }))
            : undefined,
          completedSets: initialSets,
          skipped: false,
        };
      });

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
      return session;
    },
    [store, workoutRepo, startTimer],
  );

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
    await workoutRepo.clearActiveSession();
    store.setSession(null);

    return workoutSession;
  }, [store, workoutRepo, stopTimer]);

  const abandonSession = useCallback(async () => {
    stopTimer();
    await workoutRepo.clearActiveSession();
    store.setSession(null);
  }, [store, workoutRepo, stopTimer]);

  const restoreSession = useCallback(async () => {
    const existing = await workoutRepo.getActiveSession();
    if (existing) {
      store.setSession(existing);
      startTimer();
      return existing;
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
    setCurrentExerciseIndex: store.setCurrentExerciseIndex,
  };
}
