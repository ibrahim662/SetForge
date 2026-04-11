import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/shared/design/theme';

const AnimatedSvg = Animated.createAnimatedComponent(Svg);

interface CheckmarkBurstProps {
  /** Whether the set is completed. Drives the animation. */
  completed: boolean;
  size?: number;
}

/**
 * The signature SetForge set-completion animation.
 *
 * On completion: checkmark scales up with overshoot, background flashes
 * tertiary → success, entire container does a satisfying "pop".
 *
 * Based on research: the "pop" comes from a fast overshoot (1.0 → 1.4)
 * followed by a critically-damped settle. This mimics the feel of
 * tapping a physical button that has spring resistance.
 */
function CheckmarkBurstInner({ completed, size = 28 }: CheckmarkBurstProps) {
  const { tokens } = useTheme();
  const checkScale = useSharedValue(completed ? 1 : 0);
  const bgProgress = useSharedValue(completed ? 1 : 0);

  useEffect(() => {
    if (completed) {
      // Checkmark: fast overshoot pop
      checkScale.value = withSequence(
        withTiming(0, { duration: 0 }),
        withSpring(1, { damping: 8, stiffness: 500, mass: 0.6 }),
      );
      // Background color transition
      bgProgress.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.quad) });
    } else {
      checkScale.value = withTiming(0, { duration: 150 });
      bgProgress.value = withTiming(0, { duration: 200 });
    }
  }, [completed, checkScale, bgProgress]);

  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      bgProgress.value,
      [0, 1],
      [tokens['bg-tertiary'], tokens.success],
    ),
    borderWidth: 1 - bgProgress.value,
    borderColor: tokens['border-default'],
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
    opacity: checkScale.value,
    position: 'absolute',
  }));
  
  const textStyle = useAnimatedStyle(() => ({
    opacity: 1 - checkScale.value,
    position: 'absolute',
  }));

  const checkColor = '#FFFFFF';

  return (
    <Animated.View
      style={[
        containerStyle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
      ]}
    >
      <Animated.View style={textStyle}>
        <Text style={{ color: tokens['text-tertiary'], fontSize: size * 0.35 }}>✓</Text>
      </Animated.View>
      <Animated.View style={checkStyle}>
        <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 16 16">
          <Path
            d="M3 8.5L6.5 12L13 4"
            stroke={checkColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

export const CheckmarkBurst = React.memo(CheckmarkBurstInner);
