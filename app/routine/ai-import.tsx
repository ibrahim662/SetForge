import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import AIImportScreen from '@/features/routine/screens/AIImportScreen';

export default function AIImportRoute() {
  return (
    <ErrorBoundary>
      <AIImportScreen />
    </ErrorBoundary>
  );
}
