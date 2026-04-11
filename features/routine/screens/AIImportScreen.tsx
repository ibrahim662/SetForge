import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, Alert, TextInput, ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useKeyboardAvoidance } from '@/shared/hooks/useKeyboardAvoidance';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { generateId } from '@/shared/utils/generateId';
import { useRoutineRepository, useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import type { RoutineTemplate, WorkoutDay, ExerciseTemplate, Exercise, MuscleGroup } from '@/shared/types';

function AIImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardAvoidStyle = useKeyboardAvoidance();
  const routineRepo = useRoutineRepository();
  const exerciseRepo = useExerciseRepository();
  const apiKey = useSettingsStore((s) => s.claudeApiKey);
  const defaultRestSeconds = useSettingsStore((s) => s.defaultRestSeconds);

  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RoutineTemplate | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      Alert.alert(t('aiImport.enterPrompt'));
      return;
    }

    if (!apiKey) {
      Alert.alert(t('aiImport.noApiKey'), t('aiImport.noApiKeyMessage'));
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const allExercises = await exerciseRepo.getExercises();
      const exerciseNames = allExercises.map((e) => `${e.name} (${e.muscleGroup}, ${e.equipment})`).join('\n');

      const systemPrompt = `You are a fitness programming expert. Generate a workout routine in JSON format.
The user will describe what kind of routine they want. Use ONLY exercises from this list:

${exerciseNames}

Return valid JSON matching this schema exactly:
{
  "name": "string",
  "days": [
    {
      "name": "string (e.g. Push A)",
      "exercises": [
        {
          "exerciseName": "string (exact name from list)",
          "muscleGroup": "string (Chest|Back|Shoulders|Triceps|Biceps|Quads|Hamstrings|Glutes|Calves|Abs|Forearms|Traps|Other)",
          "sets": number,
          "repsMin": number,
          "repsMax": number,
          "restSeconds": number,
          "notes": "string (optional coaching cue)"
        }
      ]
    }
  ]
}

Return ONLY the JSON object, no markdown, no explanation.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4096,
          system: systemPrompt,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API error ${response.status}: ${errText}`);
      }

      const data = await response.json() as { content?: Array<{ text?: string }> };
      const content = data.content?.[0]?.text;
      if (!content) throw new Error('Empty response from API');

      const parsed = JSON.parse(content);

      // Map to RoutineTemplate
      const exerciseMap = new Map(allExercises.map((e) => [e.name.toLowerCase(), e]));

      const routine: RoutineTemplate = {
        id: generateId(),
        name: parsed.name || 'AI Routine',
        description: `Generated from: "${prompt}"`,
        days: (parsed.days || []).map((day: Record<string, unknown>, dayIdx: number) => {
          const dayExercises = (day.exercises as Array<Record<string, unknown>> || []);
          return {
            id: generateId(),
            routineId: '',
            name: String(day.name || `Day ${dayIdx + 1}`),
            dayIndex: dayIdx,
            exercises: dayExercises.map((ex: Record<string, unknown>, exIdx: number) => {
              const matched = exerciseMap.get(String(ex.exerciseName || '').toLowerCase());
              return {
                id: generateId(),
                exerciseId: matched?.id || generateId(),
                exerciseName: String(ex.exerciseName || 'Unknown'),
                muscleGroup: (ex.muscleGroup || matched?.muscleGroup || 'Other') as MuscleGroup,
                gifUrl: matched?.gifUrl,
                sets: Number(ex.sets) || 3,
                repsMin: Number(ex.repsMin) || 8,
                repsMax: Number(ex.repsMax) || 12,
                defaultWeightKg: null,
                restSeconds: Number(ex.restSeconds) || defaultRestSeconds,
                notes: String(ex.notes || ''),
                order: exIdx,
              } satisfies ExerciseTemplate;
            }),
          } satisfies WorkoutDay;
        }),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isArchived: false,
      };

      // Fix routineId references
      routine.days = routine.days.map((d) => ({ ...d, routineId: routine.id }));

      setResult(routine);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [prompt, apiKey, exerciseRepo, t]);

  const handleSave = useCallback(async () => {
    if (!result) return;
    await routineRepo.saveRoutine(result);
    Alert.alert(t('aiImport.saved'), t('aiImport.savedMessage'), [
      { text: t('common.ok'), onPress: () => router.back() },
    ]);
  }, [result, routineRepo, router, t]);

  return (
    <ErrorBoundary>
      <Animated.View
        className="flex-1 bg-bg-primary"
        style={[{ paddingTop: insets.top }, keyboardAvoidStyle]}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-lg py-md border-b border-border-subtle">
          <Pressable onPress={() => router.back()} className="py-xs px-sm">
            <Text className="text-base font-sans text-text-secondary">{t('common.back')}</Text>
          </Pressable>
          <Text className="text-lg font-sans-bold text-text-primary">
            {t('aiImport.title')}
          </Text>
          <View className="w-[60px]" />
        </View>

        <ScrollView
          className="flex-1 px-lg"
          contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 32 }}
        >
          {/* Explanation */}
          <Card className="mb-lg">
            <Text className="text-sm font-sans text-text-secondary">
              {t('aiImport.description')}
            </Text>
          </Card>

          {!apiKey ? (
            <Card className="mb-lg bg-warning-muted">
              <Text className="text-sm font-sans text-warning">
                {t('aiImport.noApiKeyInline')}
              </Text>
            </Card>
          ) : null}

          {/* Prompt Input */}
          <Text className="text-sm font-sans-medium text-text-secondary mb-xs">
            {t('aiImport.promptLabel')}
          </Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            className="bg-bg-secondary text-text-primary font-sans text-base p-md rounded-xl mb-lg min-h-[120px]"
            placeholder={t('aiImport.promptPlaceholder')}
            placeholderTextColor="#555555"
            multiline
            textAlignVertical="top"
          />

          <Button
            title={isLoading ? t('aiImport.generating') : t('aiImport.generate')}
            onPress={handleGenerate}
            variant="primary"
            size="lg"
            disabled={isLoading || !apiKey}
          />

          {error ? (
            <Card className="mt-lg bg-danger-muted">
              <Text className="text-sm font-sans text-danger">{error}</Text>
            </Card>
          ) : null}

          {result ? (
            <View className="mt-lg">
              <Text className="text-lg font-sans-bold text-text-primary mb-md">
                {result.name}
              </Text>
              {result.days.map((day) => (
                <Card key={day.id} className="mb-sm">
                  <Text className="text-base font-sans-bold text-text-primary mb-xs">
                    {day.name}
                  </Text>
                  {day.exercises.map((ex) => (
                    <Text key={ex.id} className="text-sm font-sans text-text-secondary">
                      · {ex.exerciseName} — {ex.sets} × {ex.repsMin}–{ex.repsMax}
                    </Text>
                  ))}
                </Card>
              ))}

              <View className="flex-row gap-md mt-md">
                <Button
                  title={t('aiImport.regenerate')}
                  onPress={handleGenerate}
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                />
                <Button
                  title={t('aiImport.saveRoutine')}
                  onPress={handleSave}
                  variant="primary"
                  size="lg"
                  className="flex-1"
                />
              </View>
            </View>
          ) : null}
        </ScrollView>
      </Animated.View>
    </ErrorBoundary>
  );
}

export default AIImportScreen;
