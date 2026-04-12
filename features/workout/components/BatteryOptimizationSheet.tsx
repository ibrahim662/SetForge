import React, { useCallback, useImperativeHandle, useRef } from 'react';
import { View, Text, Pressable, Linking } from 'react-native';
import { BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';
import { sheetVars } from '@/shared/design/theme';
import {
  markBatteryOptimizationPromptHandled,
  markBatteryOptimizationPromptDeferred,
} from '@/features/workout/services/workoutForegroundService';

export interface BatteryOptimizationSheetHandle {
  open: () => void;
}

const BatteryOptimizationSheetInner = React.forwardRef<BatteryOptimizationSheetHandle, {}>(function BatteryOptimizationSheet(_, ref) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();

  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.present(),
  }), []);

  const handleDismiss = useCallback(() => {
    markBatteryOptimizationPromptDeferred();
    sheetRef.current?.dismiss();
  }, []);

  const handleOpenSettings = useCallback(() => {
    markBatteryOptimizationPromptHandled();
    sheetRef.current?.dismiss();
    void Linking.openSettings();
  }, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BlurBackdrop {...props} onPress={handleDismiss} />,
    [handleDismiss],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: '#1A1A1A' }}
      handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
      onDismiss={markBatteryOptimizationPromptDeferred}
    >
      <BottomSheetView style={[sheetVars, { paddingHorizontal: 24, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 24) }]}>
        <View className="items-center mb-md">
          <Text className="text-3xl text-accent">⚡</Text>
        </View>

        <Text className="text-xl font-sans-bold text-text-primary text-center mb-sm">
          Keep SetForge running
        </Text>
        <Text className="text-sm font-sans text-text-secondary text-center mb-lg">
          For uninterrupted workout tracking and rest timer notifications, allow SetForge to run in the background. Open battery settings and set SetForge to Unrestricted.
        </Text>

        <Pressable
          onPress={handleOpenSettings}
          className="bg-accent rounded-xl px-lg py-md items-center justify-center mb-sm"
        >
          <Text className="text-sm font-sans-bold text-bg-primary">Open settings</Text>
        </Pressable>

        <Pressable onPress={handleDismiss} className="px-lg py-sm items-center justify-center">
          <Text className="text-sm font-sans-medium text-text-secondary">Maybe later</Text>
        </Pressable>
      </BottomSheetView>
    </BottomSheetModal>
  );
});

export const BatteryOptimizationSheet = React.memo(BatteryOptimizationSheetInner);
