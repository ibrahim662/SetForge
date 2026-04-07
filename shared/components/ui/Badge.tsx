import React from 'react';
import { View, Text } from 'react-native';
import type { MuscleGroup } from '@/shared/types';

interface BadgeProps {
  label: string;
  color?: string;
  bgColor?: string;
}

function BadgeComponent({ label, color, bgColor }: BadgeProps) {
  return (
    <View
      className={`rounded-full px-sm py-xs ${bgColor ?? 'bg-accent-muted'}`}
    >
      <Text
        className={`text-xs font-sans-bold ${color ?? 'text-accent'}`}
      >
        {label}
      </Text>
    </View>
  );
}

export const Badge = React.memo(BadgeComponent);

// Muscle group color mapping — maps specific muscle groups to the 8 color categories
const MUSCLE_COLORS: Record<MuscleGroup, { text: string; bg: string }> = {
  Chest: { text: 'text-muscle-chest', bg: 'bg-muscle-chest-muted' },
  Back: { text: 'text-muscle-back', bg: 'bg-muscle-back-muted' },
  Shoulders: { text: 'text-muscle-shoulders', bg: 'bg-muscle-shoulders-muted' },
  Triceps: { text: 'text-muscle-arms', bg: 'bg-muscle-arms-muted' },
  Biceps: { text: 'text-muscle-arms', bg: 'bg-muscle-arms-muted' },
  Quads: { text: 'text-muscle-legs', bg: 'bg-muscle-legs-muted' },
  Hamstrings: { text: 'text-muscle-legs', bg: 'bg-muscle-legs-muted' },
  Glutes: { text: 'text-muscle-legs', bg: 'bg-muscle-legs-muted' },
  Calves: { text: 'text-muscle-legs', bg: 'bg-muscle-legs-muted' },
  Abs: { text: 'text-muscle-core', bg: 'bg-muscle-core-muted' },
  Forearms: { text: 'text-muscle-arms', bg: 'bg-muscle-arms-muted' },
  Traps: { text: 'text-muscle-back', bg: 'bg-muscle-back-muted' },
  Other: { text: 'text-muscle-other', bg: 'bg-muscle-other-muted' },
};

interface MuscleChipProps {
  muscleGroup: MuscleGroup;
}

function MuscleChipComponent({ muscleGroup }: MuscleChipProps) {
  const colors = MUSCLE_COLORS[muscleGroup] ?? MUSCLE_COLORS.Other;
  return (
    <View className={`rounded-full px-sm py-xs ${colors.bg}`}>
      <Text className={`text-xs font-sans-bold ${colors.text}`}>
        {muscleGroup}
      </Text>
    </View>
  );
}

export const MuscleChip = React.memo(MuscleChipComponent);
