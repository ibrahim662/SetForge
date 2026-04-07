import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useProgress } from '@/features/progress/hooks/useProgress';
import { useBodyWeight } from '@/features/body/hooks/useBodyWeight';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { HistoryTab } from '@/features/progress/components/HistoryTab';
import { ExercisesTab } from '@/features/progress/components/ExercisesTab';
import { PRsTab } from '@/features/progress/components/PRsTab';
import { BodyTab } from '@/features/progress/components/BodyTab';
import type { PersonalRecord } from '@/shared/types';

type Tab = 'history' | 'exercises' | 'prs' | 'body';

const TABS: { key: Tab; label: string }[] = [
  { key: 'history', label: 'History' },
  { key: 'exercises', label: 'Exercises' },
  { key: 'prs', label: 'PRs' },
  { key: 'body', label: 'Body' },
];

const ProgressScreen = React.memo(function ProgressScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const weightUnit = useSettingsStore((s) => s.weightUnit);
  const { sessions, prs, loadAll } = useProgress();
  const bodyWeight = useBodyWeight();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [activeTab, setActiveTab] = useState<Tab>('history');

  // Fires every time this tab gains focus — picks up latest params.tab regardless
  // of whether the value changed since last visit (tab screens stay mounted).
  useFocusEffect(
    useCallback(() => {
      if (params.tab && TABS.some((t) => t.key === params.tab)) {
        setActiveTab(params.tab as Tab);
      }
    }, [params.tab])
  );

  useEffect(() => {
    loadAll();
    bodyWeight.load();
  }, []);

  const sessionData = useMemo(() => {
    if (sessions.status !== 'success') return [];
    return sessions.data;
  }, [sessions]);

  const prList = useMemo((): PersonalRecord[] => Object.values(prs), [prs]);

  const bodyWeightData = useMemo(() => {
    if (bodyWeight.state.status !== 'success') return [];
    return bodyWeight.state.data;
  }, [bodyWeight.state]);

  return (
    <ErrorBoundary>
      <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
        <View className="px-lg py-md">
          <Text className="text-xl font-sans-bold text-text-primary">
            {t('progress.title')}
          </Text>
        </View>

        {/* Pill Tab Selector — §10.2 */}
        <View className="mx-lg mb-lg bg-bg-tertiary rounded-xl p-xs flex-row">
          {TABS.map((tab) => (
            <AnimatedPressable
              key={tab.key}
              scaleValue={0.92}
              onPress={() => setActiveTab(tab.key)}
              className={`flex-1 py-sm rounded-lg items-center ${
                activeTab === tab.key ? 'bg-accent' : ''
              }`}
            >
              <Text
                className={`text-xs font-sans-medium ${
                  activeTab === tab.key ? 'text-text-inverse' : 'text-text-tertiary'
                }`}
              >
                {tab.label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {/* Tab Content */}
        {activeTab === 'history' && (
          <HistoryTab
            sessions={sessionData}
            weightUnit={weightUnit}
            bottomInset={insets.bottom}
          />
        )}
        {activeTab === 'exercises' && (
          <ExercisesTab
            sessions={sessionData}
            weightUnit={weightUnit}
            bottomInset={insets.bottom}
          />
        )}
        {activeTab === 'prs' && (
          <PRsTab
            prs={prList}
            weightUnit={weightUnit}
            bottomInset={insets.bottom}
          />
        )}
        {activeTab === 'body' && (
          <BodyTab
            entries={bodyWeightData}
            weightUnit={weightUnit}
            trend={bodyWeight.getWeekTrend()}
            onLog={bodyWeight.logWeight}
            onDelete={bodyWeight.deleteEntry}
            bottomInset={insets.bottom}
          />
        )}
      </View>
    </ErrorBoundary>
  );
});

export default ProgressScreen;
