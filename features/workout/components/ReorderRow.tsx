import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { ActiveExercise } from '@/shared/types';

export const REORDER_ROW_HEIGHT = 56;

interface ReorderRowProps {
  exercise: ActiveExercise;
  drag: () => void;
  isActive: boolean;
}

export const ReorderRow = React.memo(function ReorderRow({
  exercise,
  drag,
  isActive,
}: ReorderRowProps) {
  return (
    <View
      style={{ height: REORDER_ROW_HEIGHT, marginBottom: 4, opacity: isActive ? 0.9 : 1 }}
      className="bg-bg-secondary border border-border-subtle rounded-xl flex-row items-center px-md"
    >
      <Pressable
        onLongPress={drag}
        delayLongPress={100}
        className="h-full w-full flex-row items-center justify-center"
      >
        <Text className="text-text-tertiary text-xl">≡</Text>
     
      <Text
        className="text-base font-sans-medium text-text-primary flex-1 ml-sm"
        numberOfLines={1}
      >
        {exercise.exerciseName}
      </Text>
       </Pressable>
    </View>
  );
});
