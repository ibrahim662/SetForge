import type { WeightUnit } from '../types';

export function formatWeight(kg: number, unit: WeightUnit): string {
  if (unit === 'lbs') return `${(kg * 2.20462).toFixed(1)} lbs`;
  return `${kg} kg`;
}

export function kgFromInput(value: number, unit: WeightUnit): number {
  if (unit === 'lbs') return Number((value / 2.20462).toFixed(2));
  return value;
}

export function displayWeight(kg: number, unit: WeightUnit): number {
  if (unit === 'lbs') return Number((kg * 2.20462).toFixed(1));
  return kg;
}
