import React from 'react';
import {
  StyleSheet,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { BlurView } from 'expo-blur';

export interface NativeBlurViewProps {
  /** expo-blur intensity (both platforms). Default: 25. */
  intensity?: number;
  /** expo-blur tint. Default: 'dark'. */
  tint?: 'light' | 'dark' | 'default';
  /** Unused — kept for API compat with previous native implementation. */
  blurRadius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * Cross-platform blur view backed by expo-blur.
 *
 * - **iOS**: Hardware frosted glass via BlurView.
 * - **Android SDK 31+ (API 31)**: BlurView with blurTarget from BlurTargetContext
 *   + blurMethod="dimezisBlurViewSdk31Plus" — real backdrop blur for in-window
 *   surfaces (Toast backgrounds, cards, etc.).
 * - **Android < SDK 31**: Graceful fallback to semi-transparent dark tint
 *   (dimezisBlurViewSdk31Plus falls back to 'none', which renders rgba overlay).
 * - **No context**: expo-blur renders a semi-transparent fallback.
 */
export function NativeBlurView({
  intensity = 25,
  tint = 'dark',
  style,
  children,
}: NativeBlurViewProps) {
  return (
    <BlurView intensity={intensity} tint={tint} style={style}>
      {children}
    </BlurView>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _styles = StyleSheet.create({
  fallback: { backgroundColor: 'rgba(0,0,0,0.6)' },
});

