import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { useRoutines } from '@/features/routine/hooks/useRoutines';
import { useWorkoutSessions } from '@/features/workout/hooks/useWorkoutSessions';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { MuscleChip } from '@/shared/components/ui/Badge';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { FadeInView } from '@/shared/components/ui/FadeInView';
import { formatRepRange } from '@/shared/utils/repZone';
import { sheetVars } from '@/shared/design/theme';
import type { RoutineTemplate, WorkoutDay, WorkoutSession, MuscleGroup } from '@/shared/types';

// ─── Day Card ───────────────────────────────────────────────────────
function DayCard({
  day,
  dayIndex,
  onBodyPress,
}: {
  day: WorkoutDay;
  dayIndex: number;
  onBodyPress: () => void;
}) {
  if (day.isRestDay) {
    return (
      <Card className="mb-md opacity-60">
        <View className="flex-row items-center gap-md">
          <Text className="text-2xl">😴</Text>
          <View className="flex-1">
            <Text className="text-xs font-sans text-text-tertiary uppercase tracking-wider">
              Day {dayIndex + 1}
            </Text>
            <Text className="text-base font-sans-bold text-text-primary">
              {day.name || 'Rest Day'}
            </Text>
            <Text className="text-xs font-sans text-text-tertiary mt-xs">
              Recovery day
            </Text>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <AnimatedPressable onPress={onBodyPress} scaleValue={0.97}>
      <Card className="mb-md">
        <View className="flex-row items-center justify-between mb-md">
          <View className="flex-1">
            <Text className="text-xs font-sans text-text-tertiary uppercase tracking-wider">
              Day {dayIndex + 1}
            </Text>
            <Text className="text-base font-sans-bold text-text-primary">
              {day.name}
            </Text>
          </View>
        </View>

        {/* Exercise preview list */}
        <View className="gap-xs">
          {day.exercises.map((ex) => (
            <View key={ex.id} className="flex-row items-center gap-sm">
              <View className="w-[4px] h-[4px] rounded-full bg-text-tertiary" />
              <Text className="text-xs font-sans text-text-secondary flex-1" numberOfLines={1}>
                {ex.exerciseName}
              </Text>
              <Text className="text-xs font-sans text-text-tertiary">
                {ex.sets}×{formatRepRange(ex.repsMin, ex.repsMax)}
              </Text>
            </View>
          ))}
        </View>
      </Card>
    </AnimatedPressable>
  );
}

// ─── Workout Screen ─────────────────────────────────────────────────
const WorkoutScreen = React.memo(function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ routineId?: string }>();

  const { routines: allRoutines, load: loadRoutines } = useRoutines();
  const sessions = useWorkoutSessions();

  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    params.routineId ?? null,
  );
  const previewSheetRef = useRef<BottomSheetModal>(null);
  const [previewDay, setPreviewDay] = useState<WorkoutDay | null>(null);
  const [previewRoutineId, setPreviewRoutineId] = useState<string | null>(null);

  const handleDismissSheet = useCallback(() => previewSheetRef.current?.dismiss(), []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleDismissSheet} />,
    [handleDismissSheet],
  );

  useEffect(() => {
    loadRoutines();
    sessions.load();
  }, []);

  // Select first routine if none selected
  useEffect(() => {
    if (!selectedRoutineId && allRoutines.length > 0) {
      setSelectedRoutineId(allRoutines[0].id);
    }
  }, [allRoutines, selectedRoutineId]);

  // Handle routineId from navigation params
  useEffect(() => {
    if (params.routineId) {
      setSelectedRoutineId(params.routineId);
    }
  }, [params.routineId]);

  const selectedRoutine = useMemo(
    () => allRoutines.find((r) => r.id === selectedRoutineId) ?? null,
    [allRoutines, selectedRoutineId],
  );

  const handleDayBodyPress = useCallback(
    (routine: RoutineTemplate, day: WorkoutDay) => {
      setPreviewDay(day);
      setPreviewRoutineId(routine.id);
      previewSheetRef.current?.present();
    },
    [],
  );

  return (
    <ErrorBoundary>
      <View style={{ flex: 1 }}>
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
        {/* Header */}
        <View className="px-lg py-md">
          <Text className="text-xl font-sans-bold text-text-primary">
            {t('workout.selectWorkout')}
          </Text>
        </View>

        {allRoutines.length === 0 ? (
          <EmptyState
            title={t('workout.noRoutines')}
            message={t('empty.routines')}
            actionLabel={t('workout.createRoutine')}
            onAction={() => router.push('/routine/new')}
          />
        ) : (
          <>
            {/* Routine selector chips (shown when >1 routine) */}
            {allRoutines.length > 1 ? (
              <View style={{ marginBottom: 8 }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
                >
                  {allRoutines.map((routine) => (
                    <AnimatedPressable
                      key={routine.id}
                      scaleValue={0.92}
                      onPress={() => setSelectedRoutineId(routine.id)}
                      className={`h-[32px] px-[14px] rounded-full items-center justify-center ${
                        selectedRoutineId === routine.id
                          ? 'bg-accent'
                          : 'bg-bg-tertiary'
                      }`}
                    >
                      <Text
                        className={`text-[13px] font-sans-medium ${
                          selectedRoutineId === routine.id
                            ? 'text-text-inverse'
                            : 'text-text-secondary'
                        }`}
                      >
                        {routine.name}
                      </Text>
                    </AnimatedPressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* Day cards for selected routine */}
            {selectedRoutine ? (
              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: insets.bottom + 80,
                }}
              >
                {selectedRoutine.days.map((day, idx) => (
                  <FadeInView key={day.id} delay={idx * 60}>
                  <DayCard
                    day={day}
                    dayIndex={idx}
                    onBodyPress={() => handleDayBodyPress(selectedRoutine, day)}
                  />
                  </FadeInView>
                ))}
              </ScrollView>
            ) : null}
          </>
        )}

        {/* Day Preview Bottom Sheet */}
        <BottomSheetModal
          ref={previewSheetRef}
          enableDynamicSizing
          enablePanDownToClose
          backdropComponent={renderBackdrop}
          backgroundStyle={{ backgroundColor: '#1A1A1A' }}
          handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
        >
          <BottomSheetView style={[sheetVars, { paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 24) }]}>
            {previewDay ? (
              <>
                <Text className="text-lg font-sans-bold text-text-primary mb-md">
                  {previewDay.name}
                </Text>
                {previewDay.isRestDay ? (
                  <View className="items-center py-xl gap-sm">
                    <Text className="text-4xl">😴</Text>
                    <Text className="text-sm font-sans text-text-secondary text-center">
                      This is a rest day — no workout scheduled.
                    </Text>
                  </View>
                ) : (
                  <>
                    <View className="gap-sm mb-lg">
                      {previewDay.exercises.map((ex) => (
                        <View
                          key={ex.id}
                          className="flex-row items-center gap-md py-sm"
                        >
                          <MuscleChip muscleGroup={ex.muscleGroup} />
                          <Text className="text-sm font-sans text-text-primary flex-1" numberOfLines={1}>
                            {ex.exerciseName}
                          </Text>
                          <Text className="text-sm font-mono text-text-tertiary">
                            {ex.sets}×{formatRepRange(ex.repsMin, ex.repsMax)}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <Button
                      title={t('common.start')}
                      onPress={() => {
                        previewSheetRef.current?.dismiss();
                        if (previewRoutineId) {
                          router.push({
                            pathname: '/workout/active',
                            params: { routineId: previewRoutineId, dayId: previewDay.id },
                          });
                        }
                      }}
                      variant="primary"
                      size="lg"
                    />
                  </>
                )}
              </>
            ) : null}
          </BottomSheetView>
        </BottomSheetModal>
      </View>
      </View>
    </ErrorBoundary>
  );
});

export default WorkoutScreen;
