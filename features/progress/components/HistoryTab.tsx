import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  useSharedValue,
  Easing,
} from 'react-native-reanimated';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatDateCompact } from '@/shared/utils/formatDate';
import { formatDurationCompact } from '@/shared/utils/formatDuration';
import type { WorkoutSession, WeightUnit } from '@/shared/types';

function formatVolumeCompact(kg: number, unit: WeightUnit): string {
  const value = unit === 'lbs' ? Math.round(kg * 2.20462) : Math.round(kg);
  return `${value.toLocaleString()} ${unit}`;
}

// ─── Session Row ────────────────────────────────────────────────────
interface SessionRowProps {
  session: WorkoutSession;
  weightUnit: WeightUnit;
  isExpanded: boolean;
  onToggle: () => void;
}

const SessionRow = React.memo(function SessionRow({
  session,
  weightUnit,
  isExpanded,
  onToggle,
}: SessionRowProps) {
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: withTiming(isExpanded ? '180deg' : '0deg', { duration: 200 }) },
    ],
  }));

  // Animated panel height: 0 → auto via maxHeight trick
  const maxH = useSharedValue(isExpanded ? 400 : 0);
  const opacityAnim = useSharedValue(isExpanded ? 1 : 0);

  React.useEffect(() => {
    maxH.value = withTiming(isExpanded ? 400 : 0, {
      duration: 250,
      easing: Easing.out(Easing.cubic),
    });
    opacityAnim.value = withTiming(isExpanded ? 1 : 0, { duration: 200 });
  }, [isExpanded, maxH, opacityAnim]);

  const bodyStyle = useAnimatedStyle(() => ({
    maxHeight: maxH.value,
    opacity: opacityAnim.value,
    overflow: 'hidden' as const,
  }));

  return (
    <View className="bg-bg-secondary rounded-xl border border-border-default overflow-hidden mb-sm">
      <Pressable
        onPress={onToggle}
        className="p-md flex-row items-center justify-between"
      >
        <View className="flex-1 mr-sm">
          <Text className="text-sm font-sans-medium text-text-primary">
            {session.dayName}
          </Text>
          <Text className="text-xs font-sans text-text-secondary mt-xs">
            {formatDateCompact(session.startedAt)} ·{' '}
            {formatDurationCompact(session.durationSeconds)} ·{' '}
            {formatVolumeCompact(session.totalVolumeKg, weightUnit)}
          </Text>
        </View>
        <Animated.View style={chevronStyle}>
          <Text className="text-text-tertiary text-base">▾</Text>
        </Animated.View>
      </Pressable>

      <Animated.View style={bodyStyle}>
        <View className="px-md pb-md border-t border-border-default pt-sm">
          {session.exercises.map((ex) => (
            <View key={ex.id} className="mb-xs">
              {ex.skipped ? (
                <Text className="text-xs text-text-tertiary line-through">
                  {ex.exerciseName}
                </Text>
              ) : (
                <View className="flex-row flex-wrap items-baseline">
                  <Text className="text-xs font-sans-medium text-text-secondary">
                    {ex.exerciseName}
                  </Text>
                  <Text className="text-xs text-text-tertiary ml-sm">
                    {ex.sets
                      .filter((s) => s.completedAt > 0)
                      .map((s) => `${s.weightKg}×${s.reps}`)
                      .join(', ')}
                  </Text>
                </View>
              )}
            </View>
          ))}
          {session.notes ? (
            <Text className="text-xs text-text-tertiary italic mt-xs">
              {session.notes}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
});

// ─── History Tab ────────────────────────────────────────────────────
interface HistoryTabProps {
  sessions: WorkoutSession[];
  weightUnit: WeightUnit;
  bottomInset: number;
}

export const HistoryTab = React.memo(function HistoryTab({
  sessions,
  weightUnit,
  bottomInset,
}: HistoryTabProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  if (sessions.length === 0) {
    return (
      <EmptyState
        title="No workouts yet"
        message="Start training!"
      />
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: bottomInset + 80,
        paddingTop: 4,
      }}
    >
      {sessions.map((item) => (
        <SessionRow
          key={item.id}
          session={item}
          weightUnit={weightUnit}
          isExpanded={expandedIds.has(item.id)}
          onToggle={() => toggleExpand(item.id)}
        />
      ))}
    </ScrollView>
  );
});
