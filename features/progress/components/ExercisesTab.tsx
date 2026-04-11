import React, { useMemo, useState, useCallback } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatWeight } from '@/shared/utils/formatWeight';
import { useExerciseDetailStore } from '@/features/library/store/exerciseDetailStore';
import type { WorkoutSession, WeightUnit } from '@/shared/types';

interface ExerciseData {
  exerciseId: string;
  name: string;
  muscle: string;
  sets: number;
  bestWeight: number;
  totalVolume: number;
  sessionCount: number;
}

interface ExercisesTabProps {
  sessions: WorkoutSession[];
  weightUnit: WeightUnit;
  bottomInset: number;
}

export const ExercisesTab = React.memo(function ExercisesTab({
  sessions,
  weightUnit,
  bottomInset,
}: ExercisesTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const openDetail = useExerciseDetailStore((s) => s.open);

  const exerciseStats = useMemo(() => {
    const map: Record<string, ExerciseData> = {};
    for (const session of sessions) {
      for (const ex of session.exercises) {
        if (ex.skipped) continue;
        if (!map[ex.exerciseId]) {
          map[ex.exerciseId] = {
            exerciseId: ex.exerciseId,
            name: ex.exerciseName,
            muscle: ex.muscleGroup,
            sets: 0,
            bestWeight: 0,
            totalVolume: 0,
            sessionCount: 0,
          };
        }
        const entry = map[ex.exerciseId];
        const completed = ex.sets.filter((s) => s.completedAt > 0);
        entry.sets += completed.length;
        entry.sessionCount += 1;
        for (const s of completed) {
          if (s.weightKg > entry.bestWeight) entry.bestWeight = s.weightKg;
          entry.totalVolume += s.weightKg * s.reps;
        }
      }
    }
    return Object.values(map).sort((a, b) => b.sets - a.sets);
  }, [sessions]);

  const mostTrained = useMemo(() => exerciseStats.slice(0, 8), [exerciseStats]);

  const autocomplete = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return exerciseStats
      .filter((e) => e.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [searchQuery, exerciseStats]);

  const handleOpen = useCallback((id: string) => {
    openDetail(id);
  }, [openDetail]);

  if (sessions.length === 0) {
    return (
      <EmptyState
        title="No workouts yet"
        message="Start training to see exercise stats!"
      />
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomInset + 80 }}
    >
      {/* Most trained quick-picks */}
      {!searchQuery && mostTrained.length > 0 && (
        <View className="mb-md">
          <Text className="text-xs text-text-tertiary mb-sm uppercase tracking-wider">Most Trained</Text>
          <View className="flex-row flex-wrap gap-sm">
            {mostTrained.map((ex) => (
              <Pressable
                key={ex.exerciseId}
                onPress={() => handleOpen(ex.exerciseId)}
                className="bg-bg-tertiary rounded-lg px-md py-xs"
              >
                <Text className="text-xs font-sans text-text-secondary">
                  {ex.name}
                </Text>
                <Text className="text-[10px] font-mono text-text-tertiary">
                  {ex.sets} sets
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Search input */}
      <TextInput
        className="bg-bg-secondary border border-border-default rounded-xl px-lg py-md text-sm text-text-primary font-sans mb-md"
        placeholder="Search exercise history..."
        placeholderTextColor="#555555"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Search results */}
      {autocomplete.length > 0 ? (
        <View className="mb-md">
          {autocomplete.map((ex) => (
            <Pressable
              key={ex.exerciseId}
              onPress={() => handleOpen(ex.exerciseId)}
              className="bg-bg-tertiary rounded-xl px-md py-sm mb-xs flex-row items-center justify-between"
            >
              <View className="flex-1">
                <Text className="text-sm font-sans-medium text-text-primary" numberOfLines={1}>
                  {ex.name}
                </Text>
                <Text className="text-xs font-sans text-text-tertiary">
                  {ex.sets} sets · {ex.sessionCount} sessions · {formatWeight(ex.bestWeight, weightUnit)} best
                </Text>
              </View>
              <Text className="text-text-tertiary text-sm ml-sm">›</Text>
            </Pressable>
          ))}
        </View>
      ) : searchQuery.trim() ? (
        <Text className="text-sm font-sans text-text-tertiary text-center py-lg">No exercises found</Text>
      ) : null}
    </ScrollView>
  );
});
