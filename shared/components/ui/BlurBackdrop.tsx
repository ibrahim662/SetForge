import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  Extrapolation,
  runOnJS,
} from 'react-native-reanimated';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';

interface BlurBackdropProps extends BottomSheetBackdropProps {
  onPress: () => void;
}

/**
 * Cross-platform blur backdrop for all bottom sheets.
 *
 * - iOS: native hardware BlurView — frosted glass.
 * - Android SDK 31+ (API 31+): BlurView with blurTarget referencing the root
 *   BlurTargetView — real backdrop blur via the dimezis library.
 *   On SDK < 31, dimezisBlurViewSdk31Plus falls back to a semi-transparent view
 *   (expo-blur 'none' method still renders a dark tinted overlay).
 * - Fallback (no context): plain dark overlay.
 */
export function BlurBackdrop({ animatedIndex, style, onPress }: BlurBackdropProps) {
  const [touchable, setTouchable] = useState(false);

  useAnimatedReaction(
    () => animatedIndex.value >= 0,
    (isOpen) => {
      runOnJS(setTouchable)(isOpen);
    },
  );

  const opacityStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.value, [-1, 0], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View
      pointerEvents={touchable ? 'auto' : 'none'}
      style={[style, opacityStyle]}
    >
      {Platform.OS === 'ios' ? (
        // iOS — hardware native blur.
        <BlurView
          intensity={25}
          tint="dark"
          style={StyleSheet.absoluteFillObject}
        />
      ) : (
        // Android: stable fallback. BlurTarget + portal windows can crash RenderThread.
        <View style={[StyleSheet.absoluteFillObject, styles.overlay]} />
      )}
      <Pressable style={StyleSheet.absoluteFillObject} onPress={onPress} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});


