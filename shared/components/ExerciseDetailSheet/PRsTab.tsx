import React from 'react';
import { View, Text } from 'react-native';
import { formatWeight } from '@/shared/utils/formatWeight';
import type { PersonalRecord, WeightUnit } from '@/shared/types';

interface Props {
  pr: PersonalRecord | null;
  weightUnit: WeightUnit;
}

export function PRsTab({ pr, weightUnit }: Props) {
  if (!pr) {
    return (
      <View className="flex-1 items-center justify-center px-lg py-5xl">
        <Text className="text-3xl mb-md">🏆</Text>
        <Text className="text-base font-sans-bold text-text-primary mb-xs text-center">
          No PR yet
        </Text>
        <Text className="text-sm font-sans text-text-tertiary text-center">
          Complete a set to establish your personal record.
        </Text>
      </View>
    );
  }

  const achievedDate = new Date(pr.achievedAt).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <View className="px-lg pt-lg">
      {/* PR card */}
      <View
        className="rounded-2xl p-xl mb-md"
        style={{ backgroundColor: 'rgba(251,191,36,0.08)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.25)' }}
      >
        <View className="flex-row items-center gap-sm mb-md">
          <Text className="text-2xl">🏆</Text>
          <Text className="text-base font-sans-bold text-warning">Personal Record</Text>
        </View>
        <Text className="text-4xl font-mono-medium text-text-primary mb-xs">
          {formatWeight(pr.weightKg, weightUnit)}
        </Text>
        <Text className="text-lg font-mono text-text-secondary mb-lg">
          × {pr.reps} {pr.reps === 1 ? 'rep' : 'reps'}
        </Text>
        {pr.e1rm > 0 ? (
          <View className="flex-row items-center gap-sm mb-md">
            <Text className="text-xs font-sans text-text-tertiary uppercase tracking-wider">
              Estimated 1RM
            </Text>
            <Text className="text-sm font-mono text-accent">
              {formatWeight(pr.e1rm, weightUnit)}
            </Text>
          </View>
        ) : null}
        <Text className="text-xs font-sans text-text-tertiary">
          Achieved {achievedDate}
        </Text>
      </View>

      {/* Weight info */}
      <View className="flex-row gap-sm">
        <View className="flex-1 bg-bg-tertiary rounded-xl p-md items-center">
          <Text className="text-xs font-sans text-text-tertiary mb-xs uppercase tracking-wider">
            Weight
          </Text>
          <Text className="text-lg font-mono text-text-primary">
            {formatWeight(pr.weightKg, weightUnit)}
          </Text>
        </View>
        <View className="flex-1 bg-bg-tertiary rounded-xl p-md items-center">
          <Text className="text-xs font-sans text-text-tertiary mb-xs uppercase tracking-wider">
            Reps
          </Text>
          <Text className="text-lg font-mono text-text-primary">{pr.reps}</Text>
        </View>
        {pr.e1rm > 0 ? (
          <View className="flex-1 bg-bg-tertiary rounded-xl p-md items-center">
            <Text className="text-xs font-sans text-text-tertiary mb-xs uppercase tracking-wider">
              Est. 1RM
            </Text>
            <Text className="text-lg font-mono text-accent">
              {formatWeight(pr.e1rm, weightUnit)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
