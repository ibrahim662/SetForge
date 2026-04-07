import React, { useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { ProgressRing } from '@/shared/components/ui/ProgressRing';
import { useRestTimer } from '@/features/workout/hooks/useRestTimer';
import { formatDuration } from '@/shared/utils/formatDuration';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface FloatingRestPillProps {
  onPress: () => void;
  bottomInset: number;
}

export const FloatingRestPill = React.memo(function FloatingRestPill({
  onPress,
  bottomInset,
}: FloatingRestPillProps) {
  const timer = useRestTimer();
  const progressSV = useSharedValue(timer.progress);
  const pulseScale = useSharedValue(1);
  const enterY = useSharedValue(80);

  // Entrance animation
  useEffect(() => {
    enterY.value = withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) });
  }, [enterY]);

  // Gentle pulse when timer is active
  useEffect(() => {
    if (timer.isActive) {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 200 });
    }
  }, [timer.isActive, pulseScale]);

  useEffect(() => {
    progressSV.value = withTiming(timer.progress, {
      duration: 300,
      easing: Easing.out(Easing.quad),
    });
  }, [timer.progress, progressSV]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: enterY.value },
      { scale: pulseScale.value },
    ],
  }));

  if (!timer.isActive && timer.remainingSeconds <= 0) return null;

  const isComplete = !timer.isActive && timer.totalSeconds > 0;

  return (
    <View
      style={{
        position: 'absolute',
        bottom: bottomInset + 16,
        left: 0,
        right: 0,
        alignItems: 'center',
        pointerEvents: 'box-none',
      }}
    >
      <AnimatedPressable
        onPress={onPress}
        style={pillStyle}
      >
      <View
        style={{
          width: 240,
          height: 64,
          backgroundColor: '#1A1A1A',
          borderWidth: 1,
          borderColor: isComplete ? 'rgba(74,222,128,0.3)' : 'rgba(212,245,60,0.15)',
          borderRadius: 32,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          shadowColor: isComplete ? '#4ADE80' : '#D4F53C',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        {/* Ring */}
        <ProgressRing
          progress={progressSV}
          size={32}
          strokeWidth={3}
          color={isComplete ? '#4ADE80' : '#D4F53C'}
        />

        {/* Countdown */}
        <Text
          className="flex-1 text-center font-mono-medium text-lg"
          style={{ fontVariant: ['tabular-nums'], color: isComplete ? '#4ADE80' : '#F5F5F0' }}
        >
          {formatDuration(timer.remainingSeconds)}
        </Text>

        {/* +30s */}
        {!isComplete ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              timer.adjustTime(30);
            }}
            className="bg-bg-tertiary rounded-full px-sm py-xs mr-xs"
          >
            <Text className="text-text-secondary text-xs font-sans-medium">+30s</Text>
          </Pressable>
        ) : null}

        {/* Cancel */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            timer.skip();
          }}
          className="w-[28px] h-[28px] items-center justify-center"
        >
          <Text className="text-text-tertiary text-sm">✕</Text>
        </Pressable>
      </View>
      </AnimatedPressable>
    </View>
  );
});
