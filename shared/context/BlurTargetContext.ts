import { createContext, useContext } from 'react';
import { View } from 'react-native';

/**
 * Provides the `BlurTargetView` ref to backdrop components nested inside bottom sheets.
 * React portals preserve context, so this works even when the backdrop renders in the
 * BottomSheetModalProvider portal.
 *
 * Usage:
 *   1. In your screen, create `const blurTargetRef = useRef<View | null>(null)`.
 *   2. Wrap your screen content with:
 *      `<BlurTargetContext.Provider value={blurTargetRef}>`
 *   3. Wrap the VISUAL content (what should be blurred) with:
 *      `<BlurTargetView ref={blurTargetRef} style={{ flex: 1 }}>`
 *   4. Bottom sheet backdrop components call `useBlurTarget()` to get the ref.
 */
export const BlurTargetContext = createContext<React.RefObject<View | null> | null>(null);

export function useBlurTarget(): React.RefObject<View | null> | null {
  return useContext(BlurTargetContext);
}
