import React, { useMemo, useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Share, Modal, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useKeyboardAvoidance } from '@/shared/hooks/useKeyboardAvoidance';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useAsyncState } from '@/shared/hooks/useAsyncState';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { formatWeight, displayWeight } from '@/shared/utils/formatWeight';
import { formatDurationLong } from '@/shared/utils/formatDuration';
import { formatDate } from '@/shared/utils/formatDate';
import type { WorkoutSession, LoggedExercise } from '@/shared/types';

// ─── Stat Card ──────────────────────────────────────────────────────
function StatCard({
  value,
  label,
  valueColor,
  delta,
}: {
  value: string;
  label: string;
  valueColor: string;
  delta?: string | null;
}) {
  return (
    <View className="flex-1 bg-bg-secondary rounded-2xl p-md items-center border border-border-default">
      <Text className={`text-xl font-mono-medium ${valueColor}`}>{value}</Text>
      {delta ? (
        <Text className="text-xs font-mono-medium text-success mt-xs">
          {delta}
        </Text>
      ) : null}
      <Text className="text-xs font-sans text-text-tertiary mt-xs">
        {label}
      </Text>
    </View>
  );
}

// ─── Exercise Summary Row ───────────────────────────────────────────
function ExerciseSummaryRow({
  exercise,
  weightUnit,
}: {
  exercise: LoggedExercise;
  weightUnit: 'kg' | 'lbs';
}) {
  if (exercise.skipped) {
    return (
      <View className="flex-row items-center gap-sm py-xs">
        <Text className="text-sm text-text-tertiary line-through flex-1">
          {exercise.exerciseName}
        </Text>
        <Text className="text-xs font-sans-medium text-warning">Skipped</Text>
      </View>
    );
  }

  const completedSets = exercise.sets.filter((s) => s.completedAt > 0);
  const volume = completedSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);

  return (
    <View className="bg-bg-secondary rounded-xl p-md border border-border-default mb-sm">
      <View className="flex-row items-center justify-between mb-xs">
        <Text className="text-sm font-sans-medium text-text-primary flex-1" numberOfLines={1}>
          {exercise.exerciseName}
        </Text>
        <Text className="text-xs text-text-secondary">
          {completedSets.length} sets · {formatWeight(volume, weightUnit)}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-sm">
        {completedSets.map((set) => (
          <Text key={set.id} className="text-xs font-mono text-text-tertiary">
            {set.weightKg}×{set.reps}
          </Text>
        ))}
      </View>
    </View>
  );
}

// ─── Summary Screen ─────────────────────────────────────────────────
function SummaryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardAvoidStyle = useKeyboardAvoidance();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const workoutRepo = useWorkoutRepository();
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const [sessionNote, setSessionNote] = useState('');
  const [prsData, setPrsData] = useState<{ name: string; weight: number; reps: number; prevWeight: number | null; prevReps: number | null; prevDate: number | null }[]>([]);
  const [prsModalVisible, setPrsModalVisible] = useState(false);

  const { state, execute } = useAsyncState<WorkoutSession | null>();
  const { state: prevState, execute: executePrev } = useAsyncState<WorkoutSession | null>();

  React.useEffect(() => {
    execute(async () => {
      if (!sessionId) return null;
      const session = await workoutRepo.getSessionById(sessionId);
      if (session?.notes) setSessionNote(session.notes);
      
      if (session) {
        // Load PRs detail
        const result: { name: string; weight: number; reps: number; prevWeight: number | null; prevReps: number | null; prevDate: number | null }[] = [];
        for (const ex of session.exercises) {
          let bestPRSet: { weightKg: number; reps: number } | null = null;
          for (const set of ex.sets) {
            if (set.isPR) {
              if (!bestPRSet || set.weightKg > bestPRSet.weightKg || (set.weightKg === bestPRSet.weightKg && set.reps > bestPRSet.reps)) {
                bestPRSet = set;
              }
            }
          }
          if (bestPRSet) {
            const prevPr = await workoutRepo.getPreviousBestSet(ex.exerciseId, session.id);
            result.push({
              name: ex.exerciseName,
              weight: bestPRSet.weightKg,
              reps: bestPRSet.reps,
              prevWeight: prevPr?.weightKg ?? null,
              prevReps: prevPr?.reps ?? null,
              prevDate: prevPr?.achievedAt ?? null,
            });
          }
        }
        setPrsData(result);

        // Load previous session for volume delta
        executePrev(async () => {
          return workoutRepo.getLastSessionForDay(session.routineId, session.dayId);
        });
      }
      return session;
    });
  }, [sessionId, execute, executePrev, workoutRepo]);

  const session = state.status === 'success' ? state.data : null;
  const prevSession = prevState.status === 'success' ? prevState.data : null;

  const totalSets = useMemo(() => {
    if (!session) return 0;
    return session.exercises.reduce(
      (count, ex) =>
        count + ex.sets.filter((s) => s.completedAt > 0).length,
      0,
    );
  }, [session]);

  const prs = prsData;

  const volumeDelta = useMemo(() => {
    if (!session || !prevSession) return null;
    if (prevSession.id === session.id) return null;
    const diff = Math.round(session.totalVolumeKg - prevSession.totalVolumeKg);
    if (diff === 0) return null;
    const displayDiff = displayWeight(Math.abs(diff), weightUnit);
    return diff > 0
      ? `+${displayDiff} ${weightUnit}`
      : `-${displayDiff} ${weightUnit}`;
  }, [session, prevSession, weightUnit]);

  const handleSaveNote = useCallback(async () => {
    if (!session || !sessionNote.trim()) return;
    await workoutRepo.updateSessionNote(session.id, sessionNote.trim());
  }, [session, sessionNote, workoutRepo]);

  const handleShare = useCallback(async () => {
    if (!session) return;
    const setLabel = totalSets === 1 ? '1 set' : `${totalSets} sets`;
    const lines = [
      `${session.routineName} — ${session.dayName}`,
      `${formatDurationLong(session.durationSeconds)} · ${setLabel} · ${formatWeight(session.totalVolumeKg, weightUnit)} ${weightUnit}`,
      prs.length > 0 ? `${prs.length} new PR${prs.length > 1 ? 's' : ''} 🏆` : '',
      '',
      ...session.exercises
        .filter((ex) => !ex.skipped)
        .map(
          (ex) =>
            `${ex.exerciseName}: ${ex.sets
              .filter((s) => s.completedAt > 0)
              .map((s) => `${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`)
              .join(', ')}`,
        ),
      '',
      'Tracked with SetForge 💪',
    ];
    try {
      await Share.share({ message: lines.filter(Boolean).join('\n') });
    } catch {
      // User cancelled
    }
  }, [session, totalSets, prs, weightUnit]);

  if (state.status === 'loading' || state.status === 'idle') {
    return <LoadingScreen />;
  }

  if (!session) {
    return (
      <View className="flex-1 bg-bg-primary items-center justify-center">
        <Text className="text-text-secondary font-sans">
          {t('summary.notFound')}
        </Text>
      </View>
    );
  }

  const volumeDisplay = Math.round(
    displayWeight(session.totalVolumeKg, weightUnit),
  ).toLocaleString();

  return (
    <ErrorBoundary>
      <Animated.View className="flex-1 bg-bg-primary" style={[{ paddingTop: insets.top }, keyboardAvoidStyle]}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: insets.bottom + 100,
          }}
        >
          {/* Header — §9.1 */}
          <View className="items-center py-xl">
            <Text className="text-4xl mb-sm">🏋️</Text>
            <Text className="text-2xl font-sans-bold text-text-primary text-center">
              {t('summary.title')}
            </Text>
            <Text className="text-sm font-sans text-text-secondary mt-xs">
              {session.dayName}
            </Text>
          </View>

          {/* Stats Grid — §9.2 */}
          <View className="flex-row gap-md mb-lg">
            <StatCard
              value={formatDurationLong(session.durationSeconds)}
              label={t('summary.duration')}
              valueColor="text-accent"
            />
            <StatCard
              value={`${volumeDisplay}`}
              label={`${weightUnit} Volume`}
              valueColor="text-success"
              delta={volumeDelta}
            />
            <StatCard
              value={`${totalSets}`}
              label={t('summary.sets')}
              valueColor="text-warning"
            />
          </View>

          {/* PR Highlight Block — §9.3 */}
          {prs.length > 0 && (
            <Pressable onPress={() => setPrsModalVisible(true)}>
              <View className="bg-warning-muted border border-warning rounded-2xl p-lg mb-lg">
                <Text className="text-sm font-sans-bold text-warning mb-sm">
                  🏆 Personal Records!
                </Text>
                {prs.map((pr) => (
                  <Text
                    key={pr.name}
                    className="text-sm font-sans text-text-primary"
                  >
                    {pr.name} — {formatWeight(pr.weight, weightUnit)} × {pr.reps}
                  </Text>
                ))}
                <Text className="text-xs font-sans text-warning mt-xs text-right opacity-80 decoration-solid underline">View Details</Text>
              </View>
            </Pressable>
          )}

          {/* Exercise Summary — §9.4 */}
          <Text className="text-sm font-sans-bold text-text-secondary mb-sm">
            Exercise Summary
          </Text>
          {session.exercises.map((ex) => (
            <ExerciseSummaryRow
              key={ex.id}
              exercise={ex}
              weightUnit={weightUnit}
            />
          ))}

          {/* Session Note — §9.5 */}
          <TextInput
            className="bg-bg-secondary border border-border-default rounded-xl p-md text-sm text-text-primary font-sans mt-lg mb-lg h-[80px]"
            placeholder="Add a session note (optional)..."
            placeholderTextColor="#555555"
            value={sessionNote}
            onChangeText={setSessionNote}
            onBlur={handleSaveNote}
            multiline
            textAlignVertical="top"
          />
        </ScrollView>

        {/* Bottom Actions */}
        <View
          className="px-lg py-md border-t border-border-subtle flex-row gap-md"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <Pressable
            onPress={handleShare}
            className="flex-1 bg-bg-tertiary rounded-2xl py-lg items-center"
          >
            <Text className="text-base font-sans-bold text-text-secondary">
              {t('summary.share')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace('/')}
            className="flex-1 bg-accent rounded-2xl py-lg items-center"
          >
            <Text className="text-base font-sans-bold text-text-inverse">
              {t('summary.done')}
            </Text>
          </Pressable>
        </View>

        {prsModalVisible && (
          <Modal transparent animationType="fade" visible={prsModalVisible} onRequestClose={() => setPrsModalVisible(false)}>
            <View className="flex-1 bg-bg-overlay items-center justify-center p-lg">
              <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setPrsModalVisible(false)} />
              <View className="bg-bg-secondary w-full max-w-[400px] rounded-3xl p-xl shadow-lg border border-border-strong rounded-2xl" style={{ borderTopWidth: 2, borderTopColor: '#FBBF24' }}>
                <Text className="text-xl font-sans-bold text-text-primary mb-lg text-center">🏆 New Personal Records</Text>
                <ScrollView style={{ maxHeight: 400 }}>
                  {prs.map((pr) => {
                    const hasPrev = pr.prevWeight !== null && pr.prevReps !== null;
                    let diffText = 'First time logged';
                    if (hasPrev) {
                      const diffWeight = pr.weight - pr.prevWeight!;
                      if (diffWeight > 0) {
                        diffText = `+${displayWeight(diffWeight, weightUnit)} ${weightUnit} heavier`;
                      } else if (pr.reps > pr.prevReps!) {
                        diffText = `+${pr.reps - pr.prevReps!} reps more`;
                      } else {
                        diffText = `Beat previous record`; // shouldn't happen unless equal
                      }
                      if (pr.prevDate) {
                        diffText += ` than ${formatDate(pr.prevDate)}`;
                      }
                    }

                    return (
                      <View key={pr.name} className="bg-bg-tertiary rounded-xl p-md mb-md border border-border-subtle">
                        <Text className="text-base font-sans-bold text-text-primary mb-xs">{pr.name}</Text>
                        <Text className="text-lg font-mono-medium text-warning mb-xs">{formatWeight(pr.weight, weightUnit)} × {pr.reps}</Text>
                        <Text className="text-xs font-sans text-success">{diffText}</Text>
                      </View>
                    );
                  })}
                </ScrollView>
                <Pressable onPress={() => setPrsModalVisible(false)} className="bg-bg-tertiary py-md rounded-xl items-center mt-md border border-border-default">
                  <Text className="font-sans-bold text-text-primary">Close</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        )}
      </Animated.View>
    </ErrorBoundary>
  );
}

export default SummaryScreen;
