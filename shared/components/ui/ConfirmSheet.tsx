import React, { useRef, useCallback, useImperativeHandle, useState, useEffect } from 'react';
import { View, Text, BackHandler, Platform } from 'react-native';
import { BottomSheetModal, BottomSheetView, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/shared/components/ui/Button';
import { sheetVars } from '@/shared/design/theme';
import { BlurBackdrop } from '@/shared/components/ui/BlurBackdrop';

export interface ConfirmSheetHandle {
  open: () => void;
}

interface ConfirmSheetProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
  variant?: 'danger' | 'primary';
}

const ConfirmSheetInner = React.forwardRef<ConfirmSheetHandle, ConfirmSheetProps>(
  function ConfirmSheet({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel, variant = 'danger' }, ref) {
    const sheetRef = useRef<BottomSheetModal>(null);
    const insets = useSafeAreaInsets();
    const [isOpen, setIsOpen] = useState(false);

    useImperativeHandle(ref, () => ({
      open: () => {
        setIsOpen(true);
        sheetRef.current?.present();
      },
    }), []);

    const handleDismiss = useCallback(() => {
      setIsOpen(false);
      sheetRef.current?.dismiss();
      onCancel?.();
    }, [onCancel]);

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
      (props: BottomSheetBackdropProps) => (
        <BlurBackdrop {...props} onPress={handleDismiss} />
      ),
      [handleDismiss],
    );

    return (
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        enablePanDownToClose
        onChange={handleSheetChange}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: '#1A1A1A' }}
        handleIndicatorStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
      >
        <BottomSheetView
          style={[sheetVars, { paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 24) }]}
        >
          <Text className="text-xl font-sans-bold text-text-primary text-center mb-sm">
            {title}
          </Text>
          <Text className="text-base font-sans text-text-secondary text-center mb-xl">
            {message}
          </Text>

          <View className="gap-sm">
            <Button
              title={confirmLabel}
              variant={variant}
              size="lg"
              onPress={() => {
                sheetRef.current?.dismiss();
                onConfirm();
              }}
            />
            <Button
              title={cancelLabel}
              variant="secondary"
              size="lg"
              onPress={() => sheetRef.current?.dismiss()}
            />
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

export const ConfirmSheet = React.memo(ConfirmSheetInner);


