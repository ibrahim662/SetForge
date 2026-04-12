import { useState, useCallback, useEffect } from 'react';
import { generateId } from '@/shared/utils/generateId';
import { useBodyRepository } from '@/shared/context/RepositoryContext';
import { toISODate } from '@/shared/utils/formatDate';
import { useAppDataEventsStore } from '@/shared/hooks/useAppDataEvents';
import type { BodyWeightEntry, AsyncState } from '@/shared/types';

export function useBodyWeight() {
  const repo = useBodyRepository();
  const clearTick = useAppDataEventsStore((s) => s.clearTick);
  const [state, setState] = useState<AsyncState<BodyWeightEntry[]>>({
    status: 'idle',
  });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const entries = await repo.getEntries();
      setState({ status: 'success', data: entries });
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }, [repo]);

  useEffect(() => {
    if (clearTick === 0) return;
    setState({ status: 'success', data: [] });
  }, [clearTick]);

  const logWeight = useCallback(
    async (weightKg: number) => {
      const entry: BodyWeightEntry = {
        id: generateId(),
        weightKg,
        date: toISODate(new Date()),
      };
      await repo.saveEntry(entry);
      await load();
    },
    [repo, load],
  );

  const deleteEntry = useCallback(
    async (id: string) => {
      await repo.deleteEntry(id);
      await load();
    },
    [repo, load],
  );

  const getWeekTrend = useCallback((): number | null => {
    if (state.status !== 'success' || state.data.length < 2) return null;
    const recent = state.data.slice(0, 7);
    if (recent.length < 2) return null;
    const latest = recent[0].weightKg;
    const oldest = recent[recent.length - 1].weightKg;
    return Number((latest - oldest).toFixed(1));
  }, [state]);

  const getSevenDayAvg = useCallback((): number | null => {
    if (state.status !== 'success' || state.data.length === 0) return null;
    const recent = state.data.slice(0, 7);
    const sum = recent.reduce((acc, e) => acc + e.weightKg, 0);
    return Number((sum / recent.length).toFixed(1));
  }, [state]);

  return {
    state,
    load,
    logWeight,
    deleteEntry,
    getWeekTrend,
    getSevenDayAvg,
  };
}
