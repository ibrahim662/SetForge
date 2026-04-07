import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

export function useAppState(
  onChange: (state: AppStateStatus) => void,
): AppStateStatus {
  const currentState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      currentState.current = nextState;
      onChange(nextState);
    });

    return () => sub.remove();
  }, [onChange]);

  return currentState.current;
}
