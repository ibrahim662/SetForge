import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { useExerciseRepository, useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { sheetVars } from '@/shared/design/theme';
import { Card } from '@/shared/components/ui/Card';
import { Badge, MuscleChip } from '@/shared/components/ui/Badge';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { formatWeight } from '@/shared/utils/formatWeight';
import type { Exercise } from '@/shared/types';

function ExerciseDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseRepo = useExerciseRepository();
  const workoutRepo = useWorkoutRepository();
  const weightUnit = useSettingsStore((s) => s.weightUnit);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [volumeHistory, setVolumeHistory] = useState<Array<{ date: string; volumeKg: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      const ex = await exerciseRepo.getExerciseById(id);
      setExercise(ex);

      if (ex) {
        const history = await workoutRepo.getVolumeHistory(ex.id, 10);
        setVolumeHistory(history);
      }
      setIsLoading(false);
    };
    load();
  }, [id, exerciseRepo, workoutRepo]);

  if (isLoading) return <LoadingScreen />;

  if (!exercise) {
    return (
      <View className="flex-1 bg-bg-primary items-center justify-center">
        <Text className="text-text-secondary font-sans">
          {t('exerciseDetail.notFound')}
        </Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View className="flex-1 bg-bg-primary" style={[{ paddingTop: insets.top }, sheetVars]}>
        {/* Header */}
        <View collapsable={false} className="flex-row items-center px-lg py-md border-b border-border-subtle">
          <Pressable onPress={() => router.back()} className="py-xs px-sm mr-md">
            <Text className="text-base font-sans text-text-secondary">{t('common.back')}</Text>
          </Pressable>
          <Text className="text-lg font-sans-bold text-text-primary flex-1" numberOfLines={1}>
            {exercise.name}
          </Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        >
          {/* GIF / custom media */}
          {(exercise.customMediaUri ?? exercise.gifUrl) ? (
            <View className="aspect-square bg-bg-secondary">
              <Image
                source={{ uri: exercise.customMediaUri ?? exercise.gifUrl }}
                style={{ flex: 1 }}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </View>
          ) : (
            <View className="h-[200px] bg-bg-secondary items-center justify-center">
              <Text className="text-4xl">🏋️</Text>
            </View>
          )}

          <View className="px-lg pt-lg">
            {/* Muscle & Equipment */}
            <View className="flex-row items-center gap-sm mb-md flex-wrap">
              <MuscleChip muscleGroup={exercise.muscleGroup} />
              {exercise.secondaryMuscles?.map((m) => (
                <MuscleChip key={m} muscleGroup={m} />
              ))}
              <Badge
                label={exercise.equipment}
                color="text-text-secondary"
                bgColor="bg-bg-tertiary"
              />
              {exercise.isCustom ? (
                <Badge
                  label={t('exerciseDetail.custom')}
                  color="text-accent"
                  bgColor="bg-accent-muted"
                />
              ) : null}
            </View>

            {/* Coaching Notes */}
            {exercise.notes ? (
              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-xs">
                  {t('exerciseDetail.coachingNotes')}
                </Text>
                <Text className="text-sm font-sans text-text-secondary">
                  {exercise.notes}
                </Text>
              </Card>
            ) : null}

            {/* Instructions */}
            {exercise.instructions && exercise.instructions.length > 0 ? (
              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-sm">
                  Instructions
                </Text>
                {exercise.instructions.map((step, idx) => (
                  <View key={idx} className="flex-row gap-sm mb-xs">
                    <Text className="text-xs font-mono text-text-tertiary w-[16px]">
                      {idx + 1}.
                    </Text>
                    <Text className="text-sm font-sans text-text-secondary flex-1">
                      {step}
                    </Text>
                  </View>
                ))}
              </Card>
            ) : null}

            {/* Volume History */}
            {volumeHistory.length > 0 ? (
              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-sm">
                  {t('exerciseDetail.recentVolume')}
                </Text>
                {volumeHistory.map((entry, idx) => (
                  <View key={`${entry.date}-${idx}`} className="flex-row items-center justify-between py-xs">
                    <Text className="text-xs font-sans text-text-tertiary">{entry.date}</Text>
                    <Text className="text-sm font-mono text-text-primary">
                      {formatWeight(entry.volumeKg, weightUnit)}
                    </Text>
                  </View>
                ))}
              </Card>
            ) : null}
          </View>
        </ScrollView>
      </View>
    </ErrorBoundary>
  );
}

export default ExerciseDetailScreen;
