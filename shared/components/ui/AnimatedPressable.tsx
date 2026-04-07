import React, { useCallback } from 'react';
import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

// Premium spring configs — tuned for the feel of physical objects.
// Overdamped (damping > stiffness) = luxury. Underdamped = bouncy/cheap.
const SPRING_DOWN = { damping: 20, stiffness: 300, mass: 0.8 };
const SPRING_UP = { damping: 15, stiffness: 250 };

interface AnimatedPressableProps extends PressableProps {
  /** Scale target on press. 0.95 for cards/large, 0.97 for buttons, 0.92 for icons. */
  scaleValue?: number;
  /** Additional animated or static styles. */
  style?: ViewStyle | ViewStyle[];
  className?: string;
  children: React.ReactNode;
}

/**
 * Drop-in replacement for <Pressable> that adds a satisfying spring-scale
 * press animation via Reanimated. Every interactive element in the app
 * should use this instead of raw Pressable.
 *
 * Scale guidelines (based on Whoop/Nike patterns):
 * - Cards / large surfaces: 0.97
 * - Buttons: 0.96
 * - Small icons / chips: 0.92
 * - Tab bar icons: 0.85
 */
function AnimatedPressableInner({
  scaleValue = 0.97,
  onPressIn,
  onPressOut,
  style,
  className,
  children,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressIn']>>[0]) => {
      scale.value = withSpring(scaleValue, SPRING_DOWN);
      onPressIn?.(e);
    },
    [scale, scaleValue, onPressIn],
  );

  const handlePressOut = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressOut']>>[0]) => {
      scale.value = withSpring(1, SPRING_UP);
      onPressOut?.(e);
    },
    [scale, onPressOut],
  );

  return (
    <ReanimatedPressable
      className={className}
      style={[animatedStyle, style]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...rest}
    >
      {children}
    </ReanimatedPressable>
  );
}

export const AnimatedPressable = React.memo(AnimatedPressableInner);
