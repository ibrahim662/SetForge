import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { formatDuration } from '@/shared/utils/formatDuration';

interface WorkoutHeaderProps {
  dayName: string;
  elapsedSeconds: number;
  completedSetCount: number;
  totalSets: number;
  isReorderMode: boolean;
  onBack: () => void;
  onFinish: () => void;
  onStartReorder: () => void;
  onDoneReorder: () => void;
}

export const WorkoutHeader = React.memo(function WorkoutHeader({
  dayName,
  elapsedSeconds,
  completedSetCount,
  totalSets,
  isReorderMode,
  onBack,
  onFinish,
  onStartReorder,
  onDoneReorder,
}: WorkoutHeaderProps) {
  if (isReorderMode) {
    return (
      <View className="bg-bg-secondary border-b border-border-subtle">
        <View className="flex-row items-center justify-between px-lg" style={{ height: 56 }}>
          <View className="w-[44px]" />
          <Text className="text-xl font-heading text-text-primary">Reorder</Text>
          <Pressable
            onPress={onDoneReorder}
            className="px-lg py-xs rounded-full bg-success"
            style={{ minWidth: 80 }}
          >
            <Text className="text-sm font-sans-bold text-center text-text-inverse">Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="bg-bg-secondary border-b border-border-subtle">
      <View className="flex-row items-center justify-between px-lg" style={{ height: 56 }}>
        {/* Back */}
        <Pressable onPress={onBack} className="w-[44px] h-[44px] items-center justify-center">
          <Text className="text-text-secondary text-2xl font-sans">‹</Text>
        </Pressable>

        {/* Center: day name + timer */}
        <View className="flex-1 items-center mx-sm">
          <Text className="text-xl font-heading text-text-primary" numberOfLines={1}>
            {dayName}
          </Text>
          <Text className="text-xs font-mono text-text-tertiary" style={{ fontVariant: ['tabular-nums'] }}>
            {formatDuration(elapsedSeconds)}
          </Text>
        </View>

        {/* Reorder button */}
        <Pressable
          onPress={onStartReorder}
          className="w-[36px] h-[44px] items-center justify-center mr-xs"
        >
          <Text className="text-text-tertiary text-xl">⇅</Text>
        </Pressable>

        {/* Finish */}
        <Pressable
          onPress={onFinish}
          className={`px-lg py-xs rounded-full ${
            completedSetCount > 0 ? 'bg-success' : 'bg-bg-tertiary'
          }`}
          style={{ minWidth: 80 }}
        >
          <Text
            className={`text-sm font-sans-bold text-center ${
              completedSetCount > 0 ? 'text-text-inverse' : 'text-text-secondary'
            }`}
          >
            {completedSetCount > 0
              ? `Finish ${completedSetCount}/${totalSets}`
              : 'Finish'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});
