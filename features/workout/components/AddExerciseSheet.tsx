import React, { forwardRef, useImperativeHandle, useRef, useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { FlashList } from '@shopify/flash-list';
import { sheetVars } from '@/shared/design/theme';
import { useExerciseCacheStore } from '@/features/library/store/exerciseCacheStore';
import { useExerciseRepository } from '@/shared/context/RepositoryContext';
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
}

export const AddExerciseSheet = forwardRef<AddExerciseSheetHandle, AddExerciseSheetProps>(
  function AddExerciseSheet({ onSelectExercise }, ref) {
    const sheetRef = useRef<BottomSheetModal>(null);
    const [query, setQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'search' | 'create'>('search');
    const [formName, setFormName] = useState('');
    const [formMuscle, setFormMuscle] = useState<MuscleGroup>('Chest');
    const [formEquipment, setFormEquipment] = useState<Equipment>('barbell');
    const [formNotes, setFormNotes] = useState('');
    const [formMediaUri, setFormMediaUri] = useState<string | undefined>(undefined);

    const exercises = useExerciseCacheStore((s) => s.exercises);
    const setExercises = useExerciseCacheStore((s) => s.setExercises);
    const exerciseRepo = useExerciseRepository();

    useImperativeHandle(ref, () => ({
      open: () => {
        setQuery('');
        setActiveTab('search');
        sheetRef.current?.present();
      },
    }));

    const filtered = useMemo(() => {
      if (!query.trim()) return exercises.slice(0, 50);
      const q = query.toLowerCase();
      return exercises.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.muscleGroup.toLowerCase().includes(q),
      ).slice(0, 50);
    }, [exercises, query]);

    const handleDismiss = useCallback(() => sheetRef.current?.dismiss(), []);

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
      if (!name) return;
      const exercise: Exercise = {
        id: generateId(),
        name,
        muscleGroup: formMuscle,
        secondaryMuscles: [],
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
      setFormMuscle('Chest');
      setFormEquipment('barbell');
      handleSelect(exercise);
    }, [formName, formMuscle, formEquipment, formNotes, formMediaUri, exerciseRepo, setExercises, handleSelect]);

    return (
      <BottomSheetModal
        ref={sheetRef}
        snapPoints={['85%']}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        style={sheetVars}
        backgroundStyle={{ backgroundColor: '#1A1A1A' }}
        handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
      >
        <BottomSheetView style={{ flex: 1 }}>
          {/* Header + tab toggle */}
          <View className="px-lg py-md border-b border-border-default">
            <Text className="text-base font-sans-bold text-text-primary mb-md">Add Exercise</Text>
            <View className="flex-row bg-bg-tertiary rounded-xl p-xs">
              <Pressable
                onPress={() => setActiveTab('search')}
                className={`flex-1 py-xs rounded-lg items-center ${activeTab === 'search' ? 'bg-bg-secondary' : ''}`}
              >
                <Text className={`text-xs font-sans-medium ${activeTab === 'search' ? 'text-text-primary' : 'text-text-tertiary'}`}>
                  Library
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab('create')}
                className={`flex-1 py-xs rounded-lg items-center ${activeTab === 'create' ? 'bg-bg-secondary' : ''}`}
              >
                <Text className={`text-xs font-sans-medium ${activeTab === 'create' ? 'text-text-primary' : 'text-text-tertiary'}`}>
                  Create Custom
                </Text>
              </Pressable>
            </View>
          </View>

          {activeTab === 'search' ? (
            <>
              <View className="px-lg pt-sm pb-md">
                <TextInput
                  className="bg-bg-tertiary rounded-xl px-md py-sm text-sm text-text-primary font-sans"
                  placeholder="Search exercises..."
                  placeholderTextColor="#555555"
                  value={query}
                  onChangeText={setQuery}
                  autoFocus
                />
              </View>
              <FlashList
                data={filtered}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
              />
            </>
          ) : (
            <BottomSheetScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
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
                    onPress={() => setFormMuscle(mg)}
                    className={`px-md py-xs rounded-lg ${formMuscle === mg ? 'bg-accent' : 'bg-bg-tertiary'}`}
                  >
                    <Text className={`text-xs font-sans-medium ${formMuscle === mg ? 'text-text-inverse' : 'text-text-secondary'}`}>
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
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);
