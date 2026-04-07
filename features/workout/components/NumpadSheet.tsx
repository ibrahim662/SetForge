import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';

// ─── Types ────────────────────────────────────────────────────────
export interface NumpadConfig {
  title: string;
  value: string;
  isDecimal: boolean;
  onConfirm: (value: string) => void;
}

interface NumpadSheetProps {
  bottomSheetRef: React.RefObject<BottomSheetModal | null>;
  config: NumpadConfig | null;
}

// ─── Key Button ───────────────────────────────────────────────────
function Key({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="flex-1 items-center justify-center bg-bg-tertiary rounded-xl"
      style={{ height: 60, opacity: disabled ? 0.25 : 1 }}
    >
      <Text className="text-2xl font-mono-medium text-text-primary">{label}</Text>
    </Pressable>
  );
}

// ─── Numpad Sheet ─────────────────────────────────────────────────
export const NumpadSheet = React.memo(function NumpadSheet({
  bottomSheetRef,
  config,
}: NumpadSheetProps) {
  const snapPoints = useMemo(() => ['65%'], []);
  const [inputValue, setInputValue] = useState(config?.value ?? '');

  // Reset value each time config changes (i.e. each time the sheet is opened)
  useEffect(() => {
    if (config != null) setInputValue(config.value);
  }, [config]);

  const append = useCallback((char: string) => {
    setInputValue((prev) => {
      if (char === '.' && prev.includes('.')) return prev;
      if (char !== '.' && prev === '0') return char;
      if (prev.length >= 6) return prev; // max 6 chars
      return prev + char;
    });
  }, []);

  const backspace = useCallback(() => {
    setInputValue((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  }, []);

  const handleConfirm = useCallback(() => {
    config?.onConfirm(inputValue === '' ? '0' : inputValue);
    bottomSheetRef.current?.dismiss();
  }, [config, inputValue, bottomSheetRef]);

  const handleDismiss = useCallback(() => {
    bottomSheetRef.current?.dismiss();
  }, [bottomSheetRef]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleDismiss} />,
    [handleDismiss],
  );

  const isDecimal = config?.isDecimal ?? false;

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: '#1A1A1A' }}
      handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
    >
      <BottomSheetView className="flex-1 px-lg pt-sm pb-lg">
        {/* Title */}
        {config?.title ? (
          <Text className="text-sm text-text-tertiary text-center mb-xs font-sans">
            {config.title}
          </Text>
        ) : null}

        {/* Current value display */}
        <Text
          className="text-center font-mono-medium text-text-primary mb-md"
          style={{ fontSize: 44, fontVariant: ['tabular-nums'] }}
        >
          {inputValue === '' ? '0' : inputValue}
        </Text>

        {/* Row 1 */}
        <View className="flex-row gap-sm mb-sm">
          <Key label="1" onPress={() => append('1')} />
          <Key label="2" onPress={() => append('2')} />
          <Key label="3" onPress={() => append('3')} />
        </View>
        {/* Row 2 */}
        <View className="flex-row gap-sm mb-sm">
          <Key label="4" onPress={() => append('4')} />
          <Key label="5" onPress={() => append('5')} />
          <Key label="6" onPress={() => append('6')} />
        </View>
        {/* Row 3 */}
        <View className="flex-row gap-sm mb-sm">
          <Key label="7" onPress={() => append('7')} />
          <Key label="8" onPress={() => append('8')} />
          <Key label="9" onPress={() => append('9')} />
        </View>
        {/* Row 4 */}
        <View className="flex-row gap-sm mb-md">
          <Key label="." onPress={() => append('.')} disabled={!isDecimal} />
          <Key label="0" onPress={() => append('0')} />
          <Key label="⌫" onPress={backspace} />
        </View>

        {/* Confirm */}
        <Pressable
          onPress={handleConfirm}
          className="bg-accent rounded-2xl items-center justify-center"
          style={{ height: 56 }}
        >
          <Text className="text-lg font-sans-bold" style={{ color: '#0F0F0F' }}>
            Confirm
          </Text>
        </Pressable>
      </BottomSheetView>
    </BottomSheetModal>
  );
});
