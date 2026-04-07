import { z } from 'zod';
import { generateId } from '@/shared/utils/generateId';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import { RoutineTemplateSchema } from '@/shared/types/schemas';
import type { RoutineTemplate } from '@/shared/types';
import type { RoutineRepository } from './RoutineRepository';

export class MmkvRoutineRepository implements RoutineRepository {
  async getRoutines(): Promise<RoutineTemplate[]> {
    const raw = storage.getString(STORAGE_KEYS.ROUTINES);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return z.array(RoutineTemplateSchema).parse(parsed) as RoutineTemplate[];
    } catch {
      return [];
    }
  }

  async getRoutineById(id: string): Promise<RoutineTemplate | null> {
    const routines = await this.getRoutines();
    return routines.find((r) => r.id === id) ?? null;
  }

  async saveRoutine(routine: RoutineTemplate): Promise<void> {
    const routines = await this.getRoutines();
    const idx = routines.findIndex((r) => r.id === routine.id);
    if (idx >= 0) {
      routines[idx] = routine;
    } else {
      routines.push(routine);
    }
    storage.set(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
  }

  async deleteRoutine(id: string): Promise<void> {
    const routines = await this.getRoutines();
    const filtered = routines.filter((r) => r.id !== id);
    storage.set(STORAGE_KEYS.ROUTINES, JSON.stringify(filtered));
  }

  async duplicateRoutine(id: string): Promise<RoutineTemplate | null> {
    const routine = await this.getRoutineById(id);
    if (!routine) return null;

    const now = Date.now();
    const newRoutine: RoutineTemplate = {
      ...routine,
      id: generateId(),
      name: `${routine.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
      days: routine.days.map((day) => ({
        ...day,
        id: generateId(),
        routineId: '',
        exercises: day.exercises.map((ex) => ({
          ...ex,
          id: generateId(),
        })),
      })),
    };
    newRoutine.days = newRoutine.days.map((d) => ({
      ...d,
      routineId: newRoutine.id,
    }));

    await this.saveRoutine(newRoutine);
    return newRoutine;
  }
}
