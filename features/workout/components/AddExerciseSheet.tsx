import React, { forwardRef, useImperativeHandle, useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, BackHandler, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetFlatList,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { sheetVars } from '@/shared/design/theme';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { ExerciseRow } from '@/features/library/components/ExerciseRow';
import { generateId } from '@/shared/utils/generateId';
import type { Exercise, MuscleGroup, Equipment } from '@/shared/types';

const FORM_MUSCLES: MuscleGroup[] = [
  'Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps',
  'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Other',
];

const EQUIPMENT_OPTIONS: Equipment[] = [
  'barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'other',
];

export interface AddExerciseSheetHandle {
  open: () => void;
}

interface AddExerciseSheetProps {
  onSelectExercise: (exercise: Exercise) => void;
  title?: string;
  showCreateTab?: boolean;
}

export const AddExerciseSheet = forwardRef<AddExerciseSheetHandle, AddExerciseSheetProps>(
  function AddExerciseSheet({ onSelectExercise, title = 'Add Exercise', showCreateTab = true }, ref) {
    const sheetRef = useRef<BottomSheetModal>(null);
    const insets = useSafeAreaInsets();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebounce(query, 300);
    const [activeTab, setActiveTab] = useState<'search' | 'create'>('search');
    const [muscleFilters, setMuscleFilters] = useState<MuscleGroup[]>([]);
    const [formName, setFormName] = useState('');
    const [formMuscles, setFormMuscles] = useState<MuscleGroup[]>(['Chest']);
    const [formEquipment, setFormEquipment] = useState<Equipment>('barbell');
    const [formNotes, setFormNotes] = useState('');
    const [formMediaUri, setFormMediaUri] = useState<string | undefined>(undefined);

    const exercises = useExerciseCacheStore((s) => s.exercises);
    const setExercises = useExerciseCacheStore((s) => s.setExercises);
    const exerciseRepo = useExerciseRepository();

    const PICKER_MUSCLES: MuscleGroup[] = [
      'Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps',
      'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs',
    ];

    const toggleMuscle = useCallback((mg: MuscleGroup) => {
      setMuscleFilters((prev) =>
        prev.includes(mg) ? prev.filter((m) => m !== mg) : [...prev, mg],
      );
    }, []);

    useImperativeHandle(ref, () => ({
      open: () => {
        setQuery('');
        setMuscleFilters([]);
        setActiveTab('search');
        setIsOpen(true);
        sheetRef.current?.present();
      },
    }));

    const filtered = useMemo(() => {
      let result = exercises;
      // Muscle filter (multi-select)
      if (muscleFilters.length > 0) {
        result = result.filter((e) => {
          if (e.isCustom && e.customMuscles && e.customMuscles.length > 0) {
            return e.customMuscles.some((m) => muscleFilters.includes(m));
          }
          return muscleFilters.includes(e.muscleGroup);
        });
      }
      // Text filter
      if (query.trim()) {
        const words = debouncedQuery.toLowerCase().split(/\s+/).filter(Boolean);
        result = result.filter((e) => {
          const name = e.name.toLowerCase();
          return words.every((w) => name.includes(w));
        });
      }
      return result;
    }, [exercises, debouncedQuery, query, muscleFilters]);

    // Snap points: 30% / 60% (default) / 90%.
    // When the search tab shows no results, collapse to [60%, 90%] so the sheet
    // never shrinks below 60% with an empty list.
    const isEmpty = activeTab === 'search' && filtered.length === 0 && (query.trim() !== '' || muscleFilters.length > 0);
    const snapPoints = useMemo(
      () => (isEmpty ? ['60%', '90%'] : ['30%', '60%', '90%']),
      [isEmpty],
    );
    // Default to index 1 (60%) when there are results; index 0 (60%) when empty
    // — both map to the same visual position.
    const initialSnapIndex = isEmpty ? 0 : 1;

    // When results disappear (user typed a query that matches nothing), snap
    // back to the minimum allowed position so the empty state is centred.
    useEffect(() => {
      if (isEmpty) {
        sheetRef.current?.snapToIndex(0);
      }
    }, [isEmpty]);

    const handleDismiss = useCallback(() => {
      setIsOpen(false);
      sheetRef.current?.dismiss();
    }, []);

    useEffect(() => {
      if (Platform.OS !== 'android' || !isOpen) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        handleDismiss();
        return true;
      });
      return () => sub.remove();
    }, [isOpen, handleDismiss]);

    const handleSheetChange = useCallback((index: number) => {
      setIsOpen(index >= 0);
    }, []);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleDismiss} />,
      [handleDismiss],
    );

    const handleSelect = useCallback((exercise: Exercise) => {
      sheetRef.current?.dismiss();
      onSelectExercise(exercise);
    }, [onSelectExercise]);

    const renderItem = useCallback(({ item }: { item: Exercise }) => (
      <ExerciseRow exercise={item} onSelect={handleSelect} selectable />
    ), [handleSelect]);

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
      await exerciseRepo.saveCustomExercise(exercise);
      const updated = await exerciseRepo.getExercises();
      setExercises(updated);
      setFormName('');
      setFormNotes('');
      setFormMediaUri(undefined);
      setFormMuscles(['Chest']);
      setFormEquipment('barbell');
      handleSelect(exercise);
    }, [formName, formMuscles, formEquipment, formNotes, formMediaUri, exerciseRepo, setExercises, handleSelect]);

    return (
      <BottomSheetModal
        ref={sheetRef}
        snapPoints={snapPoints}
        index={initialSnapIndex}
        enablePanDownToClose
        onChange={handleSheetChange}
        backdropComponent={renderBackdrop}
        style={sheetVars}
        backgroundStyle={{ backgroundColor: '#1A1A1A' }}
        handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
      >
        {/* Header + tab toggle — direct child so scroll components inherit the gesture context */}
          <View className="px-lg py-md border-b border-border-default">
            <Text className="text-base font-sans-bold text-text-inverse mb-md">{title}</Text>
            <View className="flex-row bg-bg-tertiary rounded-xl p-xs">
              <Pressable
                onPress={() => setActiveTab('search')}
                className={`${showCreateTab ? 'flex-1' : 'flex'} py-xs rounded-lg items-center ${activeTab === 'search' ? 'bg-bg-secondary' : ''}`}
              >
                <Text className={`text-xs font-sans-medium ${activeTab === 'search' ? 'text-text-primary' : 'text-text-tertiary'}`}>
                  Library
                </Text>
              </Pressable>
              {showCreateTab ? (
                <Pressable
                  onPress={() => setActiveTab('create')}
                  className={`flex-1 py-xs rounded-lg items-center ${activeTab === 'create' ? 'bg-bg-secondary' : ''}`}
                >
                  <Text className={`text-xs font-sans-medium ${activeTab === 'create' ? 'text-text-primary' : 'text-text-tertiary'}`}>
                    Create Custom
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {activeTab === 'search' ? (
            <>
              <View className="px-lg pt-sm pb-xs">
                <TextInput
                  className="bg-bg-tertiary rounded-xl px-md py-sm text-sm text-text-primary font-sans"
                  placeholder="Search exercises..."
                  placeholderTextColor="#555555"
                  value={query}
                  onChangeText={setQuery}
                  autoFocus
                />
              </View>
              {/* Muscle filter chips — multi-select */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ flexGrow: 0, flexShrink: 0 }}
                className="mb-xs"
                contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
              >
                <Pressable
                  onPress={() => setMuscleFilters([])}
                  className={`h-[26px] px-[10px] rounded-full items-center justify-center ${muscleFilters.length === 0 ? 'bg-accent' : 'bg-bg-tertiary'}`}
                >
                  <Text className={`text-[11px] font-sans-medium ${muscleFilters.length === 0 ? 'text-text-inverse' : 'text-text-secondary'}`}>All</Text>
                </Pressable>
                {PICKER_MUSCLES.map((mg) => {
                  const active = muscleFilters.includes(mg);
                  return (
                    <Pressable
                      key={mg}
                      onPress={() => toggleMuscle(mg)}
                      className={`h-[26px] px-[10px] rounded-full items-center justify-center ${active ? 'bg-accent' : 'bg-bg-tertiary'}`}
                    >
                      <Text className={`text-[11px] font-sans-medium ${active ? 'text-text-inverse' : 'text-text-secondary'}`}>{mg}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
        <BottomSheetFlatList
                data={filtered}
                renderItem={renderItem}
                keyExtractor={(item: Exercise) => item.id}
                keyboardShouldPersistTaps="handled"
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
                ListEmptyComponent={
                  <View className="items-center pt-2xl px-lg">
                    <Text className="text-sm font-sans text-text-tertiary text-center">
                      {query.trim() || muscleFilters.length > 0 ? 'No matching exercises' : 'No exercises found'}
                    </Text>
                  </View>
                }
              />
            </>
          ) : (
              <BottomSheetScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: Math.max(insets.bottom, 16) + 12 }}>
              <TextInput
                className="bg-bg-tertiary rounded-xl px-lg py-md text-sm text-text-primary font-sans"
                placeholder="Exercise name"
                placeholderTextColor="#555555"
                value={formName}
                onChangeText={setFormName}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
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
                    className={`px-md py-xs rounded-lg ${formMuscles.includes(mg) ? 'bg-accent' : 'bg-bg-tertiary'}`}
                  >
                    <Text className={`text-xs font-sans-medium ${formMuscles.includes(mg) ? 'text-text-inverse' : 'text-text-secondary'}`}>
                      {mg}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <Pressable
                    key={eq}
                    onPress={() => setFormEquipment(eq)}
                    className={`px-md py-xs rounded-lg ${formEquipment === eq ? 'bg-accent' : 'bg-bg-tertiary'}`}
                  >
                    <Text className={`text-xs font-sans-medium ${formEquipment === eq ? 'text-text-inverse' : 'text-text-secondary'}`}>
                      {eq}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <TextInput
                className="bg-bg-tertiary rounded-xl px-lg py-sm text-sm text-text-primary font-sans h-[64px]"
                placeholder="Notes (optional)"
                placeholderTextColor="#555555"
                value={formNotes}
                onChangeText={setFormNotes}
                multiline
                textAlignVertical="top"
              />
              <Pressable
                onPress={handlePickMedia}
                className="bg-bg-tertiary border border-border-default rounded-xl py-md items-center"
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
                <Text className="text-sm font-sans-bold text-text-inverse">Create Exercise</Text>
              </Pressable>
            </BottomSheetScrollView>
          )}
      </BottomSheetModal>
    );
  },
);
