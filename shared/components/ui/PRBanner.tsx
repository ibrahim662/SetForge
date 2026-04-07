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
  runOnJS,
} from 'react-native-reanimated';

interface PRBannerProps {
  /** Set to true to trigger the celebration. */
  visible: boolean;
  exerciseName?: string;
  /** Called when animation completes and banner should be hidden. */
  onDismiss: () => void;
}

/**
 * Full-width PR celebration banner that slides in from top,
 * holds for 2.5s, then slides out. Gold/accent themed.
 *
 * Pattern from Strong app: brief, rewarding but not blocking.
 * The banner auto-dismisses — no user action needed.
 */
function PRBannerInner({ visible, exerciseName, onDismiss }: PRBannerProps) {
  const translateY = useSharedValue(-100);
  const opacity = useSharedValue(0);
  const iconScale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Slide in with spring
      translateY.value = withSpring(0, { damping: 18, stiffness: 200 });
      opacity.value = withTiming(1, { duration: 200 });
      // Trophy pop
      iconScale.value = withDelay(
        200,
        withSequence(
          withSpring(1.3, { damping: 6, stiffness: 400 }),
          withSpring(1, { damping: 10, stiffness: 300 }),
        ),
      );
      // Auto-dismiss after 2.5s
      translateY.value = withDelay(
        2500,
        withTiming(-100, { duration: 300, easing: Easing.in(Easing.cubic) }),
      );
      opacity.value = withDelay(
        2500,
        withTiming(0, { duration: 300 }, () => {
          runOnJS(onDismiss)();
        }),
      );
    } else {
      translateY.value = -100;
      opacity.value = 0;
      iconScale.value = 0;
    }
  }, [visible, translateY, opacity, iconScale, onDismiss]);

  const bannerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        bannerStyle,
        {
          position: 'absolute',
          top: 0,
          left: 16,
          right: 16,
          zIndex: 100,
          backgroundColor: 'rgba(212,245,60,0.15)',
          borderWidth: 1,
          borderColor: 'rgba(212,245,60,0.3)',
          borderRadius: 16,
          paddingVertical: 14,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        },
      ]}
    >
      <Animated.View style={iconStyle}>
        <Text style={{ fontSize: 24 }}>🏆</Text>
      </Animated.View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#D4F53C', fontSize: 13, fontFamily: 'DM_Sans_700Bold', letterSpacing: 1 }}>
          NEW PERSONAL RECORD
        </Text>
        {exerciseName ? (
          <Text style={{ color: '#F5F5F0', fontSize: 15, fontFamily: 'DM_Sans_500Medium', marginTop: 2 }}>
            {exerciseName}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

export const PRBanner = React.memo(PRBannerInner);
