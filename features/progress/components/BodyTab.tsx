import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { CartesianChart, Line, useChartPressState } from 'victory-native';
import { Circle } from '@shopify/react-native-skia';
import { useAnimatedReaction, runOnJS } from 'react-native-reanimated';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatWeight, kgFromInput, displayWeight } from '@/shared/utils/formatWeight';
import { formatDateCompact } from '@/shared/utils/formatDate';
import { useTheme } from '@/shared/design/theme';
import type { BodyWeightEntry, WeightUnit } from '@/shared/types';

function paddedYDomain(values: number[]): [number, number] | undefined {
  if (values.length === 0) return undefined;

  const yMin = Math.min(...values);
  const yMax = Math.max(...values);

  if (yMin === yMax) {
    const delta = Math.max(Math.abs(yMin) * 0.1, 1);
    return [yMin - delta, yMax + delta];
  }

  const minBound = yMin >= 0 ? yMin * 0.9 : yMin * 1.1;
  const maxBound = yMax >= 0 ? yMax * 1.1 : yMax * 0.9;
  return [minBound, maxBound];
}

interface BodyTabProps {
  entries: BodyWeightEntry[];
  weightUnit: WeightUnit;
  trend: number | null;
  onLog: (weightKg: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  bottomInset: number;
}

export const BodyTab = React.memo(function BodyTab({
  entries,
  weightUnit,
  trend,
  onLog,
  onDelete,
  bottomInset,
}: BodyTabProps) {
  const [inputValue, setInputValue] = useState('');
  const { tokens } = useTheme();
  const chartHorizontalPadding = 24;
  const chartVerticalPadding = 20;

  // Chart data — chronological weight points (oldest → newest)
  const { chartData, chartDates } = useMemo(() => {
    const ordered = [...entries].reverse();
    const data = ordered.map((e, i) => ({
      x: i + 1,
      y: weightUnit === 'lbs' ? Math.round(e.weightKg * 2.20462 * 10) / 10 : e.weightKg,
    }));
    const dates = ordered.map((e) => e.date);
    return { chartData: data, chartDates: dates };
  }, [entries, weightUnit]);
  const chartYDomain = useMemo(
    () => paddedYDomain(chartData.map((point) => point.y)),
    [chartData],
  );

  // Chart press state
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

  const handleLog = useCallback(async () => {
    const num = parseFloat(inputValue);
    if (isNaN(num) || num <= 0) return;
    const kg = kgFromInput(num, weightUnit);
    await onLog(kg);
    setInputValue('');
  }, [inputValue, weightUnit, onLog]);

  const trendArrow =
    trend === null
      ? null
      : Math.abs(trend) < 0.1
        ? '→'
        : trend > 0
          ? '↑'
          : '↓';

  const trendColor =
    trend === null
      ? ''
      : Math.abs(trend) < 0.1
        ? 'text-text-tertiary'
        : trend > 0
          ? 'text-danger'
          : 'text-success';

  const trendText =
    trend === null
      ? ''
      : Math.abs(trend) < 0.1
        ? 'Stable'
        : `${trend > 0 ? '+' : '-'}${displayWeight(Math.abs(trend), weightUnit)} ${weightUnit}`;

  return (
    <ScrollView
      className="flex-1"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottomInset + 80 }}
    >
      <Text className="text-xs text-text-tertiary mb-md">
        Track your body weight over time. The rolling average smooths out daily
        fluctuations.
      </Text>

      {/* Log input row */}
      <View className="flex-row gap-sm mb-lg">
        <TextInput
          className="flex-1 bg-bg-secondary border border-border-default rounded-xl px-lg py-md text-sm text-text-primary font-sans"
          placeholder={`Weight (${weightUnit})`}
          placeholderTextColor="#555555"
          keyboardType="decimal-pad"
          value={inputValue}
          onChangeText={setInputValue}
          onSubmitEditing={handleLog}
        />
        <Pressable
          onPress={handleLog}
          className="bg-accent rounded-xl px-xl py-md items-center justify-center min-h-[44px]"
        >
          <Text className="text-text-inverse text-sm font-sans-medium">Log</Text>
        </Pressable>
      </View>

      {/* 7-Day Trend Card */}
      {trend !== null && (
        <View className="bg-bg-secondary rounded-xl p-md border border-border-default mb-lg flex-row items-center gap-md">
          <Text className={`text-2xl ${trendColor}`}>{trendArrow}</Text>
          <View>
            <Text className={`text-base font-mono-medium ${trendColor}`}>
              {trendText}
            </Text>
            <Text className="text-xs text-text-tertiary">7-day trend</Text>
          </View>
        </View>
      )}

      {/* Weight trend line chart (shown when ≥2 entries) */}
      {chartData.length >= 2 && (
        <View className="bg-bg-secondary rounded-xl p-lg border border-border-default mb-lg">
          <Text className="text-sm font-sans-medium text-text-secondary mb-sm">
            Weight over time ({weightUnit})
          </Text>
          {chartTooltip ? (
            <View className="items-center mb-sm">
              <Text className="text-base font-mono-medium text-text-primary">
                {chartTooltip.y.toFixed(1)} {weightUnit}
              </Text>
              <Text className="text-xs text-text-tertiary">
                {chartDates[chartTooltip.xi - 1] ?? ''}
              </Text>
            </View>
          ) : null}
          <View style={{ height: 140, overflow: 'visible' }}>
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={['y']}
              padding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: 8, bottom: 8 }}
              domainPadding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: chartVerticalPadding, bottom: chartVerticalPadding }}
              domain={chartYDomain ? { y: chartYDomain } : undefined}
              chartPressState={pressState}
            >
              {({ points }) => (
                <>
                  <Line
                    points={points.y}
                    color={tokens['accent']}
                    strokeWidth={2}
                    curveType="linear"
                    animate={{ type: 'timing', duration: 300 }}
                  />
                  {isActive ? (
                    <Circle
                      cx={pressState.x.position}
                      cy={pressState.y.y.position}
                      r={5}
                      color={tokens['accent']}
                    />
                  ) : null}
                </>
              )}
            </CartesianChart>
          </View>
        </View>
      )}

      {/* Log history */}
      {entries.length === 0 ? (
        <EmptyState
          title="No entries yet"
          message="Log your first body weight above!"
        />
      ) : (
        entries.map((entry) => (
          <View
            key={entry.id}
            className="flex-row items-center justify-between bg-bg-secondary rounded-lg p-sm border border-border-default mb-xs"
          >
            <Text className="text-sm text-text-secondary">{entry.date}</Text>
            <Text className="text-sm font-sans-medium text-text-primary">
              {formatWeight(entry.weightKg, weightUnit)}
            </Text>
            <Pressable
              onPress={() => void onDelete(entry.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="ml-sm"
            >
              <Text className="text-danger text-base">✕</Text>
            </Pressable>
          </View>
        ))
      )}
    </ScrollView>
  );
});
