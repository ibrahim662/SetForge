import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Types ──────────────────────────────────────────────────────────
interface ToastAction {
  label: string;
  onPress: () => void;
  variant?: 'danger' | 'accent';
}

interface ToastData {
  id: number;
  message: string;
  actions?: ToastAction[];
  durationMs: number;
}

// ─── Global state (imperative) ──────────────────────────────────────
type ToastListener = (toast: ToastData | null) => void;
let listener: ToastListener | null = null;
let nextId = 1;
let dismissTimer: ReturnType<typeof setTimeout> | null = null;

export function showToast(
  message: string,
  options?: { actions?: ToastAction[]; durationMs?: number },
): void {
  if (dismissTimer) clearTimeout(dismissTimer);
  const toast: ToastData = {
    id: nextId++,
    message,
    actions: options?.actions,
    durationMs: options?.durationMs ?? 3000,
  };
  listener?.(toast);
  dismissTimer = setTimeout(() => {
    listener?.(null);
    dismissTimer = null;
  }, toast.durationMs);
}

export function dismissToast(): void {
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimer = null;
  }
  listener?.(null);
}

// ─── Toast Host ─────────────────────────────────────────────────────
export const ToastHost = React.memo(function ToastHost() {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastData | null>(null);
  const translateY = useSharedValue(80);
  const opacity = useSharedValue(0);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);

  useEffect(() => {
    listener = (t) => setToast(t);
    return () => { listener = null; };
  }, []);

  useEffect(() => {
    if (toast) {
      // Fix 6: haptic on toast appearance
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      // Reset pan offsets so a new toast always starts from the correct position
      panX.value = 0;
      panY.value = 0;
      translateY.value = withTiming(0, { duration: 250 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      translateY.value = withTiming(80, { duration: 200 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [toast, translateY, opacity, panX, panY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value + panY.value },
      { translateX: panX.value },
    ],
    opacity: opacity.value,
  }));

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      panX.value = e.translationX;
      panY.value = e.translationY;
    })
    .onEnd((e) => {
      const dist = Math.sqrt(e.translationX ** 2 + e.translationY ** 2);
      if (dist > 50) {
        panX.value = withTiming(e.translationX * 4, { duration: 200 });
        panY.value = withTiming(e.translationY * 4, { duration: 200 });
        opacity.value = withTiming(0, { duration: 200 }, () => {
          runOnJS(dismissToast)();
        });
      } else {
        panX.value = withSpring(0, { damping: 20, stiffness: 300 });
        panY.value = withSpring(0, { damping: 20, stiffness: 300 });
      }
    });

  if (!toast) return null;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[animatedStyle, { bottom: insets.bottom + 16 }]}
        className="absolute left-lg right-lg"
        pointerEvents="box-none"
      >
        {/* BlurView (iOS) / dark overlay (Android) */}
        <View
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          {Platform.OS === 'ios' ? (
            <BlurView
              intensity={20}
              tint="dark"
              style={StyleSheet.absoluteFillObject}
            />
          ) : (
            <View
              style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.6)' }]}
            />
          )}
          <View style={{ backgroundColor: 'rgba(26, 26, 26, 0.88)', padding: 16 }}>
            <Text className="text-sm font-sans-medium mb-sm" style={{ color: '#F5F5F0' }} numberOfLines={2}>
              {toast.message}
            </Text>
            {toast.actions && toast.actions.length > 0 ? (
              <View className="flex-row gap-sm">
                {toast.actions.map((action) => (
                  <Pressable
                    key={action.label}
                    onPress={() => {
                      action.onPress();
                      dismissToast();
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: 20,
                      alignItems: 'center',
                      backgroundColor:
                        action.variant === 'danger'
                          ? '#DC2626'
                          : action.variant === 'accent'
                          ? '#D4F53C'
                          : 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color:
                          action.variant === 'accent' ? '#0A0A0A' : '#FFFFFF',
                      }}
                    >
                      {action.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
});
