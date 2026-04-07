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
 * - iOS: standalone BlurView (works natively, even inside portals/sheets).
 * - Android: dark semi-transparent overlay only.
 *   BlurView with blurTarget CANNOT blur across native window boundaries —
 *   @gorhom/bottom-sheet renders its backdrop in a portal (separate native window),
 *   so BlurTargetView in the main window is unreachable. Known issue #44165 (Mar 2026).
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
      <View style={[StyleSheet.absoluteFillObject, styles.overlay]} />
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={25}
          tint="dark"
          style={StyleSheet.absoluteFillObject}
        />
      ) : null}
      <Pressable style={StyleSheet.absoluteFillObject} onPress={onPress} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
