import React, { useCallback, useState, useRef } from 'react';
import { View, Text, Pressable, TextInput, Modal, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { generateId } from '@/shared/utils/generateId';
import { useRestTimerStore } from '@/features/workout/store/restTimerStore';
import { useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { MuscleChip, Badge } from '@/shared/components/ui/Badge';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { showToast } from '@/shared/components/ui/Toast';
import { formatRepRange } from '@/shared/utils/repZone';
import { isPRSet, calculateE1RM } from '@/shared/utils/prDetection';
import { useActiveSessionStore } from '@/features/workout/store/activeSessionStore';
import { displayWeight } from '@/shared/utils/formatWeight';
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
  onStartRest: (seconds: number, name: string, setLabel?: string) => void;
  onUpdateSetType: (ei: number, si: number, setType: SetType) => void;
  onUpdateNotes: (ei: number, notes: string, pinned: boolean) => void;
}

export const ExerciseCard = React.memo(function ExerciseCard({
  exercise, exerciseIndex, weightUnit, defaultRestSeconds,
  onCompleteSet, onUncompleteSet, onAddSet, onInsertSetAfter,
  onRemoveSet, onUpdateWeight, onUpdateReps,
  onSkipExercise, onUnskipExercise, onRemoveExercise, onStartRest, onUpdateSetType, onUpdateNotes,
}: ExerciseCardProps) {
  const { t } = useTranslation();
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);
  const workoutRepo = useWorkoutRepository();
  const restTimerActive = useRestTimerStore((s) => s.isActive);
  const [showNotes, setShowNotes] = useState(false);
  const [noteText, setNoteText] = useState(exercise.notes || '');
  const [notesPinned, setNotesPinned] = useState(exercise.notesPinned ?? false);
  const borderColor = MUSCLE_BORDER[exercise.muscleGroup] ?? '#8A8A8A';
  const menuButtonRef = useRef<View>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuLayout, setMenuLayout] = useState({ x: 0, y: 0 });

  const handleOpenMenu = useCallback(() => {
    menuButtonRef.current?.measureInWindow((x, y, _w, h) => {
      setMenuLayout({ x, y: y + h + 6 });
      setMenuVisible(true);
    });
  }, []);

  // Sync local note state when this cell is recycled by FlashList and receives
  // a different exercise. Never use exerciseIndex — always key on exerciseId.
  React.useEffect(() => {
    setNoteText(exercise.notes || '');
    setNotesPinned(exercise.notesPinned ?? false);
  }, [exercise.exerciseId]);  // eslint-disable-line react-hooks/exhaustive-deps



  const doComplete = useCallback(
    async (setIndex: number) => {
      const set = exercise.completedSets[setIndex];
      if (!set) return;
      const pr = await workoutRepo.getPersonalRecord(exercise.exerciseId);
      const isNewPR = isPRSet(set.weightKg, set.reps, pr ? { weightKg: pr.weightKg, reps: pr.reps } : null);
      const setId = set.id || generateId();
      onCompleteSet(exerciseIndex, setIndex, { completedAt: Date.now(), isPR: isNewPR, id: setId });
      if (isNewPR) {
        const sessionId = useActiveSessionStore.getState().session?.sessionId ?? '';
        await workoutRepo.savePersonalRecord({
          exerciseId: exercise.exerciseId, exerciseName: exercise.exerciseName,
          weightKg: set.weightKg, reps: set.reps,
          e1rm: calculateE1RM(set.weightKg, set.reps), achievedAt: Date.now(), sessionId,
        });
      }
      if (isNewPR && hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (hapticEnabled) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      const completedCount = exercise.completedSets.filter((s) => s.completedAt > 0).length;
      const totalSets = exercise.completedSets.length;
      const setLabel = `Set ${completedCount} · ${totalSets} sets`;
      onStartRest(exercise.restSeconds || defaultRestSeconds, exercise.exerciseName, setLabel);
    },
    [exercise, exerciseIndex, onCompleteSet, onStartRest, defaultRestSeconds, hapticEnabled, workoutRepo],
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
              <Text className="text-base font-sans-bold text-text-secondary" style={{ textDecorationLine: 'line-through' }}>
                {exercise.exerciseName}
              </Text>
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
          <Text className="text-lg font-sans-bold text-text-primary flex-1" numberOfLines={1}>
            {exercise.exerciseName}
          </Text>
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
                  backgroundColor: '#2A2A2A', borderRadius: 12, paddingVertical: 6, minWidth: 170,
                  elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.45, shadowRadius: 10,
                  borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
                }}
              >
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
          <AnimatedPressable scaleValue={0.95} onPress={() => onAddSet(exerciseIndex)} className="px-md py-xs bg-bg-tertiary rounded-lg">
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
    </View>
  );
});
