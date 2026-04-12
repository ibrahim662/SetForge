import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, Modal, StyleSheet } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { displayWeight, kgFromInput } from '@/shared/utils/formatWeight';
import { CheckmarkBurst } from '@/shared/components/ui/CheckmarkBurst';
import { useTheme } from '@/shared/design/theme';
import type { LoggedSet, SetType } from '@/shared/types';

// ─── Set type options ────────────────────────────────────────────────
const TYPE_OPTIONS: { type: SetType; letter: string; name: string; color: string }[] = [
  { type: 'warmup',  letter: 'W', name: 'Warm-up',    color: '#8A8A8A' },
  { type: 'working', letter: 'S', name: 'Working Set', color: '#F5F5F0' },
  { type: 'dropset', letter: 'D', name: 'Drop Set',    color: '#FB923C' },
  { type: 'failure', letter: 'F', name: 'Failure',     color: '#F87171' },
];

// ─── Props ───────────────────────────────────────────────────────────
export interface SetRowProps {
  set: LoggedSet;
  setIndex: number;
  exerciseIndex: number;
  weightUnit: 'kg' | 'lbs';
  isPrefill: boolean;
  canDelete: boolean;
  onToggleComplete: () => void;
  onUpdateWeight: (weight: number) => void;
  onUpdateReps: (reps: number) => void;
  onUpdateSetType: (setType: SetType) => void;
  onDelete: () => void;
  onCopy: (index: number) => void;
  prevLabel: string | null;
}

export const SetRow = React.memo(function SetRow({
  set,
  setIndex,
  exerciseIndex,
  weightUnit,
  isPrefill,
  canDelete,
  onToggleComplete,
  onUpdateWeight,
  onUpdateReps,
  onUpdateSetType,
  onDelete,
  onCopy,
  prevLabel,
}: SetRowProps) {
  const { tokens } = useTheme();
  const isCompleted = set.completedAt > 0;
  const scale = useSharedValue(1);
  const badgeRef = useRef<View>(null);
  const [popoverVisible, setPopoverVisible] = useState(false);
  const [badgeLayout, setBadgeLayout] = useState({ x: 0, y: 0 });
  const weightInputRef = useRef<TextInput>(null);
  const repsInputRef = useRef<TextInput>(null);

  const setType: SetType = set.setType ?? (set.isWarmup ? 'warmup' : 'working');
  const typeOpt = TYPE_OPTIONS.find((o) => o.type === setType) ?? TYPE_OPTIONS[1];

  const dw = displayWeight(set.weightKg, weightUnit);

  const [weightText, setWeightText] = useState(dw === 0 ? '' : String(dw));
  const [repsText, setRepsText] = useState(set.reps === 0 ? '' : String(set.reps));
  const [isWeightFocused, setIsWeightFocused] = useState(false);
  const [isRepsFocused, setIsRepsFocused] = useState(false);
  // Track whether the user actually modified the input since last focus.
  // Without this, onEndEditing fires on blur even with no change, which
  // triggers updateSetWeight/updateSetReps → sets completedAt: 0 → uncompletes.
  const weightChangedRef = useRef(false);
  const repsChangedRef = useRef(false);

  // Reset focus state and sync text when FlashList recycles this row for a
  // different set (same pattern as ExerciseCard's note sync on exerciseId change).
  useEffect(() => {
    // if (__DEV__) console.log('[SetRow] useEffect(set.id) — set.id=%s ex=%d set=%d completedAt=%d — resetting local text state', set.id, exerciseIndex, setIndex, set.completedAt);
    setIsWeightFocused(false);
    setIsRepsFocused(false);
    weightChangedRef.current = false;
    repsChangedRef.current = false;
    setWeightText(dw === 0 ? '' : String(dw));
    setRepsText(set.reps === 0 ? '' : String(set.reps));
  }, [set.id]); // eslint-disable-line react-hooks/exhaustive-deps
  
  const inputBgClass = isCompleted ? 'bg-success-muted' : isPrefill ? 'bg-info-muted' : 'bg-bg-tertiary';
  const bgClass = isCompleted ? 'bg-success-muted' : isPrefill ? 'bg-info-muted' : 'bg-bg-secondary';

  const completeAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handleBadgePress = useCallback(() => {
    badgeRef.current?.measureInWindow((x, y, _w, h) => {
      setBadgeLayout({ x, y: y + h + 6 });
      setPopoverVisible(true);
    });
  }, []);

  const handleSelectType = useCallback(
    (type: SetType) => { onUpdateSetType(type); setPopoverVisible(false); },
    [onUpdateSetType],
  );

  const handleOpenWeightNumpad = useCallback(() => {
    weightInputRef.current?.focus();
  }, []);

  const handleWeightSubmit = useCallback((text: string) => {
    const num = parseFloat(text);
    const value = !isNaN(num) && num >= 0 ? kgFromInput(num, weightUnit) : 0;
    if (__DEV__) console.log('[SetRow] handleWeightSubmit — ex=%d set=%d completedAt=%d text="%s" → value=%d', exerciseIndex, setIndex, set.completedAt, text, value);
    onUpdateWeight(value);
  }, [onUpdateWeight, weightUnit, exerciseIndex, setIndex, set.completedAt]);

  const handleOpenRepsNumpad = useCallback(() => {
    repsInputRef.current?.focus();
  }, []);

  const handleRepsSubmit = useCallback((text: string) => {
    const num = parseInt(text, 10);
    const value = !isNaN(num) && num >= 0 ? num : 0;
    if (__DEV__) console.log('[SetRow] handleRepsSubmit — ex=%d set=%d completedAt=%d text="%s" → value=%d', exerciseIndex, setIndex, set.completedAt, text, value);
    onUpdateReps(value);
  }, [onUpdateReps, exerciseIndex, setIndex, set.completedAt]);

  const handleComplete = useCallback(() => {
    // Flush any unsaved input changes to the store BEFORE completing.
    // Without this, the complete button fires first, then onEndEditing fires
    // after (Android: keyboard dismisses after onPress) and calls updateSetWeight/
    // updateSetReps which unconditionally reset completedAt → 0, unchecking the set.
    // Flushing here also resets the changedRefs so onEndEditing becomes a no-op.
    if (weightChangedRef.current) {
      handleWeightSubmit(weightText);
      weightChangedRef.current = false;
    }
    if (repsChangedRef.current) {
      handleRepsSubmit(repsText);
      repsChangedRef.current = false;
    }
    if (__DEV__) console.log('[SetRow] handleComplete pressed — ex=%d set=%d currentCompletedAt=%d (toggling)', exerciseIndex, setIndex, set.completedAt);
    if (!isCompleted) {
      scale.value = 1.3;
      scale.value = withSpring(1, { damping: 8, stiffness: 400 });
    }
    onToggleComplete();
  }, [isCompleted, onToggleComplete, scale, exerciseIndex, setIndex, set.completedAt, handleWeightSubmit, handleRepsSubmit, weightText, repsText]);

  const renderRightActions = useCallback(() => {
    if (!canDelete) return null;
    return (
      <Pressable onPress={onDelete} className="bg-danger rounded-lg items-center justify-center ml-xs" style={{ width: 80, height: '100%' }}>
        <Text className="text-text-primary text-sm font-sans-medium">🗑</Text>
      </Pressable>
    );
  }, [onDelete, canDelete]);

  return (
    <ReanimatedSwipeable renderRightActions={renderRightActions} overshootRight={false} enabled={canDelete}>
      <View
        className={`flex-row items-center gap-xs px-sm rounded-lg mb-xs ${bgClass}`}
        style={{ minHeight: 64, paddingVertical: 8 }}
      >
        {/* Set type badge — tap to open type selector */}
        <Pressable onPress={handleBadgePress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <View
            ref={badgeRef}
            className={`w-[36px] h-[36px] rounded-lg items-center justify-center ${isCompleted ? 'bg-success' : ''}`}
            style={{ borderWidth: isCompleted ? 0 : 1, borderColor: tokens['border-default'] }}
          >
            {isCompleted ? (
              <Text className="text-white text-sm font-sans-bold">✓</Text>
            ) : setType === 'working' ? (
              <Text className="text-sm font-mono text-text-secondary">{setIndex + 1}</Text>
            ) : (
              <Text className="text-sm font-mono-medium" style={{ color: typeOpt.color }}>{typeOpt.letter}</Text>
            )}
          </View>
        </Pressable>

        {/* Previous column */}
        <View className="w-[54px] items-center justify-center">
          {prevLabel ? (
            <>
              <Text className="text-[9px] text-text-tertiary font-sans">Last</Text>
              <Text className="text-[11px] text-text-secondary font-sans" style={{ opacity: 0.55, fontStyle: 'italic' }} numberOfLines={1}>{prevLabel}</Text>
            </>
          ) : (
            <Text className="text-text-tertiary text-sm">—</Text>
          )}
        </View>

        {/* Weight input — native TextInput */}
        <Pressable onPress={handleOpenWeightNumpad} className="flex-1">
          <View className={`rounded-lg items-center justify-center py-xs border border-border-default ${inputBgClass}`} style={{ minHeight: 56 }}>
            <TextInput
              ref={weightInputRef}
              className="font-mono-medium text-text-primary text-center"
              style={{ fontSize: 28, fontVariant: ['tabular-nums'], padding: 0, minWidth: 50 }}
              keyboardType="decimal-pad"
              returnKeyType="done"
              value={isWeightFocused ? weightText : (dw === 0 ? '' : String(dw))}
              placeholder="—"
              placeholderTextColor="rgba(255,255,255,0.3)"
              onFocus={() => {
                setWeightText(dw === 0 ? '' : String(dw));
                setIsWeightFocused(true);
                weightChangedRef.current = false;
              }}
              onChangeText={(text) => {
                setWeightText(text);
                weightChangedRef.current = true;
                if (__DEV__) console.log('[SetRow] weight onChangeText ex=%d set=%d completedAt=%d text="%s"', exerciseIndex, setIndex, set.completedAt, text);
              }}
              onEndEditing={(e) => {
                if (weightChangedRef.current) {
                  if (__DEV__) console.log('[SetRow] weight onEndEditing — WILL SUBMIT ex=%d set=%d completedAt=%d text="%s"', exerciseIndex, setIndex, set.completedAt, e.nativeEvent.text);
                  handleWeightSubmit(e.nativeEvent.text);
                } else {
                  if (__DEV__) console.log('[SetRow] weight onEndEditing — SKIPPED (unchanged) ex=%d set=%d completedAt=%d', exerciseIndex, setIndex, set.completedAt);
                }
                setIsWeightFocused(false);
              }}
              selectTextOnFocus
            />
          </View>
        </Pressable>

        {/* Reps input — native TextInput */}
        <Pressable onPress={handleOpenRepsNumpad} style={{ width: 72 }}>
          <View className={`rounded-lg items-center justify-center border border-border-default ${inputBgClass}`} style={{ height: 56 }}>
            <TextInput
              ref={repsInputRef}
              className="font-mono-medium text-text-primary text-center"
              style={{ fontSize: 28, fontVariant: ['tabular-nums'], padding: 0, minWidth: 40 }}
              keyboardType="number-pad"
              returnKeyType="done"
              value={isRepsFocused ? repsText : (set.reps === 0 ? '' : String(set.reps))}
              placeholder="—"
              placeholderTextColor="rgba(255,255,255,0.3)"
              onFocus={() => {
                setRepsText(set.reps === 0 ? '' : String(set.reps));
                setIsRepsFocused(true);
                repsChangedRef.current = false;
              }}
              onChangeText={(text) => {
                setRepsText(text);
                repsChangedRef.current = true;
                if (__DEV__) console.log('[SetRow] reps onChangeText ex=%d set=%d completedAt=%d text="%s"', exerciseIndex, setIndex, set.completedAt, text);
              }}
              onEndEditing={(e) => {
                if (repsChangedRef.current) {
                  if (__DEV__) console.log('[SetRow] reps onEndEditing — WILL SUBMIT ex=%d set=%d completedAt=%d text="%s"', exerciseIndex, setIndex, set.completedAt, e.nativeEvent.text);
                  handleRepsSubmit(e.nativeEvent.text);
                } else {
                  if (__DEV__) console.log('[SetRow] reps onEndEditing — SKIPPED (unchanged) ex=%d set=%d completedAt=%d', exerciseIndex, setIndex, set.completedAt);
                }
                setIsRepsFocused(false);
              }}
              selectTextOnFocus
            />
          </View>
        </Pressable>

        {/* Copy */}
        <Pressable onPress={() => onCopy(setIndex)} className="w-[32px] h-[32px] items-center justify-center">
          <Text className="text-text-tertiary text-sm">⧉</Text>
        </Pressable>

        {/* Complete circle */}
        <Pressable
          onPress={handleComplete}
          disabled={!isCompleted && set.reps <= 0}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <Animated.View style={completeAnimStyle}>
            <CheckmarkBurst completed={isCompleted} size={52} />
          </Animated.View>
        </Pressable>
      </View>

      {/* Set type popover */}
      {popoverVisible && (
        <Modal transparent animationType="none" onRequestClose={() => setPopoverVisible(false)}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setPopoverVisible(false)}>
            <View
              style={{
                position: 'absolute', left: badgeLayout.x, top: badgeLayout.y,
                backgroundColor: '#2A2A2A', borderRadius: 12, paddingVertical: 6, minWidth: 170,
                elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.45, shadowRadius: 10,
                borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              {TYPE_OPTIONS.map((opt) => (
                <Pressable key={opt.type} onPress={() => handleSelectType(opt.type)} className="flex-row items-center px-sm py-xs" style={{ gap: 10 }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: `${opt.color}22` }}>
                    <Text style={{ color: opt.color, fontSize: 13, fontWeight: '600' }}>{opt.letter}</Text>
                  </View>
                  <Text className="text-sm font-sans text-text-secondary flex-1">{opt.name}</Text>
                  {setType === opt.type ? <Text style={{ color: '#D4F53C', fontSize: 10 }}>●</Text> : null}
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      )}
    </ReanimatedSwipeable>
  );
});
