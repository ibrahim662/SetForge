import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { CartesianChart, Line, Bar, useChartPressState } from 'victory-native';
import { Circle } from '@shopify/react-native-skia';
import { useAnimatedReaction, runOnJS } from 'react-native-reanimated';
import { useExerciseRepository, useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useTheme } from '@/shared/design/theme';
import { Card } from '@/shared/components/ui/Card';
import { Badge, MuscleChip } from '@/shared/components/ui/Badge';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { formatWeight, displayWeight } from '@/shared/utils/formatWeight';
import { formatDateCompact } from '@/shared/utils/formatDate';
import type { Exercise } from '@/shared/types';

type DetailTab = 'overview' | 'strength' | 'volume' | 'history';
type RangeFilter = '7d' | '1m' | '3m' | '6m' | 'all';

interface ExerciseSessionPoint {
  sessionId: string;
  date: number;
  sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
  maxWeight: number;
  totalVolume: number;
}

function e1rm(weightKg: number, reps: number) {
  return weightKg * (1 + reps / 30);
}

function bestSetOfSession(sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>) {
  const completed = sets.filter((s) => !s.isWarmup);
  if (completed.length === 0) return null;
  return completed.reduce((best, current) => {
    if (!best) return current;
    if (current.weightKg > best.weightKg) return current;
    if (current.weightKg === best.weightKg && current.reps > best.reps) return current;
    return best;
  }, null as { weightKg: number; reps: number; isWarmup: boolean } | null);
}

function getRangeStart(range: RangeFilter) {
  const now = Date.now();
  if (range === '7d') return now - 7 * 24 * 60 * 60 * 1000;
  if (range === '1m') return now - 30 * 24 * 60 * 60 * 1000;
  if (range === '3m') return now - 90 * 24 * 60 * 60 * 1000;
  if (range === '6m') return now - 180 * 24 * 60 * 60 * 1000;
  return 0;
}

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

function ExerciseDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseRepo = useExerciseRepository();
  const workoutRepo = useWorkoutRepository();
  const weightUnit = useSettingsStore((s) => s.weightUnit);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sessions, setSessions] = useState<ExerciseSessionPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [range, setRange] = useState<RangeFilter>('3m');
  const [showMediaSection, setShowMediaSection] = useState(false);
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [strengthTip, setStrengthTip] = useState<{ idx: number; y: number } | null>(null);
  const [volumeTip, setVolumeTip] = useState<{ idx: number; y: number } | null>(null);
  const [e1rmTip, setE1rmTip] = useState<{ idx: number; y: number } | null>(null);
  const [avgRepsTip, setAvgRepsTip] = useState<{ idx: number; y: number } | null>(null);

  const { state: strengthPressState, isActive: strengthActive } = useChartPressState({ x: 0, y: { max: 0 } });
  const { state: volumePressState, isActive: volumeActive } = useChartPressState({ x: 0, y: { volume: 0 } });
  const { state: e1rmPressState, isActive: e1rmActive } = useChartPressState({ x: 0, y: { e1rm: 0 } });
  const { state: avgRepsPressState, isActive: avgRepsActive } = useChartPressState({ x: 0, y: { avgReps: 0 } });

  useAnimatedReaction(
    () => ({ xi: strengthPressState.x.value.value, y: strengthPressState.y.max.value.value }),
    ({ xi, y }) => {
      'worklet';
      if (xi > 0) runOnJS(setStrengthTip)({ idx: Math.round(xi) - 1, y });
    },
  );

  useAnimatedReaction(
    () => ({ xi: volumePressState.x.value.value, y: volumePressState.y.volume.value.value }),
    ({ xi, y }) => {
      'worklet';
      if (xi > 0) runOnJS(setVolumeTip)({ idx: Math.round(xi) - 1, y });
    },
  );

  useAnimatedReaction(
    () => ({ xi: e1rmPressState.x.value.value, y: e1rmPressState.y.e1rm.value.value }),
    ({ xi, y }) => {
      'worklet';
      if (xi > 0) runOnJS(setE1rmTip)({ idx: Math.round(xi) - 1, y });
    },
  );

  useAnimatedReaction(
    () => ({ xi: avgRepsPressState.x.value.value, y: avgRepsPressState.y.avgReps.value.value }),
    ({ xi, y }) => {
      'worklet';
      if (xi > 0) runOnJS(setAvgRepsTip)({ idx: Math.round(xi) - 1, y });
    },
  );

  useEffect(() => {
    if (!strengthActive) setStrengthTip(null);
  }, [strengthActive]);

  useEffect(() => {
    if (!volumeActive) setVolumeTip(null);
  }, [volumeActive]);

  useEffect(() => {
    if (!e1rmActive) setE1rmTip(null);
  }, [e1rmActive]);

  useEffect(() => {
    if (!avgRepsActive) setAvgRepsTip(null);
  }, [avgRepsActive]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) return;
      const ex = await exerciseRepo.getExerciseById(id);
      const history = ex ? await workoutRepo.getSessionsForExercise(ex.id, 1000) : [];
      if (!active) return;
      setExercise(ex);
      setSessions(history);
      setIsLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, [id, exerciseRepo, workoutRepo]);

  const filteredSessionsAsc = useMemo(() => {
    const start = getRangeStart(range);
    return [...sessions]
      .filter((s) => (range === 'all' ? true : s.date >= start))
      .sort((a, b) => a.date - b.date);
  }, [sessions, range]);

  const filteredSessionsDesc = useMemo(
    () => [...filteredSessionsAsc].sort((a, b) => b.date - a.date),
    [filteredSessionsAsc],
  );

  const overviewStats = useMemo(() => {
    const allSets = sessions.flatMap((s) => s.sets.filter((set) => !set.isWarmup));
    const allTimeBest = allSets.reduce((best, cur) => {
      if (!best) return cur;
      if (cur.weightKg > best.weightKg) return cur;
      if (cur.weightKg === best.weightKg && cur.reps > best.reps) return cur;
      return best;
    }, null as { weightKg: number; reps: number; isWarmup: boolean } | null);

    const bestE1rm = allSets.reduce((best, cur) => Math.max(best, e1rm(cur.weightKg, cur.reps)), 0);
    const lastPerformed = sessions.length > 0 ? Math.max(...sessions.map((s) => s.date)) : null;

    const fourWeeksAgo = Date.now() - 28 * 24 * 60 * 60 * 1000;
    const recentSets = sessions
      .filter((s) => s.date >= fourWeeksAgo)
      .flatMap((s) => s.sets.filter((set) => !set.isWarmup));
    const avgWeight4Weeks =
      recentSets.length > 0
        ? recentSets.reduce((sum, set) => sum + set.weightKg, 0) / recentSets.length
        : 0;

    return {
      totalSessions: sessions.length,
      allTimeBest,
      bestE1rm,
      lastPerformed,
      avgWeight4Weeks,
    };
  }, [sessions]);

  const strengthData = useMemo(
    () =>
      filteredSessionsAsc.map((s, i) => {
        const best = bestSetOfSession(s.sets);
        const computedE1rm = best ? e1rm(best.weightKg, best.reps) : 0;
        return {
          x: i + 1,
          max: displayWeight(s.maxWeight, weightUnit),
          e1rm: displayWeight(computedE1rm, weightUnit),
          date: s.date,
          reps: best?.reps ?? 0,
        };
      }),
    [filteredSessionsAsc, weightUnit],
  );

  const volumeData = useMemo(
    () =>
      filteredSessionsAsc.map((s, i) => {
        const completed = s.sets.filter((set) => !set.isWarmup);
        const avgReps =
          completed.length > 0
            ? completed.reduce((sum, set) => sum + set.reps, 0) / completed.length
            : 0;
        return {
          x: i + 1,
          volume: displayWeight(s.totalVolume, weightUnit),
          avgReps,
          date: s.date,
          setCount: completed.length,
        };
      }),
    [filteredSessionsAsc, weightUnit],
  );

  const tabs: Array<{ key: DetailTab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'strength', label: 'Strength' },
    { key: 'volume', label: 'Volume' },
    { key: 'history', label: 'History' },
  ];

  const ranges: Array<{ key: RangeFilter; label: string }> = [
    { key: '7d', label: '7D' },
    { key: '1m', label: '1M' },
    { key: '3m', label: '3M' },
    { key: '6m', label: '6M' },
    { key: 'all', label: 'All' },
  ];
  const chartHorizontalPadding = 24;
  const chartVerticalPadding = 20;
  const chartDomainPadding = {
    left: chartHorizontalPadding,
    right: chartHorizontalPadding,
    top: chartVerticalPadding,
    bottom: chartVerticalPadding,
  };
  const volumeBarWidth = 16;
  const volumeBarDomainPadding = {
    left: volumeBarWidth / 2,
    right: volumeBarWidth / 2,
    top: chartVerticalPadding,
    bottom: chartVerticalPadding,
  };
  const strengthMaxDomain = useMemo(
    () => paddedYDomain(strengthData.map((point) => point.max)),
    [strengthData],
  );
  const strengthE1rmDomain = useMemo(
    () => paddedYDomain(strengthData.map((point) => point.e1rm)),
    [strengthData],
  );
  const volumeDomain = useMemo(
    () => paddedYDomain(volumeData.map((point) => point.volume)),
    [volumeData],
  );
  const avgRepsDomain = useMemo(
    () => paddedYDomain(volumeData.map((point) => point.avgReps)),
    [volumeData],
  );

  const toggleHistory = useCallback((sessionId: string) => {
    setExpandedHistory((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  }, []);

  if (isLoading) return <LoadingScreen />;

  if (!exercise) {
    return (
      <View className="flex-1 bg-bg-primary items-center justify-center">
        <Text className="text-text-secondary font-sans">{t('exerciseDetail.notFound')}</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center px-lg py-md border-b border-border-subtle">
          <Pressable onPress={() => router.back()} className="py-xs px-sm mr-md">
            <Text className="text-base font-sans text-text-secondary">{t('common.back')}</Text>
          </Pressable>
          <Text className="text-lg font-sans-bold text-text-primary flex-1" numberOfLines={1}>{exercise.name}</Text>
        </View>

        <View className="mx-lg mt-md mb-sm bg-bg-tertiary rounded-xl p-xs flex-row">
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className={`flex-1 py-sm rounded-lg items-center ${activeTab === tab.key ? 'bg-accent' : ''}`}
            >
              <Text className={`text-xs font-sans-medium ${activeTab === tab.key ? 'text-text-inverse' : 'text-text-tertiary'}`}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}>
          {activeTab === 'overview' && (
            <>
              <View className="flex-row items-center gap-sm mb-md flex-wrap">
                <MuscleChip muscleGroup={exercise.muscleGroup} />
                {exercise.secondaryMuscles?.map((m) => <MuscleChip key={m} muscleGroup={m} />)}
                <Badge label={exercise.equipment} color="text-text-secondary" bgColor="bg-bg-tertiary" />
              </View>

              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-sm">Overview</Text>
                  <View className="gap-sm">
                    <Text className="text-sm text-text-secondary">Sessions logged: <Text className="text-text-primary font-sans-medium">{overviewStats.totalSessions}</Text></Text>
                    <Text className="text-sm text-text-secondary">All-time PR: <Text className="text-text-primary font-sans-medium">{overviewStats.allTimeBest ? `${formatWeight(overviewStats.allTimeBest.weightKg, weightUnit)} × ${overviewStats.allTimeBest.reps}` : '-'}</Text></Text>
                    <Text className="text-sm text-text-secondary">Estimated 1RM: <Text className="text-text-primary font-sans-medium">{overviewStats.bestE1rm > 0 ? `${displayWeight(overviewStats.bestE1rm, weightUnit).toFixed(1)} ${weightUnit}` : '-'}</Text></Text>
                    <Text className="text-sm text-text-secondary">Last performed: <Text className="text-text-primary font-sans-medium">{overviewStats.lastPerformed ? formatDateCompact(overviewStats.lastPerformed) : '-'}</Text></Text>
                    <Text className="text-sm text-text-secondary">Avg weight (4 weeks): <Text className="text-text-primary font-sans-medium">{overviewStats.avgWeight4Weeks > 0 ? `${displayWeight(overviewStats.avgWeight4Weeks, weightUnit).toFixed(1)} ${weightUnit}` : '-'}</Text></Text>
                  </View>
              </Card>

              <Card className="mb-md">
                <Pressable className="px-md py-sm border-b border-border-subtle" onPress={() => setShowMediaSection((v) => !v)}>
                  <Text className="text-sm font-sans-medium text-text-primary">
                    {showMediaSection ? 'Hide exercise guide' : 'Show exercise guide'}
                  </Text>
                </Pressable>
                {showMediaSection && (
                  <View className="px-md py-md">
                    {(exercise.customMediaUri ?? exercise.gifUrl) ? (
                      <View className="h-[220px] rounded-xl bg-bg-secondary overflow-hidden mb-md">
                        <Image
                          source={{ uri: exercise.customMediaUri ?? exercise.gifUrl }}
                          style={{ flex: 1 }}
                          contentFit="contain"
                          cachePolicy="memory-disk"
                        />
                      </View>
                    ) : null}

                    {exercise.instructions.length > 0 ? (
                      <View className="gap-xs">
                        {exercise.instructions.map((step, idx) => (
                          <Text key={`${idx}-${step}`} className="text-sm text-text-secondary">{idx + 1}. {step}</Text>
                        ))}
                      </View>
                    ) : (
                      <Text className="text-sm text-text-tertiary">No instructions available.</Text>
                    )}
                  </View>
                )}
              </Card>
            </>
          )}

          {(activeTab === 'strength' || activeTab === 'volume') && (
            <View className="mb-md flex-row gap-sm">
              {ranges.map((r) => (
                <Pressable
                  key={r.key}
                  onPress={() => setRange(r.key)}
                  className={`h-[32px] px-[14px] rounded-full items-center justify-center ${range === r.key ? 'bg-accent' : 'bg-bg-tertiary'}`}
                >
                  <Text className={`text-[13px] font-sans-medium ${range === r.key ? 'text-text-inverse' : 'text-text-secondary'}`}>{r.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {activeTab === 'strength' && (
            <>
              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-xs">Max weight per session</Text>
                <Text className="text-xs text-text-tertiary mb-sm">Tap a point for date, weight and reps</Text>
                  {strengthTip && strengthData[strengthTip.idx] ? (
                    <View className="items-center mb-sm">
                      <Text className="text-base font-mono-medium text-text-primary">
                        {strengthData[strengthTip.idx].max.toFixed(1)} {weightUnit} × {strengthData[strengthTip.idx].reps}
                      </Text>
                      <Text className="text-xs text-text-tertiary">{formatDateCompact(strengthData[strengthTip.idx].date)}</Text>
                    </View>
                  ) : null}
                  <View style={{ height: 170, overflow: 'visible' }}>
                    <CartesianChart data={strengthData} xKey="x" yKeys={['max']} chartPressState={strengthPressState} padding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: 10, bottom: 8 }} domainPadding={chartDomainPadding} domain={strengthMaxDomain ? { y: strengthMaxDomain } : undefined}>
                      {({ points }) => (
                        <>
                          <Line points={points.max} color={tokens['accent']} strokeWidth={2.5} animate={{ type: 'timing', duration: 260 }} />
                          {points.max.map((point, idx) => {
                            if (typeof point.x !== 'number' || typeof point.y !== 'number') return null;
                            return <Circle key={`max-${idx}`} cx={point.x} cy={point.y} r={3.3} color={tokens['accent']} />;
                          })}
                          {strengthActive ? <Circle cx={strengthPressState.x.position} cy={strengthPressState.y.max.position} r={5} color={tokens['accent']} /> : null}
                        </>
                      )}
                    </CartesianChart>
                  </View>
              </Card>

              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-sm">Estimated 1RM trend</Text>
                  {e1rmTip && strengthData[e1rmTip.idx] ? (
                    <View className="items-center mb-sm">
                      <Text className="text-base font-mono-medium text-text-primary">
                        {strengthData[e1rmTip.idx].e1rm.toFixed(1)} {weightUnit}
                      </Text>
                      <Text className="text-xs text-text-tertiary">{formatDateCompact(strengthData[e1rmTip.idx].date)}</Text>
                    </View>
                  ) : null}
                  <View style={{ height: 150, overflow: 'visible' }}>
                    <CartesianChart data={strengthData} xKey="x" yKeys={['e1rm']} chartPressState={e1rmPressState} padding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: 10, bottom: 8 }} domainPadding={chartDomainPadding} domain={strengthE1rmDomain ? { y: strengthE1rmDomain } : undefined}>
                      {({ points }) => (
                        <>
                          <Line points={points.e1rm} color={tokens['accent-dim']} strokeWidth={2} animate={{ type: 'timing', duration: 260 }} />
                          {points.e1rm.map((point, idx) => {
                            if (typeof point.x !== 'number' || typeof point.y !== 'number') return null;
                            return <Circle key={`e1rm-${idx}`} cx={point.x} cy={point.y} r={3.3} color={tokens['accent-dim']} />;
                          })}
                          {e1rmActive ? <Circle cx={e1rmPressState.x.position} cy={e1rmPressState.y.e1rm.position} r={5} color={tokens['accent']} /> : null}
                        </>
                      )}
                    </CartesianChart>
                  </View>
              </Card>
            </>
          )}

          {activeTab === 'volume' && (
            <>
              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-xs">Total volume per session</Text>
                <Text className="text-xs text-text-tertiary mb-sm">Sets × reps × weight</Text>
                  {volumeTip && volumeData[volumeTip.idx] ? (
                    <View className="items-center mb-sm">
                      <Text className="text-base font-mono-medium text-text-primary">
                        {volumeData[volumeTip.idx].volume.toFixed(1)} {weightUnit}
                      </Text>
                      <Text className="text-xs text-text-tertiary">{formatDateCompact(volumeData[volumeTip.idx].date)}</Text>
                    </View>
                  ) : null}
                  <View style={{ height: 170, overflow: 'visible' }}>
                    <CartesianChart data={volumeData} xKey="x" yKeys={['volume']} chartPressState={volumePressState} padding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: 10, bottom: 8 }} domainPadding={volumeBarDomainPadding} domain={volumeDomain ? { y: volumeDomain } : undefined}>
                      {({ points, chartBounds }) => {
                        const activeVolumePoint = volumeTip ? points.volume[volumeTip.idx] : undefined;

                        return (
                          <>
                            <Bar points={points.volume} chartBounds={chartBounds} color={tokens['accent']} barWidth={volumeBarWidth} animate={{ type: 'timing', duration: 260 }} />
                            {volumeActive
                              && activeVolumePoint
                              && typeof activeVolumePoint.x === 'number'
                              && typeof activeVolumePoint.y === 'number'
                              ? (
                                <Circle
                                  cx={activeVolumePoint.x}
                                  cy={activeVolumePoint.y}
                                  r={5}
                                  color={tokens['accent']}
                                />
                                )
                              : null}
                          </>
                        );
                      }}
                    </CartesianChart>
                  </View>
              </Card>

              <Card className="mb-md">
                <Text className="text-sm font-sans-bold text-text-primary mb-sm">Average reps per set trend</Text>
                  {avgRepsTip && volumeData[avgRepsTip.idx] ? (
                    <View className="items-center mb-sm">
                      <Text className="text-base font-mono-medium text-text-primary">
                        {volumeData[avgRepsTip.idx].avgReps.toFixed(1)} reps/set
                      </Text>
                      <Text className="text-xs text-text-tertiary">{formatDateCompact(volumeData[avgRepsTip.idx].date)}</Text>
                    </View>
                  ) : null}
                  <View style={{ height: 150, overflow: 'visible' }}>
                    <CartesianChart data={volumeData} xKey="x" yKeys={['avgReps']} chartPressState={avgRepsPressState} padding={{ left: chartHorizontalPadding, right: chartHorizontalPadding, top: 10, bottom: 8 }} domainPadding={chartDomainPadding} domain={avgRepsDomain ? { y: avgRepsDomain } : undefined}>
                      {({ points }) => (
                        <>
                          <Line points={points.avgReps} color={tokens['accent-dim']} strokeWidth={2} animate={{ type: 'timing', duration: 260 }} />
                          {points.avgReps.map((point, idx) => {
                            if (typeof point.x !== 'number' || typeof point.y !== 'number') return null;
                            return <Circle key={`reps-${idx}`} cx={point.x} cy={point.y} r={3.3} color={tokens['accent-dim']} />;
                          })}
                          {avgRepsActive ? <Circle cx={avgRepsPressState.x.position} cy={avgRepsPressState.y.avgReps.position} r={5} color={tokens['accent']} /> : null}
                        </>
                      )}
                    </CartesianChart>
                  </View>
              </Card>
            </>
          )}

          {activeTab === 'history' && (
            <View className="gap-sm">
              {filteredSessionsDesc.map((session) => {
                const completed = session.sets.filter((s) => !s.isWarmup);
                const best = bestSetOfSession(completed);
                const isExpanded = !!expandedHistory[session.sessionId];
                return (
                  <Card key={session.sessionId}>
                    <Pressable onPress={() => toggleHistory(session.sessionId)} className="px-md py-md">
                      <Text className="text-sm font-sans-medium text-text-primary">{formatDateCompact(session.date)}</Text>
                      <Text className="text-xs text-text-secondary mt-xs">
                        {completed.length} sets · Best {best ? `${formatWeight(best.weightKg, weightUnit)} × ${best.reps}` : '-'} · Volume {formatWeight(session.totalVolume, weightUnit)}
                      </Text>
                    </Pressable>
                    {isExpanded && (
                      <View className="px-md pb-md border-t border-border-subtle pt-sm gap-xs">
                        {session.sets.map((set, idx) => (
                          <Text key={`${session.sessionId}-${idx}`} className="text-xs text-text-secondary">
                            Set {idx + 1}: {formatWeight(set.weightKg, weightUnit)} × {set.reps}{set.isWarmup ? ' (warm-up)' : ''}
                          </Text>
                        ))}
                      </View>
                    )}
                  </Card>
                );
              })}

              {filteredSessionsDesc.length === 0 ? (
                <Card>
                  <Text className="text-sm text-text-tertiary">No logged sessions for this period.</Text>
                </Card>
              ) : null}
            </View>
          )}
        </ScrollView>
      </View>
    </ErrorBoundary>
  );
}

export default ExerciseDetailScreen;
