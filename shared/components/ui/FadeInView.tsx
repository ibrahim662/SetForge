import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

interface FadeInViewProps {
  /** Delay in ms before this item starts animating. Use index * staggerMs. */
  delay?: number;
  /** Duration of the fade+slide. */
  duration?: number;
  /** How far to slide up from (in px). */
  slideFrom?: number;
  children: React.ReactNode;
  className?: string;
}

/**
 * Wraps children in a fade-in + slide-up entrance animation.
 * Use for list items, cards, sections that should stagger on mount.
 *
 * Pattern: parent maps items with `delay={index * 60}` for a
 * cascading waterfall entrance (like Hevy/Strong session lists).
 */
function FadeInViewInner({
  delay = 0,
  duration = 400,
  slideFrom = 18,
  children,
  className,
}: FadeInViewProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(slideFrom);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.out(Easing.cubic) }),
    );
    translateY.value = withDelay(
      delay,
      withTiming(0, { duration, easing: Easing.out(Easing.cubic) }),
    );
  }, [delay, duration, slideFrom, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View className={className} style={style}>
      {children}
    </Animated.View>
  );
}

export const FadeInView = React.memo(FadeInViewInner);
