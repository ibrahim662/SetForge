import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

// ─── Constants ──────────────────────────────────────────────────────────────
const VISIBLE_DURATION = 1800; // ms the splash stays fully visible
const FADE_OUT_DURATION = 450;
const TOTAL_DURATION = VISIBLE_DURATION + FADE_OUT_DURATION;

// setforge-splash.png: 1092×960 → aspect ratio ≈ 1.1375
const SPLASH_IMG_WIDTH = 220;
const SPLASH_IMG_HEIGHT = Math.round(SPLASH_IMG_WIDTH / (1092 / 960)); // ≈ 193

// ─── Component ──────────────────────────────────────────────────────────────
interface AppSplashProps {
  onDone: () => void;
}

export function AppSplash({ onDone }: AppSplashProps) {
  const containerOpacity = useSharedValue(1);
  const imageOpacity = useSharedValue(0);
  const imageScale = useSharedValue(0.82);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(18);

  useEffect(() => {
    // Logo: punches in — sharp scale + fade
    imageOpacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) });
    imageScale.value = withTiming(1, { duration: 380, easing: Easing.out(Easing.back(1.15)) });

    // Wordmark: slides up and locks
    textOpacity.value = withDelay(260, withTiming(1, { duration: 300 }));
    textTranslateY.value = withDelay(
      260,
      withTiming(0, { duration: 320, easing: Easing.out(Easing.exp) })
    );

    // Fade out the entire screen after VISIBLE_DURATION, then trigger onDone
    containerOpacity.value = withDelay(
      VISIBLE_DURATION,
      withTiming(0, { duration: FADE_OUT_DURATION }, (finished) => {
        'worklet';
        if (finished) runOnJS(onDone)();
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const imageStyle = useAnimatedStyle(() => ({
    opacity: imageOpacity.value,
    transform: [{ scale: imageScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <Animated.View style={imageStyle}>
        <Image
          source={require('@/assets/images/setforge-splash.png')}
          style={{ width: SPLASH_IMG_WIDTH, height: SPLASH_IMG_HEIGHT }}
          contentFit="contain"
        />
      </Animated.View>
      <Animated.View style={[styles.textWrapper, textStyle]}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Text style={[styles.brandText, { color: '#D4F53C' }]} allowFontScaling={false}>
            SET
          </Text>
          <Text style={[styles.brandText, { color: '#FFFFFF' }]} allowFontScaling={false}>
            FORGE
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────
// Static values intentional: splash always renders on the branded dark background
// (#09090F matches app.json splash backgroundColor)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    marginTop: 20,
    alignItems: 'center',
  },
  brandText: {
    color: '#D4F53C',
    fontSize: 28,
    fontFamily: 'BarlowCondensed_700Bold',
    letterSpacing: 5,
    textTransform: 'uppercase',
  },
});
