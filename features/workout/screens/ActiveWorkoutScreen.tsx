import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { View, Alert, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';
import { BlurTargetContext } from '@/shared/context/BlurTargetContext';
import { FlashList } from '@shopify/flash-list';
import DraggableFlatList, { ScaleDecorator, type RenderItemParams } from 'react-native-draggable-flatlist';
import { ReorderRow } from '@/features/workout/components/ReorderRow';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { useActiveSession } from '@/features/workout/hooks/useActiveSession';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { useRestTimerStore } from '@/features/workout/store/restTimerStore';
import { useRoutineRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { generateId } from '@/shared/utils/generateId';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { ConfirmSheet, type ConfirmSheetHandle } from '@/shared/components/ui/ConfirmSheet';
import { ToastHost, showToast } from '@/shared/components/ui/Toast';
import { WorkoutHeader } from '@/features/workout/components/WorkoutHeader';
import { ExerciseCard } from '@/features/workout/components/ExerciseCard';
import { FloatingRestPill } from '@/features/workout/components/FloatingRestPill';
import { CurrentSetIndicator } from '@/features/workout/components/CurrentSetIndicator';
import { RestTimerSheet, type RestTimerSheetHandle } from '@/features/workout/components/RestTimerSheet';
import { AddExerciseSheet, type AddExerciseSheetHandle } from '@/features/workout/components/AddExerciseSheet';
import { PRBanner } from '@/shared/components/ui/PRBanner';
import type { ActiveExercise, Exercise } from '@/shared/types';

// ─── Active Workout Screen ──────────────────────────────────────────
const ActiveWorkoutScreen = React.memo(function ActiveWorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ routineId: string; dayId: string }>();
  const routineRepo = useRoutineRepository();
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const defaultRestSeconds = useSettingsStore((s) => s.defaultRestSeconds);
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);

  const {
    session, startSession, finishSession, abandonSession,
    getCompletedSetCount, addSet, removeSet, completeSet,
    updateSetWeight, updateSetReps, updateSetType, skipExercise, unskipExercise,
    removeExercise, addExercise,
    reorderAndPersist, insertSetAfter, updateNotes,
  } = useActiveSession();

  const restTimer = useRestTimer();
  const restTimerIsActive = useRestTimerStore((s) => s.isActive);
  const restTimerTotal = useRestTimerStore((s) => s.totalSeconds);
  const restTimerElapsed = useRestTimerStore((s) => s.elapsedSeconds);
  const [isLoading, setIsLoading] = useState(true);
  const [isReorderMode, setIsReorderMode] = useState(false);
  const [reorderData, setReorderData] = useState<ActiveExercise[]>([]);
  const blurTargetRef = useRef<View | null>(null);
  const restTimerSheetRef = useRef<RestTimerSheetHandle>(null);
  const abandonSheetRef = useRef<ConfirmSheetHandle>(null);
  const finishSheetRef = useRef<ConfirmSheetHandle>(null);
  const addExerciseSheetRef = useRef<AddExerciseSheetHandle>(null);
  const wasTimerActive = useRef(false);
  // Guards sheet-open + haptics per timer session. Reset only when a new rest
  // timer is explicitly started (handleStartRest). Any re-render, remount, or
  // background/foreground transition cannot reset this or retrigger completion.
  const completionFiredRef = useRef(false);
  const [prBannerVisible, setPrBannerVisible] = useState(false);
  const [prExerciseName, setPrExerciseName] = useState('');
  const [indicatorVisible, setIndicatorVisible] = useState(false);
  const indicatorTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleStartReorder = useCallback(() => {
    if (session) setReorderData(session.exercises);
    setIsReorderMode(true);
  }, [session]);

  const handleReorderDragEnd = useCallback(
    ({ data }: { data: ActiveExercise[] }) => {
      setReorderData(data);
    },
    [],
  );

  const handleDoneReorder = useCallback(async () => {
    await reorderAndPersist(reorderData);
    setIsReorderMode(false);
  }, [reorderAndPersist, reorderData]);

  // Rest timer auto-open on completion
  useEffect(() => {
    const justCompleted =
      wasTimerActive.current && !restTimerIsActive &&
      restTimerTotal > 0 && restTimerElapsed >= restTimerTotal;
    wasTimerActive.current = restTimerIsActive;
    if (justCompleted && !completionFiredRef.current) {
      completionFiredRef.current = true;
      restTimerSheetRef.current?.open();
      if (hapticEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
    }
  }, [restTimerIsActive, restTimerTotal, restTimerElapsed, hapticEnabled]);

  // Session init
  useEffect(() => {
    const init = async () => {
      if (!params.routineId || !params.dayId) { router.back(); return; }
      restTimer.clear();
      const routine = await routineRepo.getRoutineById(params.routineId);
      if (!routine) { router.back(); return; }
      const day = routine.days.find((d) => d.id === params.dayId);
      if (!day || day.exercises.length === 0) {
        Alert.alert(t('activeWorkout.noExercises'));
        router.back();
        return;
      }
      await startSession(routine.id, routine.name, day);
      setIsLoading(false);
    };
    init();
  }, []);

  // Computed values
  const totalSets = useMemo(() => {
    if (!session) return 0;
    return session.exercises.reduce((sum, ex) => sum + ex.completedSets.length, 0);
  }, [session]);

  const completedSetCount = getCompletedSetCount();

  const hasAnyChange = useMemo(() => {
    if (!session) return false;
    return session.exercises.some(
      (ex) => ex.skipped || ex.completedSets.some((s) => s.completedAt > 0) ||
        ex.completedSets.length > ex.targetSets,
    );
  }, [session]);

  // Current set indicator
  const currentExInfo = useMemo(() => {
    if (!session) return null;
    for (const ex of session.exercises) {
      if (ex.skipped) continue;
      const nextSetIdx = ex.completedSets.findIndex((s) => s.completedAt === 0);
      if (nextSetIdx !== -1) {
        return { name: ex.exerciseName, current: nextSetIdx + 1, total: ex.completedSets.length };
      }
    }
    return null;
  }, [session]);

  // ─── Handlers ────────────────────────────────────────────────────

  const handleRemoveExercise = useCallback(
    (exerciseIndex: number) => {
      const ex = session?.exercises[exerciseIndex];
      if (!ex) return;
      removeExercise(exerciseIndex);
      showToast(`${ex.exerciseName} removed`, {
        actions: [{ label: t('common.undo'), onPress: () => addExercise(ex) }],
        durationMs: 4000,
      });
    },
    [session, removeExercise, addExercise, t],
  );

  const handleSelectExercise = useCallback(
    (exercise: Exercise) => {
      if (!session) return;
      const newEx: ActiveExercise = {
        id: generateId(),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        muscleGroup: exercise.muscleGroup as ActiveExercise['muscleGroup'],
        gifUrl: exercise.gifUrl,
        notes: exercise.notes ?? '',
        notesPinned: false,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetWeightKg: null,
        restSeconds: defaultRestSeconds,
        order: session.exercises.length,
        prefillWeightKg: null,
        prefillReps: null,
        completedSets: Array.from({ length: 3 }, () => ({
          id: generateId(),
          weightKg: 0,
          reps: 0,
          completedAt: 0,
          isPR: false,
          isWarmup: false,
        })),
        skipped: false,
      };
      addExercise(newEx);
    },
    [session, addExercise, defaultRestSeconds],
  );

  const handleFinish = useCallback(async () => {    const uncompleted = totalSets - completedSetCount;
    if (uncompleted > 0) {
      finishSheetRef.current?.open();
      return;
    }
    // All sets done — go directly to summary
    const result = await finishSession();
    if (result) {
      router.replace({ pathname: '/workout/summary', params: { sessionId: result.id } });
    }
  }, [completedSetCount, totalSets, finishSession, router]);

  const confirmFinish = useCallback(async () => {
    const result = await finishSession();
    if (result) {
      router.replace({ pathname: '/workout/summary', params: { sessionId: result.id } });
    }
  }, [finishSession, router]);

  const handleAbandon = useCallback(() => {
    if (!hasAnyChange) {
      void abandonSession();
      router.back();
      return;
    }
    abandonSheetRef.current?.open();
  }, [hasAnyChange, abandonSession, router]);

  const confirmAbandon = useCallback(async () => {
    await abandonSession();
    router.back();
  }, [abandonSession, router]);

  const handleCompleteSet = useCallback(
    (exerciseIndex: number, setIndex: number, updates: { completedAt: number; isPR: boolean; id: string }) => {
      completeSet(exerciseIndex, setIndex, updates);
      // Show current set indicator
      setIndicatorVisible(true);
      if (indicatorTimeout.current) clearTimeout(indicatorTimeout.current);
      indicatorTimeout.current = setTimeout(() => setIndicatorVisible(false), 3000);
      // Show PR banner if new PR
      if (updates.isPR && session?.exercises[exerciseIndex]) {
        setPrExerciseName(session.exercises[exerciseIndex].exerciseName);
        setPrBannerVisible(true);
      }
    },
    [completeSet, session],
  );

  const handleUncompleteSet = useCallback(
    (exerciseIndex: number, setIndex: number) => {
      completeSet(exerciseIndex, setIndex, { completedAt: 0, isPR: false, id: '' });
    },
    [completeSet],
  );

  const handleStartRest = useCallback(
    (seconds: number, exerciseName: string, setLabel?: string) => {
      completionFiredRef.current = false; // new session — allow completion once
      restTimer.start(seconds, exerciseName, setLabel);
      if (hapticEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    [restTimer, hapticEnabled],
  );

  const handleOpenRestSheet = useCallback(() => {
    restTimerSheetRef.current?.open();
  }, []);

  if (isLoading || !session) return <LoadingScreen />;

  return (
    <BlurTargetContext.Provider value={blurTargetRef}>
    <ErrorBoundary>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
        {/* Fixed Header */}
        <WorkoutHeader
          dayName={session.dayName}
          elapsedSeconds={session.elapsedSeconds}
          completedSetCount={completedSetCount}
          totalSets={totalSets}
          isReorderMode={isReorderMode}
          onBack={handleAbandon}
          onFinish={handleFinish}
          onStartReorder={handleStartReorder}
          onDoneReorder={handleDoneReorder}
        />

        {/* Current set indicator overlay */}
        {currentExInfo ? (
          <CurrentSetIndicator
            exerciseName={currentExInfo.name}
            currentSet={currentExInfo.current}
            totalSets={currentExInfo.total}
            visible={indicatorVisible}
          />
        ) : null}

        {/* "Add Exercise" pill — fixed, always visible below header */}
        {!isReorderMode && (
          <View className="px-lg pt-sm pb-md border-b border-border-subtle">
            <AnimatedPressable
              scaleValue={0.96}
              onPress={() => addExerciseSheetRef.current?.open()}
              className="py-sm rounded-xl border border-accent items-center"
            >
              <Text className="text-accent text-xs font-sans-medium">+ Add Exercise</Text>
            </AnimatedPressable>
          </View>
        )}

        {/* Exercise List — two completely separate render paths */}
        {isReorderMode ? (
          <DraggableFlatList
            data={reorderData}
            keyExtractor={(item) => item.id}
            onDragEnd={handleReorderDragEnd}
            dragItemOverflow
            containerStyle={{ flex: 1, overflow: 'visible' }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 100,
              paddingTop: 12,
            }}
            renderItem={({ item, drag, isActive }: RenderItemParams<ActiveExercise>) => (
              <ScaleDecorator>
                <ReorderRow exercise={item} drag={drag} isActive={isActive} />
              </ScaleDecorator>
            )}
          />
        ) : (
          <FlashList
            data={session.exercises}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 100,
              paddingTop: 12,
            }}
            renderItem={({ item, index }) => (
              <ExerciseCard
                exercise={item}
                exerciseIndex={index}
                weightUnit={weightUnit}
                defaultRestSeconds={defaultRestSeconds}
                onCompleteSet={handleCompleteSet}
                onUncompleteSet={handleUncompleteSet}
                onAddSet={addSet}
                onInsertSetAfter={insertSetAfter}
                onRemoveSet={removeSet}
                onUpdateWeight={updateSetWeight}
                onUpdateReps={updateSetReps}
                onUpdateSetType={updateSetType}
                onSkipExercise={skipExercise}
                onUnskipExercise={unskipExercise}
                onRemoveExercise={handleRemoveExercise}
                onStartRest={handleStartRest}
                onUpdateNotes={updateNotes}
              />
            )}
          />
        )}

        {/* Floating Rest Timer Pill */}
        <FloatingRestPill onPress={handleOpenRestSheet} bottomInset={insets.bottom} />

        {/* Toast Host */}
        <ToastHost />

        {/* PR Celebration Banner */}
        <PRBanner
          visible={prBannerVisible}
          exerciseName={prExerciseName}
          onDismiss={() => setPrBannerVisible(false)}
        />
      </View>

        {/* Rest Timer Bottom Sheet */}
        <RestTimerSheet ref={restTimerSheetRef} />

        {/* Abandon Confirmation Sheet */}
        <ConfirmSheet
          ref={abandonSheetRef}
          title={t('activeWorkout.abandonTitle')}
          message={t('activeWorkout.abandonMessage')}
          confirmLabel={t('activeWorkout.abandon')}
          cancelLabel={t('activeWorkout.keepTraining')}
          onConfirm={confirmAbandon}
          variant="danger"
        />

        {/* Finish Confirmation Sheet */}
        <ConfirmSheet
          ref={finishSheetRef}
          title={t('activeWorkout.finishWorkout')}
          message={t('activeWorkout.finishConfirm', { count: totalSets - completedSetCount })}
          confirmLabel={t('common.finish')}
          cancelLabel={t('common.cancel')}
          onConfirm={confirmFinish}
          variant="primary"
        />

        {/* Add Exercise Sheet */}
        <AddExerciseSheet ref={addExerciseSheetRef} onSelectExercise={handleSelectExercise} />
      </KeyboardAvoidingView>
    </ErrorBoundary>
    </BlurTargetContext.Provider>
  );
});

export default ActiveWorkoutScreen;
