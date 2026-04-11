import {
  useAnimatedKeyboard,
  useAnimatedStyle,
  useSharedValue,
  useAnimatedReaction,
  KeyboardState,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Keyboard-avoidance style that is safe across screen transitions.
 *
 * Problem: `useAnimatedKeyboard` is a global singleton. A freshly mounted screen
 * briefly sees the stale non-zero height from the previous screen's keyboard
 * animating away, producing phantom bottom padding.
 *
 * Solution: `shownOnThisMount` is a per-instance SharedValue that starts `false`.
 * A `useDerivedValue` worklet watches `keyboard.state` on the UI thread and flips
 * it to `true` the first time this screen's instance sees OPENING or OPEN.
 * No JS-thread listener is needed — everything runs in the worklet and is
 * completely race-free.
 */
export function useKeyboardAvoidance() {
  const keyboard = useAnimatedKeyboard({ isStatusBarTranslucentAndroid: true });
  const insets = useSafeAreaInsets();
  // Starts false on every new component mount — resets automatically.
  const shownOnThisMount = useSharedValue(false);

  // UI-thread only: flip shownOnThisMount the first time keyboard is OPENING/OPEN.
  useAnimatedReaction(
    () => keyboard.state.value,
    (state) => {
      if (state === KeyboardState.OPENING || state === KeyboardState.OPEN) {
        shownOnThisMount.value = true;
      }
    },
  );

  const keyboardAvoidStyle = useAnimatedStyle(() => ({
    paddingBottom:
      shownOnThisMount.value &&
      (keyboard.state.value === KeyboardState.OPEN ||
        keyboard.state.value === KeyboardState.OPENING)
        ? keyboard.height.value + insets.bottom
        : 0,
  }));

  return keyboardAvoidStyle;
}
