import { useState, useCallback } from 'react';
import type { AsyncState } from '@/shared/types';

export function useAsyncState<T>() {
  const [state, setState] = useState<AsyncState<T>>({ status: 'idle' });

  const execute = useCallback(async (fn: () => Promise<T>) => {
    setState({ status: 'loading' });
    try {
      const data = await fn();
      setState({ status: 'success', data });
      return data;
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
      return undefined;
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle' });
  }, []);

  return { state, execute, reset };
}
