import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { CartesianChart, Line } from 'victory-native';
import { useTheme } from '@/shared/design/theme';
import { formatWeight } from '@/shared/utils/formatWeight';
import type { WeightUnit } from '@/shared/types';

interface SessionEntry {
  sessionId: string;
  date: number;
  sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
  maxWeight: number;
  totalVolume: number;
}

interface Props {
  sessions: SessionEntry[];
  weightUnit: WeightUnit;
}

export function HistoryTab({ sessions, weightUnit }: Props) {
  const { tokens } = useTheme();

  // Oldest first for chart x-axis progression
  const chartData = useMemo(
    () =>
      [...sessions]
        .reverse()
        .map((s, i) => ({ x: i + 1, y: s.maxWeight })),
    [sessions],
  );

  if (sessions.length === 0) {
    return (
      <View className="flex-1 items-center justify-center px-lg py-5xl">
        <Text className="text-3xl mb-md">📊</Text>
        <Text className="text-base font-sans-bold text-text-primary mb-xs text-center">
          No sessions yet
        </Text>
        <Text className="text-sm font-sans text-text-tertiary text-center">
          Complete a workout to see your history here.
        </Text>
      </View>
    );
  }

  return (
    <View className="px-lg pt-lg">
      {/* Max weight chart */}
      {chartData.length >= 2 ? (
        <View className="mb-md">
          <Text className="text-xs font-sans text-text-tertiary mb-sm uppercase tracking-wider">
            Max Weight Over Time
          </Text>
          <View className="bg-bg-tertiary rounded-xl p-md" style={{ height: 160 }}>
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={['y']}
              domainPadding={{ left: 8, right: 8, top: 16 }}
            >
              {({ points }) => (
                <Line
                  points={points.y}
                  color={tokens['accent']}
                  strokeWidth={2.5}
                  animate={{ type: 'timing', duration: 400 }}
                />
              )}
            </CartesianChart>
          </View>
        </View>
      ) : null}

      {/* Session list (newest first) */}
      <Text className="text-xs font-sans text-text-tertiary mb-sm uppercase tracking-wider">
        Session History
      </Text>
      {sessions.map((entry) => {
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const workSets = entry.sets.filter((s) => !s.isWarmup);
        return (
          <View
            key={entry.sessionId}
            className="bg-bg-tertiary rounded-xl p-md mb-sm"
          >
            <View className="flex-row items-center justify-between mb-xs">
              <Text className="text-sm font-sans-medium text-text-primary">{dateStr}</Text>
              <Text className="text-sm font-mono text-accent">
                {formatWeight(entry.maxWeight, weightUnit)}
              </Text>
            </View>
            <View className="flex-row gap-lg">
              <Text className="text-xs font-sans text-text-tertiary">
                {workSets.length} sets
              </Text>
              <Text className="text-xs font-sans text-text-tertiary">
                {formatWeight(entry.totalVolume, weightUnit)} vol
              </Text>
            </View>
            {/* Top sets */}
            <View className="flex-row flex-wrap gap-xs mt-xs">
              {workSets.slice(0, 5).map((s, i) => (
                <View key={i} className="bg-bg-secondary rounded-lg px-sm py-[2px]">
                  <Text className="text-xs font-mono text-text-secondary">
                    {formatWeight(s.weightKg, weightUnit)}×{s.reps}
                  </Text>
                </View>
              ))}
              {workSets.length > 5 ? (
                <View className="bg-bg-secondary rounded-lg px-sm py-[2px]">
                  <Text className="text-xs font-sans text-text-tertiary">+{workSets.length - 5}</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
