import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { CartesianChart, Line, useChartPressState } from 'victory-native';
import { Circle } from '@shopify/react-native-skia';
import { useAnimatedReaction, runOnJS } from 'react-native-reanimated';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatWeight } from '@/shared/utils/formatWeight';
import { formatDateCompact } from '@/shared/utils/formatDate';
import { useTheme } from '@/shared/design/theme';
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { tokens } = useTheme();
  const chartColor = tokens['accent'];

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

  const mostTrained = useMemo(() => exerciseStats.slice(0, 5), [exerciseStats]);

  const autocomplete = useMemo(() => {
    if (!searchQuery.trim() || selectedId) return [];
    const q = searchQuery.toLowerCase();
    return exerciseStats
      .filter((e) => e.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [searchQuery, selectedId, exerciseStats]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return exerciseStats.find((e) => e.exerciseId === selectedId) ?? null;
  }, [selectedId, exerciseStats]);

  const handleSelect = useCallback((id: string, name: string) => {
    setSelectedId(id);
    setSearchQuery(name);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedId(null);
    setSearchQuery('');
  }, []);

  // Per-session max weight for the selected exercise (chronological)
  const { chartData, chartDates } = useMemo(() => {
    if (!selectedId) return { chartData: [], chartDates: [] };
    const points: { x: number; y: number }[] = [];
    const dates: string[] = [];
    const ordered = [...sessions].reverse();
    for (const session of ordered) {
      const ex = session.exercises.find((e) => e.exerciseId === selectedId);
      if (!ex) continue;
      const completed = ex.sets.filter((s) => s.completedAt > 0);
      if (completed.length === 0) continue;
      const maxWeight = Math.max(...completed.map((s) => s.weightKg));
      points.push({ x: points.length + 1, y: maxWeight });
      dates.push(formatDateCompact(session.startedAt));
    }
    return { chartData: points, chartDates: dates };
  }, [sessions, selectedId]);

  // Chart press state — always called (hooks must not be conditional)
  const { state: pressState, isActive } = useChartPressState({ x: 0, y: { y: 0 } });
  const [chartTooltip, setChartTooltip] = useState<{ xi: number; y: number } | null>(null);

  useEffect(() => {
    if (!isActive) setChartTooltip(null);
  }, [isActive]);

  useAnimatedReaction(
    () => ({ xi: pressState.x.value.value, y: pressState.y.y.value.value }),
    ({ xi, y }) => {
      'worklet';
      if (xi > 0) runOnJS(setChartTooltip)({ xi: Math.round(xi), y });
    },
  );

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
      {!selectedId && mostTrained.length > 0 && (
        <View className="mb-md">
          <Text className="text-xs text-text-tertiary mb-sm">Most trained</Text>
          <View className="flex-row flex-wrap gap-sm">
            {mostTrained.map((ex) => (
              <Pressable
                key={ex.exerciseId}
                onPress={() => handleSelect(ex.exerciseId, ex.name)}
                className="bg-bg-tertiary rounded-lg px-md py-xs"
              >
                <Text className="text-xs text-text-secondary">
                  {ex.name} ({ex.sets})
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Search input */}
      <TextInput
        className="bg-bg-secondary border border-border-default rounded-xl px-lg py-md text-sm text-text-primary font-sans mb-md"
        placeholder="Search exercises..."
        placeholderTextColor="#555555"
        value={searchQuery}
        onChangeText={(text) => {
          setSearchQuery(text);
          if (selectedId) setSelectedId(null);
        }}
      />

      {/* Autocomplete dropdown */}
      {autocomplete.length > 0 && (
        <View className="mb-md">
          {autocomplete.map((ex) => (
            <Pressable
              key={ex.exerciseId}
              onPress={() => handleSelect(ex.exerciseId, ex.name)}
              className="bg-bg-tertiary rounded-lg p-sm mb-xs"
            >
              <Text className="text-sm text-text-primary">{ex.name}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Selected exercise detail */}
      {selected && (
        <View>
          <Pressable onPress={handleBack} className="flex-row items-center mb-md">
            <Text className="text-xs text-text-tertiary">‹ Back</Text>
          </Pressable>

          <View className="bg-bg-secondary rounded-xl p-lg border border-border-default mb-md">
            <Text className="text-base font-sans-bold text-text-primary mb-sm">
              {selected.name}
            </Text>
            <View className="flex-row gap-xl">
              <View>
                <Text className="text-xl font-mono-medium text-accent">
                  {formatWeight(selected.bestWeight, weightUnit)}
                </Text>
                <Text className="text-xs text-text-tertiary">Best weight</Text>
              </View>
              <View>
                <Text className="text-xl font-mono-medium text-text-primary">
                  {selected.sets}
                </Text>
                <Text className="text-xs text-text-tertiary">Total sets</Text>
              </View>
              <View>
                <Text className="text-xl font-mono-medium text-text-primary">
                  {selected.sessionCount}
                </Text>
                <Text className="text-xs text-text-tertiary">Sessions</Text>
              </View>
            </View>
          </View>

          {/* Max-weight line chart */}
          <View className="bg-bg-secondary rounded-xl p-lg border border-border-default">
            <Text className="text-sm font-sans-medium text-text-secondary mb-sm">
              Max Weight ({weightUnit})
            </Text>
            {chartTooltip ? (
              <View className="items-center mb-sm">
                <Text className="text-base font-mono-medium text-text-primary">
                  {formatWeight(chartTooltip.y, weightUnit)}
                </Text>
                <Text className="text-xs text-text-tertiary">
                  {chartDates[chartTooltip.xi - 1] ?? ''}
                </Text>
              </View>
            ) : null}
            {chartData.length >= 2 ? (
              <View style={{ height: 160 }}>
                <CartesianChart
                  data={chartData}
                  xKey="x"
                  yKeys={['y']}
                  padding={{ left: 8, right: 8, top: 8, bottom: 8 }}
                  chartPressState={pressState}
                >
                  {({ points }) => (
                    <>
                      <Line
                        points={points.y}
                        color={chartColor}
                        strokeWidth={2}
                        curveType="linear"
                        animate={{ type: 'timing', duration: 300 }}
                      />
                      {isActive ? (
                        <Circle
                          cx={pressState.x.position}
                          cy={pressState.y.y.position}
                          r={5}
                          color={chartColor}
                        />
                      ) : null}
                    </>
                  )}
                </CartesianChart>
              </View>
            ) : (
              <Text className="text-xs text-text-tertiary text-center py-xl">
                Log 2+ sessions to see your progress chart
              </Text>
            )}
          </View>
        </View>
      )}
    </ScrollView>
  );
});
