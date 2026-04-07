import React, { useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { displayWeight } from '@/shared/utils/formatWeight';
import type { ActiveExercise } from '@/shared/types';

const MUSCLE_BORDER: Record<string, string> = {
  Chest: '#F87171', Back: '#60A5FA', Shoulders: '#FBBF24',
  Triceps: '#C084FC', Biceps: '#C084FC', Quads: '#4ADE80',
  Hamstrings: '#4ADE80', Glutes: '#4ADE80', Calves: '#4ADE80',
  Abs: '#FB923C', Forearms: '#C084FC', Traps: '#60A5FA', Other: '#8A8A8A',
};

interface CompletedExerciseBarProps {
  exercise: ActiveExercise;
  weightUnit: 'kg' | 'lbs';
  onExpand: () => void;
}

export const CompletedExerciseBar = React.memo(function CompletedExerciseBar({
  exercise,
  weightUnit,
  onExpand,
}: CompletedExerciseBarProps) {
  const borderColor = MUSCLE_BORDER[exercise.muscleGroup] ?? '#8A8A8A';

  const completedCount = exercise.completedSets.filter(
    (s) => s.completedAt > 0,
  ).length;
  const totalSets = exercise.completedSets.length;

  const totalVolume = exercise.completedSets
    .filter((s) => s.completedAt > 0)
    .reduce((sum, s) => sum + s.weightKg * s.reps, 0);

  const volDisplay = displayWeight(totalVolume, weightUnit);
  const unitLabel = weightUnit === 'lbs' ? 'lbs' : 'kg';

  return (
    <Pressable onPress={onExpand}>
      <View
        className="bg-bg-secondary border border-border-subtle rounded-2xl overflow-hidden mb-sm flex-row items-center px-md"
        style={{ height: 52, borderLeftWidth: 3, borderLeftColor: borderColor }}
      >
        <Text className="text-sm font-sans-medium text-text-primary flex-1" numberOfLines={1}>
          {exercise.exerciseName}
        </Text>
        <Text className="text-xs font-mono text-text-tertiary mr-md">
          {completedCount}/{totalSets} ✓
        </Text>
        <Text className="text-xs font-mono text-text-secondary mr-sm">
          {Math.round(volDisplay)} {unitLabel}
        </Text>
        <Text className="text-text-tertiary text-sm">›</Text>
      </View>
    </Pressable>
  );
});
