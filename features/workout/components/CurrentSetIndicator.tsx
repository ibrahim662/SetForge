import React, { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';

interface CurrentSetIndicatorProps {
  exerciseName: string;
  currentSet: number;
  totalSets: number;
  visible: boolean;
}

export const CurrentSetIndicator = React.memo(function CurrentSetIndicator({
  exerciseName,
  currentSet,
  totalSets,
  visible,
}: CurrentSetIndicatorProps) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200 });
      // Fade out after 3s
      opacity.value = withDelay(3000, withTiming(0, { duration: 300 }));
    } else {
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [visible, exerciseName, currentSet, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View
      style={[animStyle, { position: 'absolute', top: 8, right: 16, zIndex: 10 }]}
      className="bg-bg-tertiary border border-border-subtle rounded-full px-md py-xs"
      pointerEvents="none"
    >
      <Text className="text-xs font-sans text-text-secondary" numberOfLines={1}>
        {exerciseName} — Set {currentSet}/{totalSets}
      </Text>
    </Animated.View>
  );
});
