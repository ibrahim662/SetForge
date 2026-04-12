import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { useRoutines } from '@/features/routine/hooks/useRoutines';
import { useWorkoutSessions, useActiveSessionRestore } from '@/features/workout/hooks/useWorkoutSessions';
import { useBodyWeight } from '@/features/body/hooks/useBodyWeight';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useRoutineRepository } from '@/shared/context/RepositoryContext';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formatWeight } from '@/shared/utils/formatWeight';
import { formatDate } from '@/shared/utils/formatDate';
import { formatDurationLong } from '@/shared/utils/formatDuration';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { FadeInView } from '@/shared/components/ui/FadeInView';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { createDefaultRoutine } from '@/data/defaultRoutine';
import { shadows } from '@/shared/design/tokens';
import { useTheme } from '@/shared/design/theme';
import type { RoutineTemplate } from '@/shared/types';

// ─── Routine Card (2-col grid) ──────────────────────────────────────
interface RoutineCardProps {
  routine: RoutineTemplate;
  lastPerformed: string | null;
  onPress: () => void;
  onLongPress: () => void;
}

const RoutineCard = React.memo(function RoutineCard({
  routine,
  lastPerformed,
  onPress,
  onLongPress,
}: RoutineCardProps) {
  return (
    <AnimatedPressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      scaleValue={0.97}
      className="flex-1 min-h-[120px]"
    >
      <Card className="flex-1 justify-between">
        <View>
          <Text className="text-sm font-sans-bold text-text-primary leading-tight" numberOfLines={2}>
            {routine.name}
          </Text>
          <Text className="text-xs font-sans text-text-secondary mt-xs">
            {routine.days.length} days
          </Text>
        </View>
        <Text className="text-xs font-sans text-text-tertiary mt-sm">
          {lastPerformed ?? 'Never'}
        </Text>
      </Card>
    </AnimatedPressable>
  );
});

// ─── Home Logo ──────────────────────────────────────────────────────
interface HomeLogoProps {
  isDark: boolean;
  accentColor: string;
}
const HomeLogo = React.memo(function HomeLogo({ isDark, accentColor }: HomeLogoProps) {
  const iconOpacity = useSharedValue(0);
  const iconScale = useSharedValue(0.75);
  const setX = useSharedValue(-10);
  const setOpacity = useSharedValue(0);
  const forgeX = useSharedValue(10);
  const forgeOpacity = useSharedValue(0);

  useEffect(() => {
    // Icon: punches in — one crisp micro-overshoot, then locked. No wobble.
    iconOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
    iconScale.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.back(1.25)) });

    // SET: snaps from left — exponential decel, stops dead on target
    setOpacity.value = withDelay(80, withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) }));
    setX.value = withDelay(80, withTiming(0, { duration: 220, easing: Easing.out(Easing.exp) }));

    // FORGE: same but from right, 60ms later
    forgeOpacity.value = withDelay(140, withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) }));
    forgeX.value = withDelay(140, withTiming(0, { duration: 220, easing: Easing.out(Easing.exp) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const iconAnimStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));
  const setAnimStyle = useAnimatedStyle(() => ({
    opacity: setOpacity.value,
    transform: [{ translateX: setX.value }],
  }));
  const forgeAnimStyle = useAnimatedStyle(() => ({
    opacity: forgeOpacity.value,
    transform: [{ translateX: forgeX.value }],
  }));

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {/* S dumbbell icon */}
      <Animated.View
        style={[
          iconAnimStyle,
          !isDark && {
            shadowColor: accentColor,
            shadowOpacity: 0.45,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 2 },
          },
        ]}
      >
        <Image
          source={
            isDark
              ? require('@/assets/images/setforge-icon-dark.png')
              : require('@/assets/images/setforge-icon-light.png')
          }
          style={{ width: 40, height: 40 }}
          contentFit="contain"
        />
      </Animated.View>

      {/* SET · FORGE */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Animated.View style={setAnimStyle}>
          <Text
            style={{
              color: accentColor,
              fontSize: 27,
              fontFamily: 'BarlowCondensed_700Bold',
              letterSpacing: 2.5,
              lineHeight: 30,
              // light mode: subtle shadow so lime reads on pale bg
              ...(!isDark && {
                textShadowColor: 'rgba(0,0,0,0.18)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2,
              }),
            }}
            allowFontScaling={false}
          >
            SET
          </Text>
          {/* Thin lime accent rule — light mode only */}
          {!isDark && (
            <View
              style={{
                position: 'absolute',
                bottom: -1,
                left: 0,
                right: 0,
                height: 2,
                backgroundColor: accentColor,
                borderRadius: 1,
                opacity: 0.7,
              }}
            />
          )}
        </Animated.View>
        <Animated.View style={forgeAnimStyle}>
          <Text
            style={{
              color: isDark ? '#F5F5F0' : '#1A1A1A',
              fontSize: 27,
              fontFamily: 'BarlowCondensed_700Bold',
              letterSpacing: 2.5,
              lineHeight: 30,
            }}
            allowFontScaling={false}
          >
            FORGE
          </Text>
        </Animated.View>
      </View>
    </View>
  );
});

// ─── Home Screen ──────────────────────────────────────────────────────
const HomeScreen = React.memo(function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const routineRepo = useRoutineRepository();

  const { tokens, resolved } = useTheme();
  const sheetBg = tokens['bg-secondary'];
  const indicatorColor = tokens['border-strong'];

  const { routines: allRoutines, load: loadRoutines, deleteRoutine, duplicateRoutine } = useRoutines();
  const sessions = useWorkoutSessions();
  const { pendingSession, checkForActiveSession } = useActiveSessionRestore();
  const bodyWeight = useBodyWeight();

  // Context menu state
  const [contextRoutine, setContextRoutine] = useState<RoutineTemplate | null>(null);
  const [isSeedingStarter, setIsSeedingStarter] = useState(false);
  const [motivationIndex, setMotivationIndex] = useState(0);
  const contextSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const pulse = useSharedValue(1);

  const handleCloseContextSheet = useCallback(() => contextSheetRef.current?.dismiss(), []);
  const handleCloseDeleteSheet = useCallback(() => deleteSheetRef.current?.dismiss(), []);

  const renderContextBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleCloseContextSheet} />,
    [handleCloseContextSheet],
  );
  const renderDeleteBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleCloseDeleteSheet} />,
    [handleCloseDeleteSheet],
  );

  const loadingLines = useMemo(
    () => [
      t('workout.starterLoadingLine1'),
      t('workout.starterLoadingLine2'),
      t('workout.starterLoadingLine3'),
      t('workout.starterLoadingLine4'),
    ],
    [t],
  );

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 1.25 - pulse.value * 0.35,
  }));

  useEffect(() => {
    loadRoutines();
    sessions.load();
    checkForActiveSession();
    bodyWeight.load();
  }, []);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [pulse]);

  useEffect(() => {
    if (!isSeedingStarter) return;
    const id = setInterval(() => {
      setMotivationIndex((prev) => (prev + 1) % loadingLines.length);
    }, 1500);
    return () => clearInterval(id);
  }, [isSeedingStarter, loadingLines.length]);

  const handleRefresh = useCallback(() => {
    loadRoutines();
    sessions.load();
    bodyWeight.load();
  }, [loadRoutines, sessions, bodyWeight]);

  const recentSessions = useMemo(() => {
    if (sessions.state.status !== 'success') return [];
    return sessions.state.data.slice(0, 3);
  }, [sessions.state]);

  const suggestedDay = useMemo(() => {
    if (allRoutines.length === 0) return null;
    const routine = allRoutines[0];
    if (!routine.days.length) return null;

    let nextIdx = 0;
    if (sessions.state.status === 'success' && sessions.state.data.length > 0) {
      const lastSession = sessions.state.data.find((s) => s.routineId === routine.id);
      if (lastSession) {
        const lastDayIdx = routine.days.findIndex((d) => d.id === lastSession.dayId);
        nextIdx = (lastDayIdx + 1) % routine.days.length;
      }
    }

    // If the suggested day is a rest day, mark it as such but still return it
    // (so the home screen can show a "rest day" card instead of a start button)
    return { routine, day: routine.days[nextIdx] };
  }, [allRoutines, sessions.state]);

  const latestWeight = useMemo(() => {
    if (bodyWeight.state.status !== 'success' || bodyWeight.state.data.length === 0)
      return null;
    return bodyWeight.state.data[0];
  }, [bodyWeight.state]);

  const weekTrend = bodyWeight.getWeekTrend();

  const getLastPerformed = useCallback(
    (routineId: string): string | null => {
      if (sessions.state.status !== 'success') return null;
      const session = sessions.state.data.find((s) => s.routineId === routineId);
      return session ? formatDate(session.startedAt) : null;
    },
    [sessions.state],
  );

  // Single tap → navigate to Workout tab with this routine pre-selected
  const handleRoutinePress = useCallback(
    (routine: RoutineTemplate) => {
      router.push({
        pathname: '/(tabs)/workout',
        params: { routineId: routine.id },
      });
    },
    [router],
  );

  // Long press → open context bottom sheet
  const handleRoutineLongPress = useCallback(
    (routine: RoutineTemplate) => {
      setContextRoutine(routine);
      contextSheetRef.current?.present();
    },
    [],
  );

  const handleEdit = useCallback(() => {
    contextSheetRef.current?.close();
    if (contextRoutine) {
      router.push({ pathname: '/routine/[id]', params: { id: contextRoutine.id } });
    }
  }, [contextRoutine, router]);

  const handleDuplicate = useCallback(() => {
    contextSheetRef.current?.close();
    if (contextRoutine) {
      duplicateRoutine(contextRoutine.id);
    }
  }, [contextRoutine, duplicateRoutine]);

  const handleDeletePress = useCallback(() => {
    contextSheetRef.current?.dismiss();
    setTimeout(() => deleteSheetRef.current?.present(), 300);
  }, []);

  const confirmDelete = useCallback(() => {
    deleteSheetRef.current?.dismiss();
    if (contextRoutine) {
      deleteRoutine(contextRoutine.id);
    }
  }, [contextRoutine, deleteRoutine]);

  const seedStarterRoutine = useCallback(async () => {
    const existing = await routineRepo.getRoutines();
    if (existing.length === 0) {
      await routineRepo.saveRoutine(createDefaultRoutine());
    }
    await loadRoutines();
  }, [routineRepo, loadRoutines]);

  const minimumDelay = useCallback(
    (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    [],
  );

  const handleUseStarterPlan = useCallback(async () => {
    if (isSeedingStarter) return;
    setMotivationIndex(0);
    setIsSeedingStarter(true);
    try {
      await Promise.all([seedStarterRoutine(), minimumDelay(2000)]);
      router.replace('/(tabs)/workout');
    } finally {
      setIsSeedingStarter(false);
    }
  }, [isSeedingStarter, minimumDelay, router, seedStarterRoutine]);

  // Build 2-col grid pairs
  const routinePairs = useMemo(() => {
    const pairs: (RoutineTemplate | null)[][] = [];
    for (let i = 0; i < allRoutines.length; i += 2) {
      pairs.push([allRoutines[i], allRoutines[i + 1] ?? null]);
    }
    return pairs;
  }, [allRoutines]);

  if (isSeedingStarter) {
    return (
      <ErrorBoundary>
        <View
          style={{
            flex: 1,
            backgroundColor: tokens['bg-primary'],
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 24,
            gap: 18,
          }}
        >
          <View style={{ width: 110, height: 110, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View
              style={[
                {
                  position: 'absolute',
                  width: 92,
                  height: 92,
                  borderRadius: 46,
                    backgroundColor: tokens['accent-muted'],
                },
                pulseStyle,
              ]}
            />
            <Image
                source={
                  resolved === 'dark'
                    ? require('@/assets/images/setforge-icon-dark.png')
                    : require('@/assets/images/setforge-icon-light.png')
                }
              style={{ width: 58, height: 58 }}
              contentFit="contain"
            />
          </View>

            <Text className="text-2xl font-sans-bold text-text-primary">SetForge</Text>
            <Text className="text-sm font-sans text-text-secondary text-center">
            {loadingLines[motivationIndex]}
          </Text>
        </View>
      </ErrorBoundary>
    );
  }

  const isHomeEmpty = allRoutines.length === 0;

  return (
    <ErrorBoundary>
      <>
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
      <View
          style={{
            backgroundColor: tokens['bg-secondary'],
            borderBottomWidth: 1,
            borderBottomColor: tokens['accent-muted'],
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <HomeLogo isDark={resolved === 'dark'} accentColor={tokens['accent']} />
          <Text className="text-sm font-sans text-text-tertiary mt-xs">
            {t('home.yourRoutines')}
          </Text>
        </View>

        {isHomeEmpty ? (
          <View className="flex-1 px-lg pb-xl" style={{ paddingBottom: insets.bottom + 24 }}>
            <EmptyState
              title={t('home.noRoutines')}
              message={t('empty.routines')}
              actionLabel={t('workout.usePplStarterPlan')}
              onAction={handleUseStarterPlan}
            />
          </View>
        ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 100 }}
          refreshControl={
            <RefreshControl
              refreshing={sessions.state.status === 'loading'}
              onRefresh={handleRefresh}
              tintColor="#D4F53C"
            />
          }
        >
          {/* Continue Workout Banner */}
          {pendingSession ? (
            <FadeInView delay={0}>
            <AnimatedPressable
              onPress={() =>
                router.push({
                  pathname: '/workout/active',
                  params: {
                    routineId: pendingSession.routineId,
                    dayId: pendingSession.dayId,
                  },
                })
              }
              scaleValue={0.97}
              className="mb-lg"
            >
              <Card className="border-success">
                <View className="flex-row items-center gap-sm mb-xs">
                  <View className="w-[10px] h-[10px] rounded-full bg-success" />
                  <Text className="text-xs font-sans-medium text-success uppercase tracking-wider">
                    {t('home.workoutInProgress')}
                  </Text>
                </View>
                <Text className="text-sm font-sans-medium text-text-primary">
                  {pendingSession.dayName}
                </Text>
                <Button
                  title={t('home.continueWorkout')}
                  onPress={() =>
                    router.push({
                      pathname: '/workout/active',
                      params: {
                        routineId: pendingSession.routineId,
                        dayId: pendingSession.dayId,
                      },
                    })
                  }
                  variant="primary"
                  size="sm"
                  className="mt-md self-start"
                />
              </Card>
            </AnimatedPressable>
            </FadeInView>
          ) : null}

          {/* Suggestion Card */}
          {suggestedDay ? (
            <FadeInView delay={60}>
            <View className="mb-xl">
              <Text className="text-xs font-sans text-text-tertiary uppercase tracking-wider mb-xs">
                {t('home.todaySuggestion')}
              </Text>
              {suggestedDay.day.isRestDay ? (
                <Card>
                  <View className="flex-row items-center gap-md">
                    <Text className="text-2xl">😴</Text>
                    <View className="flex-1">
                      <Text className="text-sm font-sans-medium text-text-primary">
                        {suggestedDay.day.name || 'Rest Day'}
                      </Text>
                      <Text className="text-xs font-sans text-text-tertiary">
                        Recovery day — no workout scheduled
                      </Text>
                    </View>
                  </View>
                </Card>
              ) : (
                <AnimatedPressable
                  scaleValue={0.97}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/workout',
                      params: { routineId: suggestedDay.routine.id },
                    })
                  }
                >
                  <Card>
                    <Text className="text-sm font-sans text-text-primary">
                      {sessions.state.status === 'success' && sessions.state.data.length > 0
                        ? `Next up: ${suggestedDay.day.name} from ${suggestedDay.routine.name}`
                        : `Start with ${suggestedDay.day.name} from ${suggestedDay.routine.name}`}
                    </Text>
                    <Button
                      title={t('common.start')}
                      onPress={() =>
                        router.push({
                          pathname: '/workout/active',
                          params: {
                            routineId: suggestedDay.routine.id,
                            dayId: suggestedDay.day.id,
                          },
                        })
                      }
                      variant="primary"
                      size="sm"
                      className="mt-md self-start"
                    />
                  </Card>
                </AnimatedPressable>
              )}
            </View>
            </FadeInView>
          ) : null}

          {/* Routine Grid (2 columns) */}
          {allRoutines.length > 0 ? (
            <FadeInView delay={120}>
            <View className="gap-md mb-xl">
              {routinePairs.map((pair, i) => (
                <View key={i} className="flex-row gap-md">
                  {pair[0] ? (
                    <RoutineCard
                      routine={pair[0]}
                      lastPerformed={getLastPerformed(pair[0].id)}
                      onPress={() => handleRoutinePress(pair[0]!)}
                      onLongPress={() => handleRoutineLongPress(pair[0]!)}
                    />
                  ) : null}
                  {pair[1] ? (
                    <RoutineCard
                      routine={pair[1]}
                      lastPerformed={getLastPerformed(pair[1].id)}
                      onPress={() => handleRoutinePress(pair[1]!)}
                      onLongPress={() => handleRoutineLongPress(pair[1]!)}
                    />
                  ) : (
                    <View className="flex-1" />
                  )}
                </View>
              ))}
            </View>
            </FadeInView>
          ) : null}

          {/* Body Weight Widget */}
          {latestWeight ? (
            <FadeInView delay={180}>
            <View className="mb-xl">
              <Text className="text-sm font-sans-medium text-text-secondary mb-sm uppercase tracking-wider">
                {t('home.bodyWeight')}
              </Text>
              <AnimatedPressable
                scaleValue={0.97}
                onPress={() => router.push({ pathname: '/(tabs)/progress', params: { tab: 'body' } })}
              >
              <Card>
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-2xl font-mono-medium text-text-primary">
                      {formatWeight(latestWeight.weightKg, weightUnit)}
                    </Text>
                    <Text className="text-xs font-sans text-text-tertiary">
                      {t('home.todayWeight')}
                    </Text>
                  </View>
                  {weekTrend !== null ? (
                    <View className="items-end">
                      <Text
                        className={`text-sm font-mono-medium ${
                          weekTrend >= 0 ? 'text-success' : 'text-danger'
                        }`}
                      >
                        {weekTrend >= 0 ? '↑' : '↓'}{' '}
                        {formatWeight(Math.abs(weekTrend), weightUnit)}
                      </Text>
                      <Text className="text-xs font-sans text-text-tertiary">
                        {t('home.weekTrend')}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Card>
              </AnimatedPressable>
            </View>
            </FadeInView>
          ) : null}

          {/* Recent Sessions */}
          {recentSessions.length > 0 ? (
            <FadeInView delay={240}>
            <View className="mb-xl">
              <Text className="text-sm font-sans-medium text-text-secondary mb-sm uppercase tracking-wider">
                {t('home.recentSessions')}
              </Text>
              {recentSessions.map((session) => (
                <Card key={session.id} className="mb-sm">
                  <Text className="text-base font-sans-bold text-text-primary">
                    {session.routineName} — {session.dayName}
                  </Text>
                  <View className="flex-row items-center gap-lg mt-xs">
                    <Text className="text-xs font-sans text-text-secondary">
                      {formatDate(session.startedAt)}
                    </Text>
                    <Text className="text-xs font-mono text-text-secondary">
                      {formatDurationLong(session.durationSeconds)}
                    </Text>
                    <Text className="text-xs font-mono text-text-secondary">
                      {formatWeight(session.totalVolumeKg, weightUnit)}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
            </FadeInView>
          ) : null}
        </ScrollView>
        )}

        {/* FAB — Create Routine */}
        {!isHomeEmpty && (
          <AnimatedPressable
            onPress={() => router.push('/routine/new')}
            scaleValue={0.92}
            className="absolute bottom-0 right-0 mb-xl mr-lg w-[56px] h-[56px] rounded-full bg-accent items-center justify-center"
            style={[{ bottom: insets.bottom + 70 }, shadows.fab]}
          >
            <Text className="text-text-inverse text-2xl font-sans-bold">+</Text>
          </AnimatedPressable>
        )}

      </View>

        {/* Context Menu Bottom Sheet */}
        <BottomSheetModal
          ref={contextSheetRef}
          enableDynamicSizing
          enablePanDownToClose
          backdropComponent={renderContextBackdrop}
          backgroundStyle={{ backgroundColor: sheetBg }}
          handleIndicatorStyle={{ backgroundColor: indicatorColor }}
        >
          <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 24) }}>
            {contextRoutine ? (
              <>
                <Text className="text-base font-sans-bold text-text-primary mb-lg">
                  {contextRoutine.name}
                </Text>
                <AnimatedPressable scaleValue={0.97} onPress={handleEdit} className="flex-row items-center gap-md py-md">
                  <Text className="text-base">✏️</Text>
                  <Text className="text-base font-sans text-text-primary">{t('common.edit')}</Text>
                </AnimatedPressable>
                <AnimatedPressable scaleValue={0.97} onPress={handleDuplicate} className="flex-row items-center gap-md py-md">
                  <Text className="text-base">📋</Text>
                  <Text className="text-base font-sans text-text-primary">{t('routines.duplicate')}</Text>
                </AnimatedPressable>
                <AnimatedPressable scaleValue={0.97} onPress={handleDeletePress} className="flex-row items-center gap-md py-md">
                  <Text className="text-base">🗑</Text>
                  <Text className="text-base font-sans text-danger">{t('routines.delete')}</Text>
                </AnimatedPressable>
              </>
            ) : null}
          </BottomSheetView>
        </BottomSheetModal>

        {/* Delete Confirmation Sheet */}
        <BottomSheetModal
          ref={deleteSheetRef}
          enableDynamicSizing
          enablePanDownToClose
          backdropComponent={renderDeleteBackdrop}
          backgroundStyle={{ backgroundColor: sheetBg }}
          handleIndicatorStyle={{ backgroundColor: indicatorColor }}
        >
          <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 24) }}>
            <Text className="text-base font-sans-bold text-text-primary mb-xs">
              {t('routines.deleteConfirm', { name: contextRoutine?.name ?? '' })}
            </Text>
            <Text className="text-sm font-sans text-text-secondary mb-lg">
              {t('routines.deleteMessage')}
            </Text>
            <View className="flex-row gap-md">
              <AnimatedPressable
                scaleValue={0.96}
                onPress={() => deleteSheetRef.current?.dismiss()}
                className="flex-1 h-[48px] rounded-xl bg-bg-tertiary items-center justify-center"
              >
                <Text className="text-sm font-sans-medium text-text-secondary">{t('common.cancel')}</Text>
              </AnimatedPressable>
              <AnimatedPressable
                scaleValue={0.96}
                onPress={confirmDelete}
                className="flex-1 h-[48px] rounded-xl bg-danger items-center justify-center"
              >
                <Text className="text-sm font-sans-bold text-text-inverse">{t('routines.delete')}</Text>
              </AnimatedPressable>
            </View>
          </BottomSheetView>
        </BottomSheetModal>
      </>
    </ErrorBoundary>
  );
});

export default HomeScreen;
