import { Stack } from 'expo-router';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import ActiveWorkoutScreen from '@/features/workout/screens/ActiveWorkoutScreen';

export default function ActiveWorkoutRoute() {
  return (
    <ErrorBoundary>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <BottomSheetModalProvider>
        <ActiveWorkoutScreen />
      </BottomSheetModalProvider>
    </ErrorBoundary>
  );
}
