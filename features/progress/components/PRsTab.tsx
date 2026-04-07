import React, { useMemo, useCallback } from 'react';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatDate } from '@/shared/utils/formatDate';
import { formatWeight } from '@/shared/utils/formatWeight';
import type { PersonalRecord, WeightUnit } from '@/shared/types';

// ─── PR Row ─────────────────────────────────────────────────────────
const PRRow = React.memo(function PRRow({
  pr,
  weightUnit,
}: {
  pr: PersonalRecord;
  weightUnit: WeightUnit;
}) {
  return (
    <View className="bg-bg-secondary rounded-xl p-md border border-border-default flex-row items-center justify-between mb-sm">
      <View className="flex-1 mr-sm">
        <Text
          className="text-sm font-sans-medium text-text-primary"
          numberOfLines={1}
        >
          {pr.exerciseName}
        </Text>
        <Text className="text-xs text-text-secondary">
          {formatDate(pr.achievedAt)}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-base font-mono-medium text-text-primary">
          {formatWeight(pr.weightKg, weightUnit)}
        </Text>
        <Text className="text-xs text-text-secondary">× {pr.reps} reps</Text>
      </View>
    </View>
  );
});

// ─── PRs Tab ────────────────────────────────────────────────────────
interface PRsTabProps {
  prs: PersonalRecord[];
  weightUnit: WeightUnit;
  bottomInset: number;
}

export const PRsTab = React.memo(function PRsTab({
  prs,
  weightUnit,
  bottomInset,
}: PRsTabProps) {
  const sorted = useMemo(
    () => [...prs].sort((a, b) => b.weightKg - a.weightKg),
    [prs],
  );

  const renderItem = useCallback(
    ({ item }: { item: PersonalRecord }) => (
      <PRRow pr={item} weightUnit={weightUnit} />
    ),
    [weightUnit],
  );

  if (sorted.length === 0) {
    return (
      <EmptyState title="No records yet" message="Start lifting!" />
    );
  }

  return (
    <FlashList
      data={sorted}
      renderItem={renderItem}
      keyExtractor={(item) => item.exerciseId}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: bottomInset + 80,
      }}
    />
  );
});
