import React, { useEffect } from 'react';
import { View } from 'react-native';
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

const AnimatedSvg = Animated.createAnimatedComponent(Svg);

interface CheckmarkBurstProps {
  /** Whether the set is completed. Drives the animation. */
  completed: boolean;
  /** Whether this completion is a PR. Adds celebration layer. */
  isPR?: boolean;
  size?: number;
}

/**
 * The signature SetForge set-completion animation.
 *
 * On completion: checkmark scales up with overshoot, background flashes
 * accent → success-muted, entire container does a satisfying "pop".
 * On PR: additional burst ring expands outward.
 *
 * Based on research: the "pop" comes from a fast overshoot (1.0 → 1.4)
 * followed by a critically-damped settle. This mimics the feel of
 * tapping a physical button that has spring resistance.
 */
function CheckmarkBurstInner({ completed, isPR = false, size = 28 }: CheckmarkBurstProps) {
  const checkScale = useSharedValue(completed ? 1 : 0);
  const bgProgress = useSharedValue(completed ? 1 : 0);
  const burstScale = useSharedValue(0);
  const burstOpacity = useSharedValue(0);

  useEffect(() => {
    if (completed) {
      // Checkmark: fast overshoot pop
      checkScale.value = withSequence(
        withTiming(0, { duration: 0 }),
        withSpring(1, { damping: 8, stiffness: 500, mass: 0.6 }),
      );
      // Background color transition
      bgProgress.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.quad) });

      // PR burst ring
      if (isPR) {
        burstOpacity.value = withSequence(
          withTiming(0.8, { duration: 0 }),
          withDelay(100, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) })),
        );
        burstScale.value = withSequence(
          withTiming(0.5, { duration: 0 }),
          withDelay(100, withTiming(2.5, { duration: 500, easing: Easing.out(Easing.cubic) })),
        );
      }
    } else {
      checkScale.value = withTiming(0, { duration: 150 });
      bgProgress.value = withTiming(0, { duration: 200 });
      burstOpacity.value = 0;
      burstScale.value = 0;
    }
  }, [completed, isPR, checkScale, bgProgress, burstScale, burstOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      bgProgress.value,
      [0, 1],
      ['rgba(255,255,255,0.06)', 'rgba(74,222,128,0.2)'],
    ),
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
    opacity: checkScale.value,
  }));

  const burstStyle = useAnimatedStyle(() => ({
    position: 'absolute' as const,
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 2,
    borderColor: isPR ? '#D4F53C' : '#4ADE80',
    transform: [{ scale: burstScale.value }],
    opacity: burstOpacity.value,
  }));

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
        },
      ]}
    >
      <Animated.View style={checkStyle}>
        <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 16 16">
          <Path
            d="M3 8.5L6.5 12L13 4"
            stroke={isPR ? '#D4F53C' : '#4ADE80'}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
      {(isPR || completed) && <Animated.View style={burstStyle} />}
    </Animated.View>
  );
}

export const CheckmarkBurst = React.memo(CheckmarkBurstInner);
