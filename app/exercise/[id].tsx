import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import ExerciseDetailScreen from '@/features/library/screens/ExerciseDetailScreen';

export default function ExerciseDetailRoute() {
  return (
    <ErrorBoundary>
      <ExerciseDetailScreen />
    </ErrorBoundary>
  );
}
