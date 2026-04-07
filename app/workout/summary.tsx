import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import SummaryScreen from '@/features/workout/screens/SummaryScreen';

export default function SummaryRoute() {
  return (
    <ErrorBoundary>
      <SummaryScreen />
    </ErrorBoundary>
  );
}
