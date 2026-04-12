import React, { useCallback, useState, useRef } from 'react';
import { View, Text, Pressable, TextInput, Modal, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { generateId } from '@/shared/utils/generateId';
import { useRestTimerStore } from '@/features/workout/store/restTimerStore';
import { useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useTheme } from '@/shared/design/theme';
import { MuscleChip, Badge } from '@/shared/components/ui/Badge';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { showToast } from '@/shared/components/ui/Toast';
import { formatRepRange } from '@/shared/utils/repZone';
import { formatDate } from '@/shared/utils/formatDate';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { displayWeight, formatWeight } from '@/shared/utils/formatWeight';
import { SetRow } from '@/features/workout/components/SetRow';
import type { ActiveExercise, LoggedSet, SetType } from '@/shared/types';
const MUSCLE_BORDER: Record<string, string> = {
  Chest: '#F87171', Back: '#60A5FA', Shoulders: '#FBBF24',
  Triceps: '#C084FC', Biceps: '#C084FC', Quads: '#4ADE80',
  Hamstrings: '#4ADE80', Glutes: '#4ADE80', Calves: '#4ADE80',
  Abs: '#FB923C', Forearms: '#C084FC', Traps: '#60A5FA', Other: '#8A8A8A',
};

export interface ExerciseCardProps {
  exercise: ActiveExercise;
  exerciseIndex: number;
  weightUnit: 'kg' | 'lbs';
  defaultRestSeconds: number;
  onCompleteSet: (ei: number, si: number, u: { completedAt: number; isPR: boolean; id: string }) => void;
  onUncompleteSet: (ei: number, si: number) => void;
  onAddSet: (ei: number) => void;
  onInsertSetAfter: (ei: number, si: number) => void;
  onRemoveSet: (ei: number, si: number) => void;
  onUpdateWeight: (ei: number, si: number, w: number) => void;
  onUpdateReps: (ei: number, si: number, r: number) => void;
  onSkipExercise: (ei: number) => void;
  onUnskipExercise: (ei: number) => void;
  onRemoveExercise: (ei: number) => void;
  onSwapExercise: (ei: number) => void;
  onStartRest: (seconds: number, name: string, setLabel?: string) => void;
  onUpdateSetType: (ei: number, si: number, setType: SetType) => void;
  onUpdateNotes: (ei: number, notes: string, pinned: boolean) => void;
  onUpdateExerciseRest: (ei: number, seconds: number) => void;
}

export const ExerciseCard = React.memo(function ExerciseCard({
  exercise, exerciseIndex, weightUnit, defaultRestSeconds,
  onCompleteSet, onUncompleteSet, onAddSet, onInsertSetAfter,
  onRemoveSet, onUpdateWeight, onUpdateReps,
  onSkipExercise, onUnskipExercise, onRemoveExercise, onSwapExercise, onStartRest, onUpdateSetType, onUpdateNotes,
  onUpdateExerciseRest,
}: ExerciseCardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { tokens } = useTheme();
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);
  const workoutRepo = useWorkoutRepository();
  const restTimerActive = useRestTimerStore((s) => s.isActive);
  const [showNotes, setShowNotes] = useState(false);
  // Session-only rest timer override state
  const [restModalVisible, setRestModalVisible] = useState(false);
  const [restInputText, setRestInputText] = useState('');
  const [noteText, setNoteText] = useState(exercise.notes || '');
  const [notesPinned, setNotesPinned] = useState(exercise.notesPinned ?? false);
  const borderColor = MUSCLE_BORDER[exercise.muscleGroup] ?? '#8A8A8A';
  const menuButtonRef = useRef<View>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuLayout, setMenuLayout] = useState({ x: 0, y: 0 });

  const [prModalVisible, setPrModalVisible] = useState(false);
  const [prevPRContext, setPrevPRContext] = useState<{ weightKg: number; reps: number; achievedAt: number } | null>(null);

  // Tracks the highest weight completed in this exercise during the current session.
  // Stored in component state so it never decreases when a set is uncompleted.
  const [sessionWeightCeiling, setSessionWeightCeiling] = useState(() =>
    exercise.completedSets.filter(s => s.completedAt > 0).reduce((max, s) => Math.max(max, s.weightKg), 0)
  );

  const handleOpenMenu = useCallback(() => {
    menuButtonRef.current?.measureInWindow((x, y, _w, h) => {
      setMenuLayout({ x, y: y + h + 6 });
      setMenuVisible(true);
    });
  }, []);

  const handleOpenExerciseDetail = useCallback(() => {
    if (!exercise.exerciseId) return;
    router.push({ pathname: '/exercise/[id]', params: { id: exercise.exerciseId } });
  }, [exercise.exerciseId, router]);

  // Sync local note state and reset the PR ceiling when this cell is recycled
  // by FlashList for a different exercise. Never use exerciseIndex — always key on exerciseId.
  React.useEffect(() => {
    setNoteText(exercise.notes || '');
    setNotesPinned(exercise.notesPinned ?? false);
    setSessionWeightCeiling(
      exercise.completedSets.filter(s => s.completedAt > 0).reduce((max, s) => Math.max(max, s.weightKg), 0)
    );
  }, [exercise.exerciseId]);  // eslint-disable-line react-hooks/exhaustive-deps



  const doComplete = useCallback(
    async (setIndex: number) => {
      // Read set data directly from the store at call time, not from the captured
      // `exercise` prop — the prop may be stale if onUpdateWeight fired in the same
      // event cycle as this completion (e.g. TextInput onEndEditing + button onPress).
      const liveExercise = useActiveSessionStore.getState().session?.exercises[exerciseIndex];
      const set = liveExercise?.completedSets[setIndex];
      if (!set) return;

      // Historical max from storage. Session ceiling is updated as a high-water mark
      // for this exercise but is not used to gate isNewPR (see comment on isNewPR below).
      const historicalMax = await workoutRepo.getMaxWeightForExercise(exercise.exerciseId);
      // Compare against the historical max from storage only.
      // The session ceiling intentionally does NOT gate isNewPR here — if it did,
      // uncompleting then re-completing a PR set would fail the check because the
      // ceiling was already raised to that weight on the first completion.
      // The ceiling is updated on each completion as a high-water mark but is not
      // used in the PR determination itself.
      const isNewPR = set.weightKg > 0 && set.weightKg > historicalMax;

      if (__DEV__) {
        console.log(
          `[PR] ${exercise.exerciseName} set #${setIndex + 1}: ` +
          `weight=${set.weightKg}kg reps=${set.reps} | ` +
          `historicalMax=${historicalMax} sessionCeiling=${sessionWeightCeiling} ` +
          `→ isNewPR=${isNewPR}`
        );
      }

      // Raise the ceiling immediately so the high-water mark stays accurate.
      if (set.weightKg > sessionWeightCeiling) {
        setSessionWeightCeiling(set.weightKg);
      }

      const setId = set.id || generateId();
      onCompleteSet(exerciseIndex, setIndex, { completedAt: Date.now(), isPR: isNewPR, id: setId });

      if (isNewPR) {
        if (hapticEnabled) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        const currentSessionId = useActiveSessionStore.getState().session?.sessionId ?? '';
        workoutRepo.getPreviousBestSet(exercise.exerciseId, currentSessionId).then(setPrevPRContext);
      } else if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      const liveCompleted = liveExercise?.completedSets ?? [];
      const completedCount = liveCompleted.filter((s) => s.completedAt > 0).length;
      const totalSets = liveCompleted.length;
      const setLabel = `Set ${completedCount} · ${totalSets} sets`;
      onStartRest(exercise.restSeconds, exercise.exerciseName, setLabel);
    },
    [exercise, exerciseIndex, onCompleteSet, onStartRest, hapticEnabled, workoutRepo, sessionWeightCeiling],
  );

  const handleToggleComplete = useCallback(
    async (setIndex: number) => {
      const set = exercise.completedSets[setIndex];
      if (!set) return;
      if (set.completedAt > 0) { onUncompleteSet(exerciseIndex, setIndex); return; }
      if (set.reps <= 0) return;
      if (restTimerActive) {
        showToast(t('activeWorkout.restTimerRunning'), {
          actions: [
            { label: t('activeWorkout.skipRest'), variant: 'danger' as const,
              onPress: () => { useRestTimerStore.getState().skipTimer(); void doComplete(setIndex); } },
            { label: t('activeWorkout.logAnyway'), variant: 'accent' as const,
              onPress: () => void doComplete(setIndex) },
          ],
          durationMs: 5000,
        });
        return;
      }
      await doComplete(setIndex);
    },
    [exercise, exerciseIndex, restTimerActive, t, doComplete, onUncompleteSet],
  );

  const handleDeleteSet = useCallback(
    (setIndex: number) => {
      if (exercise.completedSets.length <= 1) return;
      onRemoveSet(exerciseIndex, setIndex);
      showToast(t('activeWorkout.setDeleted'), {
        actions: [{ label: t('common.undo'), onPress: () => onAddSet(exerciseIndex) }],
        durationMs: 3000,
      });
    },
    [exercise, exerciseIndex, onRemoveSet, onAddSet, t],
  );

  const handleCopyRow = useCallback(
    (setIndex: number) => { onInsertSetAfter(exerciseIndex, setIndex); },
    [exerciseIndex, onInsertSetAfter],
  );

  const handleAddSetPress = useCallback(() => {
    onAddSet(exerciseIndex);
  }, [exerciseIndex, onAddSet]);

  const getPrevLabel = useCallback(
    (idx: number) => {
      if (exercise.prefillSets && exercise.prefillSets[idx]) {
        const p = exercise.prefillSets[idx];
        const w = displayWeight(p.weightKg, weightUnit);
        return `${w}×${p.reps}`;
      }
      if (idx === 0 && exercise.prefillWeightKg && exercise.prefillReps) {
        const w = displayWeight(exercise.prefillWeightKg, weightUnit);
        return `${w}×${exercise.prefillReps}`;
      }
      return null;
    },
    [exercise.prefillSets, exercise.prefillWeightKg, exercise.prefillReps, weightUnit],
  );

  if (exercise.skipped) {
    return (
      <View style={{ opacity: 0.5, marginBottom: 12 }}>
        <View
          className="bg-bg-secondary rounded-2xl p-lg"
          style={{ borderLeftWidth: 3, borderLeftColor: borderColor }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Pressable onPress={handleOpenExerciseDetail}>
                <Text className="text-base font-sans-bold text-text-secondary" style={{ textDecorationLine: 'line-through' }}>
                  {exercise.exerciseName}
                </Text>
              </Pressable>
              <Text className="text-xs font-sans text-warning">Skipped</Text>
            </View>
            <Pressable
              onPress={() => onUnskipExercise(exerciseIndex)}
              className="px-md py-xs bg-bg-tertiary rounded-lg"
            >
              <Text className="text-xs font-sans-medium text-accent">Unskip</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: 12 }}>
      <View
        className="bg-bg-secondary border border-border-subtle rounded-2xl"
        style={{ borderLeftWidth: 3, borderLeftColor: borderColor }}
      >
        {/* 56pt header */}
        <View className="flex-row items-center px-md gap-sm" style={{ height: 56 }}>
          <Pressable
            onPress={handleOpenExerciseDetail}
            className="flex-1 flex-row items-center"
            style={{ gap: 6 }}
            hitSlop={{ top: 4, bottom: 4 }}
          >
            <Text className="text-lg font-sans-bold text-text-primary flex-shrink" numberOfLines={1}>
              {exercise.exerciseName}
            </Text>
            <Text className="text-text-secondary text-sm">ⓘ</Text>
          </Pressable>
          {exercise.completedSets.some(s => s.isPR) && (
            <Pressable onPress={() => setPrModalVisible(true)} className="bg-accent px-[6px] py-[2px] rounded mr-xs flex-row justify-center items-center">
              <Text className="text-[10px] text-bg-primary font-sans-bold pt-[1px]">🏆 PR</Text>
            </Pressable>
          )}
          {exercise.swappedFromExerciseName ? (
            <View className="bg-bg-tertiary px-[6px] py-[2px] rounded mr-xs flex-row justify-center items-center border border-border-default">
              <Text className="text-[10px] text-text-secondary font-sans-medium">Swapped</Text>
            </View>
          ) : null}
          <MuscleChip muscleGroup={exercise.muscleGroup} />
          <Pressable
            onPress={handleOpenMenu}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <View ref={menuButtonRef} className="w-[32px] h-[32px] items-center justify-center rounded-lg bg-bg-tertiary">
              <Text className="text-text-tertiary text-base">⋯</Text>
            </View>
          </Pressable>
        </View>

        {/* ⋯ Exercise menu */}
        {menuVisible && (
          <Modal transparent animationType="none" onRequestClose={() => setMenuVisible(false)}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setMenuVisible(false)}>
              <View
                style={{
                  position: 'absolute', left: menuLayout.x - 140, top: menuLayout.y,
                  backgroundColor: tokens['bg-secondary'],
                  borderRadius: 12, paddingVertical: 6, minWidth: 170,
                  elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.45, shadowRadius: 10,
                  borderWidth: 1, borderColor: tokens['border-default'],
                }}
              >
                <Pressable
                  onPress={() => {
                    setMenuVisible(false);
                    setRestInputText(String(exercise.restSeconds));
                    setRestModalVisible(true);
                  }}
                  className="flex-row items-center px-sm py-xs"
                  style={{ gap: 10 }}
                >
                  <Text className="text-sm font-sans text-text-secondary flex-1">🕐 Set rest timer</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuVisible(false);
                    onSwapExercise(exerciseIndex);
                  }}
                  className="flex-row items-center px-sm py-xs"
                  style={{ gap: 10 }}
                >
                  <Text className="text-sm font-sans text-text-secondary flex-1">Swap exercise</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuVisible(false);
                    onSkipExercise(exerciseIndex);
                  }}
                  className="flex-row items-center px-sm py-xs"
                  style={{ gap: 10 }}
                >
                  <Text className="text-sm font-sans text-text-secondary flex-1">Skip exercise</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuVisible(false);
                    onRemoveExercise(exerciseIndex);
                  }}
                  className="flex-row items-center px-sm py-xs"
                  style={{ gap: 10 }}
                >
                  <Text className="text-sm font-sans text-danger flex-1">Remove exercise</Text>
                </Pressable>
              </View>
            </Pressable>
          </Modal>
        )}

        {/* Target badge */}
        <View className="flex-row items-center gap-sm px-lg mb-sm">
          <Badge
            label={`${exercise.targetSets} × ${formatRepRange(exercise.targetRepsMin, exercise.targetRepsMax)}`}
            color="text-text-secondary"
            bgColor="bg-bg-tertiary"
          />
        </View>

        {/* Pinned note banner */}
        {notesPinned && noteText ? (
          <View className="mx-md mb-sm p-sm bg-warning-muted rounded-lg" style={{ borderWidth: 1, borderColor: 'rgba(251,191,36,0.2)' }}>
            <Text className="text-xs text-warning font-sans">📌 {noteText}</Text>
          </View>
        ) : null}

        {/* Column headers */}
        <View className="flex-row items-center px-sm mb-xs">
          <Text className="w-[36px] text-[10px] text-text-tertiary text-center font-sans">SET</Text>
          <Text className="w-[54px] text-[10px] text-text-tertiary text-center font-sans">PREV</Text>
          <Text className="flex-1 text-[10px] text-text-tertiary text-center font-sans">{weightUnit.toUpperCase()}</Text>
          <Text style={{ width: 72 }} className="text-[10px] text-text-tertiary text-center font-sans">REPS</Text>
          <View className="w-[32px]" />
          <View className="w-[52px]" />
        </View>

        {/* Set rows */}
        {exercise.completedSets.map((s, idx) => (
          <SetRow
            key={s.id || `pending-${idx}`}
            set={s}
            setIndex={idx}
            exerciseIndex={exerciseIndex}
            weightUnit={weightUnit}
            isPrefill={s.completedAt === 0 && Boolean(exercise.prefillWeightKg)}
            canDelete={exercise.completedSets.length > 1}
            onToggleComplete={() => handleToggleComplete(idx)}
            onUpdateWeight={(w) => onUpdateWeight(exerciseIndex, idx, w)}
            onUpdateReps={(r) => onUpdateReps(exerciseIndex, idx, r)}
            onUpdateSetType={(type) => onUpdateSetType(exerciseIndex, idx, type)}
            onDelete={() => handleDeleteSet(idx)}
            onCopy={handleCopyRow}
            prevLabel={getPrevLabel(idx)}

          />
        ))}

        {/* Action buttons */}
        <View className="flex-row gap-sm px-md py-sm">
          <AnimatedPressable scaleValue={0.95} onPress={handleAddSetPress} className="px-md py-xs bg-bg-tertiary rounded-lg">
            <Text className="text-xs font-sans-medium text-accent">+ Add Set</Text>
          </AnimatedPressable>
          <AnimatedPressable scaleValue={0.95} onPress={() => setShowNotes(!showNotes)} className="px-md py-xs bg-bg-tertiary rounded-lg">
            <Text className="text-xs font-sans text-text-secondary">Notes</Text>
          </AnimatedPressable>
        </View>

        {/* Notes panel */}
        {showNotes ? (
          <View className="px-md pb-md">
            <View className="flex-row items-center justify-between mb-xs">
              <Text className="text-[10px] text-text-tertiary uppercase tracking-wider font-sans">NOTES</Text>
              <Pressable
                onPress={() => {
                  const next = !notesPinned;
                  setNotesPinned(next);
                  onUpdateNotes(exerciseIndex, noteText, next);
                }}
                className={`px-md py-xs rounded-lg ${notesPinned ? 'bg-warning-muted' : 'bg-bg-tertiary'}`}
              >
                <Text className={`text-xs font-sans ${notesPinned ? 'text-warning' : 'text-text-tertiary'}`}>
                  📌 {notesPinned ? 'Pinned' : 'Pin'}
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={noteText}
              onChangeText={(text) => {
                setNoteText(text);
                onUpdateNotes(exerciseIndex, text, notesPinned);
              }}
              className="h-[64px] bg-bg-tertiary rounded-lg p-sm text-sm text-text-secondary font-sans"
              multiline
              textAlignVertical="top"
              placeholderTextColor="#555555"
              placeholder="Add a note..."
            />
          </View>
        ) : null}
      </View>

      {/* Set rest timer — session-only override */}
      {restModalVisible && (
        <Modal transparent animationType="fade" visible={restModalVisible} onRequestClose={() => setRestModalVisible(false)}>
          <View className="flex-1 bg-bg-overlay items-center justify-center p-lg">
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setRestModalVisible(false)} />
            <View className="bg-bg-secondary w-full max-w-[320px] rounded-2xl p-xl border border-border-strong">
              <Text className="text-base font-sans-bold text-text-primary mb-xs">🕐 Set rest timer</Text>
              <Text className="text-xs font-sans text-text-tertiary mb-md">
                Seconds for this exercise only. Resets next session.
              </Text>
              <TextInput
                value={restInputText}
                onChangeText={setRestInputText}
                keyboardType="number-pad"
                className="bg-bg-tertiary rounded-xl px-md py-sm text-lg text-text-primary text-center font-mono mb-md border border-border-default"
                placeholder={String(defaultRestSeconds)}
                placeholderTextColor={tokens['text-tertiary']}
                selectTextOnFocus
                autoFocus
              />
              <View className="flex-row gap-sm">
                <Pressable
                  onPress={() => setRestModalVisible(false)}
                  className="flex-1 py-sm rounded-xl bg-bg-tertiary items-center"
                >
                  <Text className="text-sm font-sans-medium text-text-secondary">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    const n = parseInt(restInputText, 10);
                    if (!isNaN(n) && n >= 0) {
                      onUpdateExerciseRest(exerciseIndex, n);
                    }
                    setRestModalVisible(false);
                  }}
                  className="flex-1 py-sm rounded-xl bg-accent items-center"
                >
                  <Text className="text-sm font-sans-bold text-bg-primary">Save</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {prModalVisible && (
        <Modal transparent animationType="fade" visible={prModalVisible} onRequestClose={() => setPrModalVisible(false)}>
          <View className="flex-1 bg-bg-overlay items-center justify-center p-lg">
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setPrModalVisible(false)} />
            <View className="bg-bg-secondary w-full max-w-[400px] rounded-3xl p-xl shadow-lg border border-border-strong" style={{ borderTopWidth: 2, borderTopColor: '#FBBF24' }}>
              <Text className="text-xl font-sans-bold text-text-primary mb-lg text-center">🏆 New Personal Record</Text>
              
              {(() => {
                let bestSet: LoggedSet | null = null;
                for (const set of exercise.completedSets) {
                  if (set.isPR) {
                    if (!bestSet || set.weightKg > bestSet.weightKg || (set.weightKg === bestSet.weightKg && set.reps > bestSet.reps)) {
                      bestSet = set;
                    }
                  }
                }
                
                if (!bestSet) return null;
                
                let diffText = 'First time logged';
                if (prevPRContext) {
                  const diffWeight = bestSet.weightKg - prevPRContext.weightKg;
                  if (diffWeight > 0) {
                    diffText = `+${displayWeight(diffWeight, weightUnit)} ${weightUnit} heavier`;
                  } else if (bestSet.reps > prevPRContext.reps) {
                    diffText = `+${bestSet.reps - prevPRContext.reps} reps more`;
                  } else {
                    diffText = `Beat previous record`; // edge case
                  }
                  if (prevPRContext.achievedAt) {
                    diffText += ` than ${formatDate(prevPRContext.achievedAt)}`;
                  }
                }

                return (
                  <View className="bg-bg-tertiary rounded-xl p-md mb-md border border-border-subtle">
                    <Text className="text-base font-sans-bold text-text-primary mb-xs">{exercise.exerciseName}</Text>
                    <Text className="text-lg font-mono-medium text-warning mb-xs">{formatWeight(bestSet.weightKg, weightUnit)} × {bestSet.reps}</Text>
                    <Text className="text-xs font-sans text-success">{diffText}</Text>
                  </View>
                );
              })()}

              <Pressable onPress={() => setPrModalVisible(false)} className="bg-bg-tertiary py-md rounded-xl items-center mt-md border border-border-default">
                <Text className="font-sans-bold text-text-primary">Close</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
});
