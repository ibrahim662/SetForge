import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import RoutineEditorScreen from '@/features/routine/screens/RoutineEditorScreen';

export default function EditRoutineRoute() {
  return (
    <ErrorBoundary>
      <RoutineEditorScreen />
    </ErrorBoundary>
  );
}
