import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View, Text, Pressable, BackHandler, Platform } from 'react-native';
import { BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { ProgressRing } from '@/shared/components/ui/ProgressRing';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { sheetVars } from '@/shared/design/theme';
import { formatDuration } from '@/shared/utils/formatDuration';

const PRESETS = [60, 90, 120, 180] as const;

// ─── Adjust Button (−10 / +10) ─────────────────────────────────────
function AdjustButton({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="w-[56px] h-[56px] rounded-2xl bg-bg-tertiary items-center justify-center">
      <Text className="text-lg text-text-secondary">{icon}</Text>
      <Text className="text-[10px] font-sans text-text-tertiary">{label}</Text>
    </Pressable>
  );
}

// ─── Rest Timer Sheet ──────────────────────────────────────────────
export interface RestTimerSheetHandle {
  open: () => void;
}

const RestTimerSheetInner = React.forwardRef<RestTimerSheetHandle, {}>(function RestTimerSheet(_, ref) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const timer = useRestTimer();
  const hapticEnabled = useSettingsStore((s) => s.hapticEnabled);
  const progressSV = useSharedValue(timer.progress);
  const [isOpen, setIsOpen] = useState(false);
  const isComplete = !timer.isActive && timer.totalSeconds > 0;

  useImperativeHandle(ref, () => ({
    open: () => {
      setIsOpen(true);
      sheetRef.current?.present();
    },
  }), []);

  useEffect(() => {
    progressSV.value = withTiming(timer.progress, { duration: 300, easing: Easing.out(Easing.quad) });
  }, [timer.progress, progressSV]);

  const handleSkip = useCallback(() => {
    timer.skip();
    setIsOpen(false);
    sheetRef.current?.dismiss();
  }, [timer]);

  const handleCollapse = useCallback(() => {
    setIsOpen(false);
    sheetRef.current?.dismiss();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleCollapse();
      return true;
    });
    return () => sub.remove();
  }, [isOpen, handleCollapse]);

  const handlePreset = useCallback(
    (seconds: number) => { void timer.start(seconds, timer.triggerExerciseName || 'Rest'); },
    [timer],
  );

  const handleSheetChange = useCallback(
    (index: number) => {
      setIsOpen(index >= 0);
      if (index >= 0 && hapticEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    [hapticEnabled],
  );

  const renderHandle = useCallback(
    () => (
      <Pressable onPress={handleCollapse} style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 8 }} hitSlop={{ top: 16, bottom: 16 }}>
        <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)' }} />
      </Pressable>
    ),
    [handleCollapse],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleCollapse} />,
    [handleCollapse],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      handleComponent={renderHandle}
      backgroundStyle={{ backgroundColor: '#1A1A1A' }}
      onChange={handleSheetChange}
    >
      <BottomSheetView style={[sheetVars, { alignItems: 'center', paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 24) }]}>
        {/* Header */}
        <View className="flex-row items-center justify-between w-full mb-md">
          <Text className="text-lg font-sans-bold text-text-primary">{t('restTimer.title')}</Text>
          <Pressable onPress={handleSkip} className="w-[44px] h-[44px] items-center justify-center">
            <Text className="text-lg text-text-secondary">✕</Text>
          </Pressable>
        </View>

        {timer.triggerExerciseName ? (
          <Text className="text-sm font-sans text-text-secondary mb-md">{timer.triggerExerciseName}</Text>
        ) : null}

        {/* Center: −10 | Ring | +10 */}
        <View className="flex-row items-center gap-lg mb-lg">
          <AdjustButton icon="−" label="10s" onPress={() => timer.adjustTime(-10)} />
          <View className="items-center justify-center">
            <ProgressRing progress={progressSV} size={144} strokeWidth={5} color={isComplete ? '#4ADE80' : '#D4F53C'} />
            <View style={{ position: 'absolute' }} className="items-center">
              <Text className="text-4xl font-mono-medium" style={{ color: isComplete ? '#4ADE80' : '#F5F5F0', fontVariant: ['tabular-nums'] }}>
                {formatDuration(timer.remainingSeconds)}
              </Text>
            </View>
          </View>
          <AdjustButton icon="+" label="10s" onPress={() => timer.adjustTime(10)} />
        </View>

        {isComplete ? (
          <Text className="text-sm font-sans-medium text-center mb-md" style={{ color: '#4ADE80' }}>Done!</Text>
        ) : null}

        {/* Presets */}
        <View className="flex-row gap-sm mb-lg">
          {PRESETS.map((s) => {
            const sel = timer.totalSeconds === s;
            return (
              <Pressable key={s} onPress={() => handlePreset(s)}
                className={`px-lg py-sm rounded-xl min-h-[44px] items-center justify-center ${sel ? 'bg-accent' : 'bg-bg-tertiary'}`}
              >
                <Text className="text-sm font-sans-medium" style={{ color: sel ? '#0F0F0F' : '#8A8A8A' }}>{s}s</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Skip */}
        <Pressable onPress={handleSkip} className="bg-bg-tertiary rounded-2xl px-xl py-md items-center w-full">
          <Text className="text-base font-sans-bold text-text-primary">{t('restTimer.skip')}</Text>
        </Pressable>
      </BottomSheetView>
    </BottomSheetModal>
  );
});

export const RestTimerSheet = React.memo(RestTimerSheetInner);
