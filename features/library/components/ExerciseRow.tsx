import React, { useCallback, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { MuscleChip } from '@/shared/components/ui/Badge';
import type { Exercise } from '@/shared/types';

export interface ExerciseRowProps {
  exercise: Exercise;
  /** Called when the row is tapped. Passes the exercise id for routing, or the
   *  full exercise object for direct selection (use onSelect instead). */
  onPress?: (id: string) => void;
  /** Called with the full Exercise object. Use this in pickers instead of onPress. */
  onSelect?: (exercise: Exercise) => void;
  /** When true, shows a "+" indicator instead of "›". Defaults to false. */
  selectable?: boolean;
}

export const ExerciseRow = React.memo(function ExerciseRow({
  exercise,
  onPress,
  onSelect,
  selectable = false,
}: ExerciseRowProps) {
  const { t } = useTranslation();
  const [gifError, setGifError] = useState(false);

  const handlePress = useCallback(() => {
    if (onSelect) onSelect(exercise);
    else if (onPress) onPress(exercise.id);
  }, [onPress, onSelect, exercise]);

  return (
    <Pressable
      onPress={handlePress}
      className="flex-row items-center px-lg py-md bg-bg-tertiary rounded-xl border border-border-subtle mb-sm mx-lg"
    >
      <View className="w-[48px] h-[48px] rounded-md bg-bg-secondary items-center justify-center mr-md overflow-hidden">
        {(exercise.gifUrl || exercise.customMediaUri) && !gifError ? (
          <Image
            source={{ uri: exercise.customMediaUri ?? exercise.gifUrl }}
            style={{ width: 48, height: 48 }}
            contentFit="cover"
            autoplay={false}
            cachePolicy="memory-disk"
            onError={() => setGifError(true)}
          />
        ) : (
          <Text className="text-lg font-sans-bold text-text-tertiary">
            {exercise.name.charAt(0)}
          </Text>
        )}
      </View>
      <View className="flex-1 min-w-0">
        <View className="flex-row items-center" style={{ gap: 4 }}>
          <Text className="text-sm font-sans-medium text-text-primary flex-shrink" numberOfLines={1}>
            {exercise.name}
          </Text>
          {!selectable && (
            <Text className="text-text-secondary text-xs">ⓘ</Text>
          )}
        </View>
        <View className="flex-row items-center gap-sm mt-xs flex-wrap">
          {exercise.isCustom && exercise.customMuscles && exercise.customMuscles.length > 0 ? (
            exercise.customMuscles.map((m) => (
              <MuscleChip key={m} muscleGroup={m} />
            ))
          ) : (
            <MuscleChip muscleGroup={exercise.muscleGroup} />
          )}
          <Text className="text-xs font-sans text-text-tertiary">
            {t(`equipment.${exercise.equipment}`)}
          </Text>
          {exercise.isCustom ? (
            <Text className="text-xs font-sans-medium text-warning">Custom</Text>
          ) : null}
        </View>
      </View>
      <Text className="text-text-tertiary text-sm ml-sm">
        {selectable ? '+' : '›'}
      </Text>
    </Pressable>
  );
});
