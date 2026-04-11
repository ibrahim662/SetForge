import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { MuscleChip, Badge } from '@/shared/components/ui/Badge';
import type { Exercise } from '@/shared/types';

interface Props {
  exercise: Exercise;
}

export function InfoTab({ exercise }: Props) {
  const mediaUri = exercise.customMediaUri ?? exercise.gifUrl;

  return (
    <>
      {/* GIF / placeholder */}
      <View className="w-full aspect-square bg-bg-tertiary overflow-hidden">
        {mediaUri ? (
          <Image
            source={{ uri: mediaUri }}
            style={{ flex: 1 }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-5xl font-sans-bold text-text-tertiary">
              {exercise.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      <View className="px-lg pt-lg">
        {/* Muscle + equipment chips */}
        <View className="flex-row flex-wrap gap-sm mb-md">
          {exercise.isCustom && exercise.customMuscles && exercise.customMuscles.length > 0 ? (
            exercise.customMuscles.map((m) => (
              <MuscleChip key={m} muscleGroup={m} />
            ))
          ) : (
            <>
              <MuscleChip muscleGroup={exercise.muscleGroup} />
              {exercise.secondaryMuscles?.map((m) => (
                <MuscleChip key={m} muscleGroup={m} />
              ))}
            </>
          )}
          <Badge
            label={exercise.equipment}
            color="text-text-secondary"
            bgColor="bg-bg-tertiary"
          />
          {exercise.isCustom ? (
            <Badge label="Custom" color="text-accent" bgColor="bg-accent-muted" />
          ) : null}
        </View>

        {/* Coaching notes */}
        {exercise.notes ? (
          <View className="bg-bg-tertiary rounded-xl p-md mb-md">
            <Text className="text-sm font-sans-bold text-text-primary mb-xs">Coaching Notes</Text>
            <Text className="text-sm font-sans text-text-secondary leading-relaxed">
              {exercise.notes}
            </Text>
          </View>
        ) : null}

        {/* Instructions */}
        {exercise.instructions && exercise.instructions.length > 0 ? (
          <View className="bg-bg-tertiary rounded-xl p-md mb-md">
            <Text className="text-sm font-sans-bold text-text-primary mb-sm">Instructions</Text>
            {exercise.instructions.map((step, idx) => (
              <View key={idx} className="flex-row gap-sm mb-xs">
                <Text className="text-xs font-mono text-text-tertiary w-[18px]">
                  {idx + 1}.
                </Text>
                <Text className="text-sm font-sans text-text-secondary flex-1 leading-relaxed">
                  {step}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </>
  );
}
