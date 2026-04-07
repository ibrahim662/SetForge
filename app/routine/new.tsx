import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import RoutineEditorScreen from '@/features/routine/screens/RoutineEditorScreen';

export default function NewRoutineRoute() {
  return (
    <ErrorBoundary>
      <RoutineEditorScreen />
    </ErrorBoundary>
  );
}
