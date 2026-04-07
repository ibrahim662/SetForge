import type { RoutineTemplate } from '@/shared/types';
import { generateId } from '@/shared/utils/generateId';

function makeExercise(
  exerciseName: string,
  exerciseId: string,
  muscleGroup: string,
  sets: number,
  repsMin: number,
  repsMax: number,
  restSeconds: number,
  order: number,
) {
  return {
    id: generateId(),
    exerciseId,
    exerciseName,
    muscleGroup: muscleGroup as import('@/shared/types').MuscleGroup,
    sets,
    repsMin,
    repsMax,
    defaultWeightKg: null,
    restSeconds,
    notes: '',
    order,
  };
}

export function createDefaultRoutine(): RoutineTemplate {
  const routineId = 'default-ppl';
  const now = Date.now();

  return {
    id: routineId,
    name: 'Push / Pull / Legs',
    description: '6-day PPL split. Run Mon–Sat, rest Sunday. Alternate A/B variants.',
    days: [
      {
        id: generateId(),
        routineId,
        name: 'Push A',
        dayIndex: 0,
        exercises: [
          makeExercise('Barbell Bench Press',      '0025', 'Chest',     4, 6,  10, 180, 0),
          makeExercise('Incline Dumbbell Press',   '1283', 'Chest',     3, 8,  12, 120, 1),
          makeExercise('Cable Chest Fly',          '0171', 'Chest',     3, 12, 15,  90, 2),
          makeExercise('Tricep Rope Pushdown',     '0200', 'Triceps',   3, 10, 15,  90, 3),
          makeExercise('Lateral Raise',            '0178', 'Shoulders', 4, 12, 20,  60, 4),
          makeExercise('Face Pulls',               '0203', 'Shoulders', 3, 15, 20,  60, 5),
        ],
      },
      {
        id: generateId(),
        routineId,
        name: 'Pull A',
        dayIndex: 1,
        exercises: [
          makeExercise('Lat Pulldown',             '2330', 'Back',      4, 8,  12, 120, 0),
          makeExercise('Seated Cable Row',         '1323', 'Back',      3, 8,  12, 120, 1),
          makeExercise('Single-Arm Dumbbell Row',  '1360', 'Back',      3, 8,  12,  90, 2),
          makeExercise('EZ Bar Curl',              '0031', 'Biceps',    3, 8,  12,  90, 3),
          makeExercise('Hammer Curl',              '0313', 'Biceps',    3, 10, 15,  60, 4),
          makeExercise('Rear Delt Fly',            '3697', 'Shoulders', 3, 12, 20,  60, 5),
        ],
      },
      {
        id: generateId(),
        routineId,
        name: 'Legs A',
        dayIndex: 2,
        exercises: [
          makeExercise('Barbell Back Squat',       '0043', 'Quads',      4, 6,  10, 180, 0),
          makeExercise('Romanian Deadlift',        '0085', 'Hamstrings', 3, 8,  12, 150, 1),
          makeExercise('Leg Press',                '0739', 'Quads',      3, 10, 15, 120, 2),
          makeExercise('Leg Extension',            '0585', 'Quads',      3, 12, 15,  90, 3),
          makeExercise('Standing Calf Raise',      '1372', 'Calves',     4, 12, 20,  60, 4),
          makeExercise('Hip Thrust',               '3236', 'Glutes',     3, 8,  12, 120, 5),
        ],
      },
      {
        id: generateId(),
        routineId,
        name: 'Push B',
        dayIndex: 3,
        exercises: [
          makeExercise('Seated DB Overhead Press', '0405', 'Shoulders', 4, 6,  10, 150, 0),
          makeExercise('Incline Barbell Press',    '0047', 'Chest',     3, 8,  12, 120, 1),
          makeExercise('Dumbbell Fly',             '0308', 'Chest',     3, 12, 15,  90, 2),
          makeExercise('EZ Bar Skull Crusher',     '0060', 'Triceps',   3, 8,  12,  90, 3),
          makeExercise('Cable Lateral Raise',      '0178', 'Shoulders', 3, 12, 20,  60, 4),
          makeExercise('Overhead Cable Extension', '0194', 'Triceps',   3, 10, 15,  60, 5),
        ],
      },
      {
        id: generateId(),
        routineId,
        name: 'Pull B',
        dayIndex: 4,
        exercises: [
          makeExercise('Barbell Row',              '0027', 'Back',      4, 6,  10, 150, 0),
          makeExercise('Cable Pullover',           '1255', 'Back',      3, 10, 15,  90, 1),
          makeExercise('Pull-Up',                  '0652', 'Back',      3, 6,  12, 120, 2),
          makeExercise('Preacher Curl EZ Bar',     '0070', 'Biceps',    3, 8,  12,  90, 3),
          makeExercise('Incline Dumbbell Curl',    '0318', 'Biceps',    3, 10, 15,  60, 4),
          makeExercise('Face Pulls',               '0203', 'Shoulders', 3, 15, 20,  60, 5),
        ],
      },
      {
        id: generateId(),
        routineId,
        name: 'Legs B',
        dayIndex: 5,
        exercises: [
          makeExercise('Romanian Deadlift',        '0085', 'Hamstrings', 4, 8,  12, 150, 0),
          makeExercise('Bulgarian Split Squat',    '0099', 'Quads',      3, 8,  12, 120, 1),
          makeExercise('Lying Leg Curl',           '0586', 'Hamstrings', 3, 10, 15,  90, 2),
          makeExercise('Hack Squat',               '0046', 'Quads',      3, 8,  12, 120, 3),
          makeExercise('Seated Calf Raise',        '1371', 'Calves',     4, 12, 20,  60, 4),
          makeExercise('Cable Crunch',             '0175', 'Abs',        3, 12, 20,  60, 5),
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
    isArchived: false,
  };
}
