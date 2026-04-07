import { z } from 'zod';
import { storage, STORAGE_KEYS } from '@/shared/storage/mmkv';
import { ExerciseSchema } from '@/shared/types/schemas';
import type { Exercise } from '@/shared/types';
import type { ExerciseRepository } from './ExerciseRepository';

// Bundled exercises data — loaded at build time
let bundledExercises: Exercise[] = [];

export function setBundledExercises(exercises: Exercise[]): void {
  bundledExercises = exercises;
}

export class MmkvExerciseRepository implements ExerciseRepository {
  async getExercises(): Promise<Exercise[]> {
    const custom = await this.getCustomExercises();
    return [...bundledExercises, ...custom];
  }

  async getExerciseById(id: string): Promise<Exercise | null> {
    const all = await this.getExercises();
    return all.find((e) => e.id === id) ?? null;
  }

  async searchExercises(query: string): Promise<Exercise[]> {
    const all = await this.getExercises();
    const lower = query.toLowerCase();
    return all.filter(
      (ex) =>
        ex.name.toLowerCase().includes(lower) ||
        ex.muscleGroup.toLowerCase().includes(lower) ||
        ex.equipment.toLowerCase().includes(lower),
    );
  }

  async getCustomExercises(): Promise<Exercise[]> {
    const raw = storage.getString(STORAGE_KEYS.CUSTOM_EXERCISES);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return z.array(ExerciseSchema).parse(parsed) as Exercise[];
    } catch {
      return [];
    }
  }

  async saveCustomExercise(exercise: Exercise): Promise<void> {
    const customs = await this.getCustomExercises();
    const idx = customs.findIndex((e) => e.id === exercise.id);
    if (idx >= 0) {
      customs[idx] = exercise;
    } else {
      customs.push(exercise);
    }
    storage.set(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(customs));
  }

  async deleteCustomExercise(id: string): Promise<void> {
    const customs = await this.getCustomExercises();
    const filtered = customs.filter((e) => e.id !== id);
    storage.set(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(filtered));
  }
}
