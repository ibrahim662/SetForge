export function calculateE1RM(weightKg: number, reps: number): number {
  if (reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function isPRSet(
  weightKg: number,
  reps: number,
  currentPR: { weightKg: number; reps: number } | null,
): boolean {
  if (!currentPR) return weightKg > 0 && reps > 0;
  const newE1RM = calculateE1RM(weightKg, reps);
  const currentE1RM = calculateE1RM(currentPR.weightKg, currentPR.reps);
  return newE1RM > currentE1RM;
}
