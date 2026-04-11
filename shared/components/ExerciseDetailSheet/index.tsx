import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useExerciseDetailStore } from '@/features/library/store/exerciseDetailStore';
import { useExerciseRepository, useWorkoutRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { sheetVars } from '@/shared/design/theme';
import { InfoTab } from './InfoTab';
import { HistoryTab } from './HistoryTab';
import { PRsTab } from './PRsTab';
import type { Exercise, PersonalRecord } from '@/shared/types';

type Tab = 'info' | 'history' | 'prs';

const SNAP_POINTS = ['90%'];
const TABS: { key: Tab; label: string }[] = [
  { key: 'info', label: 'Info' },
  { key: 'history', label: 'History' },
  { key: 'prs', label: 'PRs' },
];

interface SessionEntry {
  sessionId: string;
  date: number;
  sets: Array<{ weightKg: number; reps: number; isWarmup: boolean }>;
  maxWeight: number;
  totalVolume: number;
}

export function ExerciseDetailSheet() {
  const { exerciseId, close } = useExerciseDetailStore();
  const sheetRef = useRef<BottomSheetModal>(null);
  const exerciseRepo = useExerciseRepository();
  const workoutRepo = useWorkoutRepository();
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<Tab>('info');
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sessions, setSessions] = useState<SessionEntry[]>([]);
  const [pr, setPr] = useState<PersonalRecord | null>(null);

  // Present/dismiss driven by store state
  useEffect(() => {
    if (exerciseId) {
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [exerciseId]);

  // Load data whenever exerciseId changes
  useEffect(() => {
    if (!exerciseId) {
      setExercise(null);
      setSessions([]);
      setPr(null);
      return;
    }
    setActiveTab('info');
    void Promise.all([
      exerciseRepo.getExerciseById(exerciseId),
      workoutRepo.getSessionsForExercise(exerciseId),
      workoutRepo.getPersonalRecord(exerciseId),
    ]).then(([ex, sessionData, prData]) => {
      setExercise(ex);
      setSessions(sessionData);
      setPr(prData);
    });
  }, [exerciseId, exerciseRepo, workoutRepo]);

  const handleDismiss = useCallback(() => {
    close();
  }, [close]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={SNAP_POINTS}
      enablePanDownToClose
      onDismiss={handleDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: '#1A1A1A' }}
      handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
    >
      {/* sheetVars must be on an inner View — BottomSheetModal renders via portal and
          does not propagate its own style prop as a NativeWind CSS variable context */}
      <View style={[{ flex: 1 }, sheetVars]}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-lg py-md">
        <Text
          className="text-xl font-sans-bold text-text-primary flex-1 mr-md"
          numberOfLines={1}
        >
          {exercise?.name ?? ''}
        </Text>
        <Pressable onPress={handleDismiss} hitSlop={12} className="w-[44px] h-[44px] items-center justify-center">
          <Text className="text-xl text-text-tertiary">✕</Text>
        </Pressable>
      </View>

      {/* Tab strip — direct child */}
      <View className="flex-row px-lg pb-md gap-sm">
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            className={`px-md py-xs rounded-full ${
              activeTab === tab.key ? 'bg-accent' : 'bg-bg-tertiary'
            }`}
          >
            <Text
              className={`text-sm font-sans-medium ${
                activeTab === tab.key ? 'text-bg-primary' : 'text-text-secondary'
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Scrollable content — direct child fills remaining snap-point height */}
      <BottomSheetScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 24 }}
      >
        {activeTab === 'info' && exercise ? (
          <InfoTab exercise={exercise} />
        ) : null}
        {activeTab === 'history' ? (
          <HistoryTab sessions={sessions} weightUnit={weightUnit} />
        ) : null}
        {activeTab === 'prs' ? (
          <PRsTab pr={pr} weightUnit={weightUnit} />
        ) : null}
      </BottomSheetScrollView>
      </View>
    </BottomSheetModal>
  );
}
