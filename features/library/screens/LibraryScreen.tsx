import React, { useEffect, useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { sheetVars } from '@/shared/design/theme';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useKeyboardAvoidance } from '@/shared/hooks/useKeyboardAvoidance';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useExercises } from '@/features/library/hooks/useExercises';
import { ExerciseRow } from '@/features/library/components/ExerciseRow';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { generateId } from '@/shared/utils/generateId';
import type { Exercise, MuscleGroup, Equipment } from '@/shared/types';

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs',
  'Forearms', 'Traps',
];

const EQUIPMENT_OPTIONS: Equipment[] = [
  'barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other',
];

const FORM_MUSCLES: MuscleGroup[] = [
  'Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Other',
];

const LibraryScreen = React.memo(function LibraryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardAvoidStyle = useKeyboardAvoidance();
  const {
    exercises,
    searchQuery,
    setSearchQuery,
    muscleFilters,
    toggleMuscleFilter,
    clearMuscleFilters,
    showCustomOnly,
    setShowCustomOnly,
    load,
    saveCustomExercise,
  } = useExercises();

  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formMuscles, setFormMuscles] = useState<MuscleGroup[]>(['Chest']);
  const [formEquipment, setFormEquipment] = useState<Equipment>('barbell');
  const [formNotes, setFormNotes] = useState('');
  const [formMediaUri, setFormMediaUri] = useState<string | undefined>(undefined);

  const handlePickMedia = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setFormMediaUri(result.assets[0].uri);
    }
  }, []);

  useEffect(() => {
    load();
  }, []);

  const handleCreate = useCallback(async () => {
    const name = formName.trim();
    if (!name || formMuscles.length === 0) return;
    const exercise: Exercise = {
      id: generateId(),
      name,
      muscleGroup: formMuscles[0],
      secondaryMuscles: [],
      customMuscles: formMuscles,
      equipment: formEquipment,
      notes: formNotes.trim(),
      instructions: [],
      isCustom: true,
      customMediaUri: formMediaUri,
    };
    await saveCustomExercise(exercise);
    setFormName('');
    setFormNotes('');
    setFormMediaUri(undefined);
    setFormMuscles(['Chest']);
    setShowForm(false);
  }, [formName, formMuscles, formEquipment, formNotes, formMediaUri, saveCustomExercise]);

  const handleExercisePress = useCallback(
    (id: string) => {
      router.push({ pathname: '/exercise/[id]', params: { id } });
    },
    [router],
  );

  const renderItem = useCallback(
    ({ item }: { item: Exercise }) => (
      <ExerciseRow
        exercise={item}
        onPress={handleExercisePress}
      />
    ),
    [handleExercisePress],
  );

  return (
    <ErrorBoundary>
      <Animated.View className="flex-1 bg-bg-primary" style={[{ paddingTop: insets.top }, keyboardAvoidStyle, sheetVars]}>
        {/* Header — §11.1 */}
        <View className="flex-row items-center justify-between px-lg py-md">
          <Text className="text-xl font-sans-bold text-text-primary">
            {t('library.title')}
          </Text>
          <Pressable
            onPress={() => setShowForm((v) => !v)}
            className="bg-accent rounded-lg px-md py-xs"
          >
            <Text className="text-xs font-sans-medium text-text-inverse">
              + Custom
            </Text>
          </Pressable>
        </View>

        {/* Custom exercise creation form — §11.2 */}
        {showForm && (
          <View className="mx-lg mb-lg bg-bg-secondary rounded-2xl p-lg border border-border-default">
            <TextInput
              className="bg-bg-tertiary rounded-xl px-lg py-md text-sm text-text-primary font-sans mb-md"
              placeholder="Exercise name"
              placeholderTextColor="#555555"
              value={formName}
              onChangeText={setFormName}
            />
            <View className="flex-row gap-sm mb-md">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
                className="flex-1"
              >
                {FORM_MUSCLES.map((mg) => (
                  <Pressable
                    key={mg}
                    onPress={() =>
                      setFormMuscles((prev) =>
                        prev.includes(mg)
                          ? prev.length > 1 ? prev.filter((m) => m !== mg) : prev
                          : [...prev, mg],
                      )
                    }
                    className={`px-md py-xs rounded-lg ${
                      formMuscles.includes(mg) ? 'bg-accent' : 'bg-bg-tertiary'
                    }`}
                  >
                    <Text
                      className={`text-xs font-sans-medium ${
                        formMuscles.includes(mg) ? 'text-text-inverse' : 'text-text-secondary'
                      }`}
                    >
                      {mg}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <View className="flex-row gap-sm mb-md">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
                className="flex-1"
              >
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <Pressable
                    key={eq}
                    onPress={() => setFormEquipment(eq)}
                    className={`px-md py-xs rounded-lg ${
                      formEquipment === eq ? 'bg-accent' : 'bg-bg-tertiary'
                    }`}
                  >
                    <Text
                      className={`text-xs font-sans-medium ${
                        formEquipment === eq ? 'text-text-inverse' : 'text-text-secondary'
                      }`}
                    >
                      {eq}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <TextInput
              className="bg-bg-tertiary rounded-xl px-lg py-sm text-sm text-text-primary font-sans mb-md h-[64px]"
              placeholder="Notes (optional)"
              placeholderTextColor="#555555"
              value={formNotes}
              onChangeText={setFormNotes}
              multiline
              textAlignVertical="top"
            />
            {/* Media picker */}
            <Pressable
              onPress={handlePickMedia}
              className="bg-bg-tertiary border border-border-default rounded-xl py-md items-center mb-md"
            >
              {formMediaUri ? (
                <Image
                  source={{ uri: formMediaUri }}
                  style={{ width: '100%', height: 120, borderRadius: 8 }}
                  contentFit="cover"
                />
              ) : (
                <Text className="text-xs font-sans-medium text-text-secondary">
                  + Add Photo / Video
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={handleCreate}
              className="bg-accent rounded-xl py-md items-center"
            >
              <Text className="text-sm font-sans-bold text-text-inverse">
                Create Exercise
              </Text>
            </Pressable>
          </View>
        )}

        {/* Search Bar — §11.3 */}
        <View className="px-lg mb-sm">
          <TextInput
            className="bg-bg-secondary border border-border-default rounded-xl h-[44px] px-lg text-sm text-text-primary font-sans"
            placeholder={t('library.searchPlaceholder')}
            placeholderTextColor="#555555"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
        </View>

        {/* Muscle Group Filter — §11.4 — multi-select */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          className="mb-xs"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
        >
          {/* "All" clears every active filter */}
          <Pressable
            onPress={clearMuscleFilters}
            className={`h-[32px] px-[14px] rounded-full items-center justify-center ${
              muscleFilters.length === 0 ? 'bg-accent' : 'bg-bg-tertiary'
            }`}
          >
            <Text
              className={`text-[13px] font-sans-medium ${
                muscleFilters.length === 0 ? 'text-text-inverse' : 'text-text-secondary'
              }`}
            >
              All
            </Text>
          </Pressable>
          {MUSCLE_GROUPS.map((mg) => {
            const active = muscleFilters.includes(mg);
            return (
              <Pressable
                key={mg}
                onPress={() => toggleMuscleFilter(mg)}
                className={`h-[32px] px-[14px] rounded-full items-center justify-center ${
                  active ? 'bg-accent' : 'bg-bg-tertiary'
                }`}
              >
                <Text
                  className={`text-[13px] font-sans-medium ${
                    active ? 'text-text-inverse' : 'text-text-secondary'
                  }`}
                >
                  {t(`muscle.${mg}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Custom-only filter — §11.6 */}
        <View className="px-lg mb-sm mt-xs">
          <Pressable
            onPress={() => setShowCustomOnly(!showCustomOnly)}
            className={`self-start px-md py-xs rounded-lg ${
              showCustomOnly ? 'bg-warning' : 'bg-bg-tertiary'
            }`}
          >
            <Text
              className={`text-xs font-sans-medium ${
                showCustomOnly ? 'text-text-inverse' : 'text-warning'
              }`}
            >
              ★ Custom only
            </Text>
          </Pressable>
        </View>

        {/* Exercise Count — §11.7 */}
        <View className="px-lg mb-xs">
          <Text className="text-xs font-sans text-text-tertiary">
            {exercises.length} exercises
          </Text>
        </View>

        {/* Exercise List — §11.8 */}
        <View style={{ flex: 1 }}>
          {exercises.length === 0 ? (
            <EmptyState
              title={t('library.noResults')}
              message={t('empty.exercises')}
            />
          ) : (
            <FlashList
              data={exercises}
              renderItem={renderItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
            />
          )}
        </View>
      </Animated.View>
    </ErrorBoundary>
  );
});

export default LibraryScreen;
