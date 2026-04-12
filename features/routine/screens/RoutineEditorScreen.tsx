import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { View, Text, Pressable, TextInput, ScrollView } from 'react-native';
import Animated from 'react-native-reanimated';
import { BottomSheetModal, BottomSheetView, BottomSheetBackdrop, BottomSheetModalProvider, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { usePreventRemove } from '@react-navigation/native';
import { useKeyboardAvoidance } from '@/shared/hooks/useKeyboardAvoidance';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { generateId } from '@/shared/utils/generateId';
import { useTheme } from '@/shared/design/theme';
import { FlashList } from '@shopify/flash-list';
import { useRoutineRepository, useExerciseRepository } from '@/shared/context/RepositoryContext';
import { useRoutineEditor } from '@/features/routine/hooks/useRoutineEditor';
import { useRoutineStore } from '@/features/routine/store/routineStore';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { ExerciseRow } from '@/features/library/components/ExerciseRow';
import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { MuscleChip } from '@/shared/components/ui/Badge';
import { LoadingScreen } from '@/shared/components/ui/LoadingScreen';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import type { RoutineTemplate, WorkoutDay, ExerciseTemplate, Exercise, MuscleGroup } from '@/shared/types';

// ─── Parse target reps string ───────────────────────────────────────
function parseTargetReps(value: string): { min: number; max: number } {
  const cleaned = value.replace(/\u2013|\u2014/g, '-').trim();
  if (cleaned.includes('-')) {
    const [a, b] = cleaned.split('-').map(Number);
    if (!isNaN(a) && !isNaN(b)) return { min: a, max: b };
  }
  const n = Number(cleaned);
  if (!isNaN(n) && n > 0) return { min: n, max: n };
  return { min: 8, max: 12 };
}

function formatReps(min: number, max: number): string {
  return min === max ? String(min) : `${min}-${max}`;
}

// ─── Exercise Template Row ──────────────────────────────────────────
function ExerciseTemplateRow({
  exercise,
  dayId,
  onRemove,
  onUpdate,
}: {
  exercise: ExerciseTemplate;
  dayId: string;
  onRemove: (dayId: string, exerciseId: string) => void;
  onUpdate: (dayId: string, exerciseId: string, updates: Partial<ExerciseTemplate>) => void;
}) {
  const router = useRouter();
  const [repsText, setRepsText] = useState(formatReps(exercise.repsMin, exercise.repsMax));
  const [setsText, setSetsText] = useState(String(exercise.sets));
  const [restText, setRestText] = useState(exercise.restSeconds != null ? String(exercise.restSeconds) : '');
  const [gifError, setGifError] = useState(false);

  return (
    <View className="bg-bg-tertiary rounded-xl p-md mb-sm">
      <View className="flex-row items-center justify-between mb-sm">
        <View className="flex-row items-center gap-sm flex-1">
          {exercise.gifUrl && !gifError ? (
            <Image
              source={{ uri: exercise.gifUrl }}
              style={{ width: 36, height: 36, borderRadius: 6 }}
              contentFit="cover"
              cachePolicy="memory-disk"
              onError={() => setGifError(true)}
            />
          ) : (
            <View className="w-9 h-9 rounded-md bg-bg-secondary items-center justify-center">
              <Text className="text-xs font-sans-bold text-text-tertiary">
                {exercise.exerciseName.charAt(0)}
              </Text>
            </View>
          )}
          <Pressable
            onPress={() => {
              if (!exercise.exerciseId) return;
              router.push({ pathname: '/exercise/[id]', params: { id: exercise.exerciseId } });
            }}
            className="flex-1 flex-row items-center"
            style={{ gap: 4 }}
          >
            <Text className="text-sm font-sans-medium text-text-primary flex-shrink" numberOfLines={1}>
              {exercise.exerciseName}
            </Text>
            <Text className="text-text-secondary text-xs">ⓘ</Text>
          </Pressable>
          <MuscleChip muscleGroup={exercise.muscleGroup} />
        </View>
        <Pressable onPress={() => onRemove(dayId, exercise.id)} className="px-sm py-xs">
          <Text className="text-sm text-danger">✕</Text>
        </Pressable>
      </View>
      <View className="flex-row gap-md">
        <View className="flex-1">
          <Text className="text-xs font-sans text-text-tertiary mb-xs">Sets</Text>
          <TextInput
            value={setsText}
            onChangeText={(v) => {
              setSetsText(v);
              const n = Number(v);
              if (!isNaN(n) && n > 0 && n <= 10) {
                onUpdate(dayId, exercise.id, { sets: n });
              }
            }}
            keyboardType="number-pad"
            className="bg-bg-secondary rounded-lg px-md py-sm text-sm text-text-primary text-center font-mono"
            placeholderTextColor="#555555"
          />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-sans text-text-tertiary mb-xs">Target reps</Text>
          <TextInput
            value={repsText}
            onChangeText={setRepsText}
            onBlur={() => {
              const { min, max } = parseTargetReps(repsText);
              setRepsText(formatReps(min, max));
              onUpdate(dayId, exercise.id, { repsMin: min, repsMax: max });
            }}
            className="bg-bg-secondary rounded-lg px-md py-sm text-sm text-text-primary text-center font-mono"
            placeholderTextColor="#555555"
            placeholder="8-12"
          />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-sans text-text-tertiary mb-xs">🕐 Rest (s)</Text>
          <TextInput
            value={restText}
            onChangeText={setRestText}
            onBlur={() => {
              if (restText.trim() === '') {
                onUpdate(dayId, exercise.id, { restSeconds: undefined });
              } else {
                const n = parseInt(restText, 10);
                if (!isNaN(n) && n >= 0) {
                  setRestText(String(n));
                  onUpdate(dayId, exercise.id, { restSeconds: n });
                } else {
                  setRestText('');
                  onUpdate(dayId, exercise.id, { restSeconds: undefined });
                }
              }
            }}
            keyboardType="number-pad"
            className="bg-bg-secondary rounded-lg px-md py-sm text-sm text-text-primary text-center font-mono"
            placeholderTextColor="#555555"
            placeholder="Default"
          />
        </View>
      </View>
    </View>
  );
}

// ─── Day Editor Card ────────────────────────────────────────────────
function DayEditorCard({
  day,
  dayNumber,
  onUpdateName,
  onUpdateFocus,
  onRemoveDay,
  onMoveDayUp,
  onMoveDayDown,
  onAddExercise,
  onRemoveExercise,
  onUpdateExercise,
  onToggleRestDay,
  isFirst,
  isLast,
}: {
  day: WorkoutDay;
  dayNumber: number;
  onUpdateName: (dayId: string, name: string) => void;
  onUpdateFocus: (dayId: string, focus: string) => void;
  onRemoveDay: (dayId: string) => void;
  onMoveDayUp: (dayId: string) => void;
  onMoveDayDown: (dayId: string) => void;
  onAddExercise: (dayId: string) => void;
  onRemoveExercise: (dayId: string, exerciseId: string) => void;
  onUpdateExercise: (dayId: string, exerciseId: string, updates: Partial<ExerciseTemplate>) => void;
  onToggleRestDay: (dayId: string) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <Card className="mb-md">
      {/* Day header */}
      <Pressable
        onPress={() => setIsExpanded(!isExpanded)}
        className="flex-row items-center justify-between"
      >
        <View className="flex-1">
          <Text className="text-xs font-sans text-text-tertiary uppercase tracking-wider">
            Day {dayNumber}
          </Text>
          <View className="flex-row items-center gap-sm">
            <Text className="text-base font-sans-bold text-text-primary">
              {day.name || `Day ${dayNumber}`}
            </Text>
            {day.isRestDay ? (
              <View className="bg-bg-tertiary rounded-md px-xs py-[2px]">
                <Text className="text-xs font-sans text-text-tertiary">Rest</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View className="flex-row items-center gap-xs">
          {!isFirst ? (
            <Pressable onPress={() => onMoveDayUp(day.id)} className="p-xs">
              <Text className="text-text-tertiary">▲</Text>
            </Pressable>
          ) : null}
          {!isLast ? (
            <Pressable onPress={() => onMoveDayDown(day.id)} className="p-xs">
              <Text className="text-text-tertiary">▼</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => onRemoveDay(day.id)} className="p-xs">
            <Text className="text-danger">🗑</Text>
          </Pressable>
          <Text className="text-text-tertiary text-lg ml-xs">
            {isExpanded ? '▾' : '▸'}
          </Text>
        </View>
      </Pressable>

      {isExpanded ? (
        <View className="mt-md">
          {/* Rest day toggle */}
          <Pressable
            onPress={() => onToggleRestDay(day.id)}
            className={`flex-row items-center justify-between rounded-xl px-md py-sm mb-md border ${day.isRestDay ? 'bg-bg-tertiary border-border-strong' : 'border-border-subtle'}`}
          >
            <Text className="text-sm font-sans text-text-secondary">Rest day</Text>
            <View className={`w-[40px] h-[22px] rounded-full px-[2px] items-center justify-center ${day.isRestDay ? 'bg-accent' : 'bg-bg-tertiary border border-border-strong'}`}>
              <View className={`w-[18px] h-[18px] rounded-full bg-white ${day.isRestDay ? 'self-end' : 'self-start'}`} />
            </View>
          </Pressable>

          {!day.isRestDay ? (
            <>
              {/* Day name + Focus inputs */}
              <View className="flex-row gap-md mb-md">
                <View className="flex-1">
                  <TextInput
                    value={day.name}
                    onChangeText={(text) => onUpdateName(day.id, text)}
                    className="bg-bg-tertiary rounded-lg px-md py-sm text-sm text-text-primary font-sans"
                    placeholder="Day name (e.g. Push A)"
                    placeholderTextColor="#555555"
                  />
                </View>
                <View className="flex-1">
                  <TextInput
                    value={day.focus ?? ''}
                    onChangeText={(text) => onUpdateFocus(day.id, text)}
                    className="bg-bg-tertiary rounded-lg px-md py-sm text-sm text-text-primary font-sans"
                    placeholder="Focus (e.g. Chest)"
                    placeholderTextColor="#555555"
                  />
                </View>
              </View>

              {/* Exercises */}
              {day.exercises.map((ex) => (
                <ExerciseTemplateRow
                  key={ex.id}
                  exercise={ex}
                  dayId={day.id}
                  onRemove={onRemoveExercise}
                  onUpdate={onUpdateExercise}
                />
              ))}

              <Pressable
                onPress={() => onAddExercise(day.id)}
                className="py-sm items-center mt-xs border border-dashed border-border-strong rounded-xl"
              >
                <Text className="text-sm font-sans-medium text-accent">
                  + {t('routineEditor.addExercise')}
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

// ─── Exercise Picker Modal (inline) ─────────────────────────────────
function ExercisePicker({
  exercises,
  onSelect,
  onClose,
}: {
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [muscleFilters, setMuscleFilters] = useState<MuscleGroup[]>([]);
  const insets = useSafeAreaInsets();

  const PICKER_MUSCLES: MuscleGroup[] = [
    'Chest', 'Back', 'Shoulders', 'Triceps', 'Biceps',
    'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs',
  ];

  const toggleMuscle = useCallback((mg: MuscleGroup) => {
    setMuscleFilters((prev) =>
      prev.includes(mg) ? prev.filter((m) => m !== mg) : [...prev, mg],
    );
  }, []);

  const filtered = useMemo(() => {
    let result = exercises;
    if (muscleFilters.length > 0) {
      result = result.filter((ex) => {
        if (ex.isCustom && ex.customMuscles && ex.customMuscles.length > 0) {
          return ex.customMuscles.some((m) => muscleFilters.includes(m));
        }
        return muscleFilters.includes(ex.muscleGroup);
      });
    }
    if (debouncedSearch.trim()) {
      const words = debouncedSearch.toLowerCase().split(/\s+/).filter(Boolean);
      result = result.filter((ex) => {
        const name = ex.name.toLowerCase();
        return words.every((w) => name.includes(w));
      });
    }
    return result;
  }, [exercises, debouncedSearch, muscleFilters]);

  return (
    <View className="flex-1 bg-bg-primary" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-lg py-md border-b border-border-subtle">
        <Text className="text-lg font-sans-bold text-text-primary">
          {t('routineEditor.selectExercise')}
        </Text>
        <Pressable onPress={onClose} className="py-xs px-sm">
          <Text className="text-base font-sans text-text-secondary">{t('common.close')}</Text>
        </Pressable>
      </View>

      <View className="px-lg py-sm">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder={t('library.searchPlaceholder')}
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
          className={`h-[28px] px-[12px] rounded-full items-center justify-center ${
            muscleFilters.length === 0 ? 'bg-accent' : 'bg-bg-tertiary'
          }`}
        >
          <Text className={`text-[12px] font-sans-medium ${muscleFilters.length === 0 ? 'text-text-inverse' : 'text-text-secondary'}`}>
            All
          </Text>
        </Pressable>
        {PICKER_MUSCLES.map((mg) => {
          const active = muscleFilters.includes(mg);
          return (
            <Pressable
              key={mg}
              onPress={() => toggleMuscle(mg)}
              className={`h-[28px] px-[12px] rounded-full items-center justify-center ${active ? 'bg-accent' : 'bg-bg-tertiary'}`}
            >
              <Text className={`text-[12px] font-sans-medium ${active ? 'text-text-inverse' : 'text-text-secondary'}`}>
                {t(`muscle.${mg}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlashList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExerciseRow exercise={item} onSelect={onSelect} selectable />
        )}
      />
    </View>
  );
}

// ─── Routine Editor Screen ──────────────────────────────────────────
function RoutineEditorScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const routineRepo = useRoutineRepository();
  const exerciseRepo = useExerciseRepository();

  const [isLoading, setIsLoading] = useState(true);
  const [existingRoutine, setExistingRoutine] = useState<RoutineTemplate | undefined>();
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerDayId, setPickerDayId] = useState<string | null>(null);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);

  useEffect(() => {
    const init = async () => {
      const exercises = await exerciseRepo.getExercises();
      setAllExercises(exercises);

      if (id) {
        const routine = await routineRepo.getRoutineById(id);
        if (routine) {
          setExistingRoutine(routine);
        }
      }
      setIsLoading(false);
    };
    init();
  }, [id, routineRepo, exerciseRepo]);

  if (isLoading) return <LoadingScreen />;

  return (
    <ErrorBoundary>
      <RoutineEditorContent
        existingRoutine={existingRoutine}
        allExercises={allExercises}
        showExercisePicker={showExercisePicker}
        setShowExercisePicker={setShowExercisePicker}
        pickerDayId={pickerDayId}
        setPickerDayId={setPickerDayId}
      />
    </ErrorBoundary>
  );
}

function RoutineEditorContent({
  existingRoutine,
  allExercises,
  showExercisePicker,
  setShowExercisePicker,
  pickerDayId,
  setPickerDayId,
}: {
  existingRoutine?: RoutineTemplate;
  allExercises: Exercise[];
  showExercisePicker: boolean;
  setShowExercisePicker: (v: boolean) => void;
  pickerDayId: string | null;
  setPickerDayId: (v: string | null) => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const keyboardAvoidStyle = useKeyboardAvoidance();
  const updateStore = useRoutineStore((s) => s.updateRoutine);
  const addToStore = useRoutineStore((s) => s.addRoutine);
  const defaultRestSeconds = useSettingsStore((s) => s.defaultRestSeconds);

  const editor = useRoutineEditor(existingRoutine);
  const { tokens } = useTheme();
  const sheetBg = tokens['bg-secondary'];
  const indicatorColor = tokens['border-strong'];

  const confirmSheetRef = useRef<BottomSheetModal>(null);
  const validationSheetRef = useRef<BottomSheetModal>(null);
  const [pendingNavAction, setPendingNavAction] = useState<null | (() => void)>(null);
  const [validationMsg, setValidationMsg] = useState('');

  const renderBackdrop = useCallback((props: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
  ), []);

  usePreventRemove(editor.isDirty, (e) => {
    setPendingNavAction(() => () => navigation.dispatch(e.data.action));
    confirmSheetRef.current?.present();
  });

  const handleSave = useCallback(async () => {
    if (!editor.routine.name.trim()) {
      setValidationMsg(t('routineEditor.nameRequired'));
      validationSheetRef.current?.present();
      return;
    }
    if (editor.routine.days.length === 0) {
      setValidationMsg(t('routineEditor.addDaysFirst'));
      validationSheetRef.current?.present();
      return;
    }
    const saved = await editor.save();
    // Update Zustand store so Home and Workout tabs react immediately
    if (existingRoutine) {
      updateStore(saved);
    } else {
      addToStore(saved);
    }
    router.back();
  }, [editor, router, t, existingRoutine, updateStore, addToStore]);

  const handleAddExercise = useCallback((dayId: string) => {
    setPickerDayId(dayId);
    setShowExercisePicker(true);
  }, [setPickerDayId, setShowExercisePicker]);

  const handleSelectExercise = useCallback(
    (exercise: Exercise) => {
      if (!pickerDayId) return;
      const template: ExerciseTemplate = {
        id: generateId(),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        muscleGroup: exercise.muscleGroup,
        gifUrl: exercise.gifUrl,
        sets: 3,
        repsMin: 8,
        repsMax: 12,
        defaultWeightKg: null,
        restSeconds: defaultRestSeconds,
        notes: exercise.notes ?? '',
        order: 0,
      };
      editor.addExercise(pickerDayId, template);
      setShowExercisePicker(false);
      setPickerDayId(null);
    },
    [pickerDayId, editor, setShowExercisePicker, setPickerDayId],
  );

  const handleUpdateFocus = useCallback(
    (dayId: string, focus: string) => {
      editor.setRoutine({
        ...editor.routine,
        days: editor.routine.days.map((d) =>
          d.id === dayId ? { ...d, focus } : d,
        ),
        updatedAt: Date.now(),
      });
    },
    [editor],
  );

  const handleMoveDayUp = useCallback(
    (dayId: string) => {
      const days = [...editor.routine.days];
      const idx = days.findIndex((d) => d.id === dayId);
      if (idx <= 0) return;
      [days[idx - 1], days[idx]] = [days[idx], days[idx - 1]];
      editor.setRoutine({
        ...editor.routine,
        days: days.map((d, i) => ({ ...d, dayIndex: i })),
        updatedAt: Date.now(),
      });
    },
    [editor],
  );

  const handleMoveDayDown = useCallback(
    (dayId: string) => {
      const days = [...editor.routine.days];
      const idx = days.findIndex((d) => d.id === dayId);
      if (idx < 0 || idx >= days.length - 1) return;
      [days[idx], days[idx + 1]] = [days[idx + 1], days[idx]];
      editor.setRoutine({
        ...editor.routine,
        days: days.map((d, i) => ({ ...d, dayIndex: i })),
        updatedAt: Date.now(),
      });
    },
    [editor],
  );

  if (showExercisePicker) {
    return (
      <ExercisePicker
        exercises={allExercises}
        onSelect={handleSelectExercise}
        onClose={() => {
          setShowExercisePicker(false);
          setPickerDayId(null);
        }}
      />
    );
  }

  return (
    <BottomSheetModalProvider>
    <Animated.View className="flex-1 bg-bg-primary" style={[{ paddingTop: insets.top }, keyboardAvoidStyle]}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-lg py-md border-b border-border-subtle">
        <Pressable onPress={() => router.back()} className="py-xs px-sm">
          <Text className="text-base font-sans text-text-secondary">
            {t('common.back')}
          </Text>
        </Pressable>
        <Text className="text-lg font-sans-bold text-text-primary">
          {existingRoutine ? t('routineEditor.editTitle') : t('routineEditor.newTitle')}
        </Text>
        <Pressable onPress={handleSave} className="py-xs px-sm">
          <Text className="text-base font-sans-bold text-accent">
            {t('common.save')}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-lg"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 100 }}
      >
        {/* Routine Name */}
        <View className="mb-lg">
          <TextInput
            value={editor.routine.name}
            onChangeText={editor.updateName}
            placeholder={t('routineEditor.routineName')}
            placeholderTextColor="#555555"
            className="bg-bg-secondary rounded-xl px-lg py-md text-base text-text-primary font-sans-bold border border-border-subtle"
          />
        </View>

        {/* AI Import CTA for new routines */}
        {!existingRoutine ? (
          <Pressable
            onPress={() => router.push('/routine/ai-import')}
            className="mb-lg"
          >
            <Card className="flex-row items-center gap-md">
              <View className="w-[40px] h-[40px] bg-accent-muted rounded-xl items-center justify-center">
                <Text className="text-accent text-lg">☁</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-sans-medium text-text-primary">
                  Import from file with AI
                </Text>
                <Text className="text-xs font-sans text-text-tertiary">
                  Paste text or upload a file
                </Text>
              </View>
            </Card>
          </Pressable>
        ) : null}

        {/* Days */}
        {editor.routine.days.map((day, idx) => (
          <DayEditorCard
            key={day.id}
            day={day}
            dayNumber={idx + 1}
            onUpdateName={editor.updateDayName}
            onUpdateFocus={handleUpdateFocus}
            onRemoveDay={editor.removeDay}
            onMoveDayUp={handleMoveDayUp}
            onMoveDayDown={handleMoveDayDown}
            onAddExercise={handleAddExercise}
            onRemoveExercise={editor.removeExercise}
            onUpdateExercise={editor.updateExercise}
            onToggleRestDay={editor.toggleRestDay}
            isFirst={idx === 0}
            isLast={idx === editor.routine.days.length - 1}
          />
        ))}

        <Pressable
          onPress={editor.addDay}
          className="py-md items-center border border-dashed border-border-strong rounded-xl"
        >
          <Text className="text-sm font-sans-medium text-accent">
            + {t('routineEditor.addDay')}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Unsaved changes confirmation sheet */}
      <BottomSheetModal
        ref={confirmSheetRef}
        enableDynamicSizing
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: sheetBg }}
        handleIndicatorStyle={{ backgroundColor: indicatorColor }}
      >
        <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 24) }}>
          <Text className="text-base font-sans-bold text-text-primary mb-xs">
            {t('routineEditor.unsavedTitle')}
          </Text>
          <Text className="text-sm font-sans text-text-secondary mb-lg">
            {t('routineEditor.unsavedMessage')}
          </Text>
          <View className="flex-row gap-md">
            <Pressable
              onPress={() => confirmSheetRef.current?.dismiss()}
              className="flex-1 h-[48px] rounded-xl bg-bg-tertiary items-center justify-center"
            >
              <Text className="text-sm font-sans-medium text-text-secondary">
                {t('routineEditor.keepEditing')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                confirmSheetRef.current?.dismiss();
                pendingNavAction?.();
              }}
              className="flex-1 h-[48px] rounded-xl bg-danger items-center justify-center"
            >
              <Text className="text-sm font-sans-bold text-text-inverse">
                {t('routineEditor.discard')}
              </Text>
            </Pressable>
          </View>
        </BottomSheetView>
      </BottomSheetModal>

      {/* Validation message sheet */}
      <BottomSheetModal
        ref={validationSheetRef}
        enableDynamicSizing
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: sheetBg }}
        handleIndicatorStyle={{ backgroundColor: indicatorColor }}
      >
        <BottomSheetView style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 24) }}>
          <Text className="text-base font-sans-bold text-text-primary mb-lg">
            {validationMsg}
          </Text>
          <Pressable
            onPress={() => validationSheetRef.current?.dismiss()}
            className="h-[48px] rounded-xl bg-bg-tertiary items-center justify-center"
          >
            <Text className="text-sm font-sans-medium text-text-secondary">{t('common.ok')}</Text>
          </Pressable>
        </BottomSheetView>
      </BottomSheetModal>
    </Animated.View>
    </BottomSheetModalProvider>
  );
}

export default RoutineEditorScreen;
