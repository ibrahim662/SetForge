#!/usr/bin/env node
/**
 * scripts/fetchExercises.ts
 *
 * Fetches exercise data from the omercotkd/exercises-gifs dataset,
 * enriches each entry with custom coaching notes, and writes the result
 * to src/data/exercises.json as a bundled fallback for the app.
 *
 * Run:
 *   npx tsx scripts/fetchExercises.ts
 *
 * Phase 2 — to upload to Supabase:
 *   Search for "TODO: PHASE 2" and uncomment the relevant blocks.
 *   Requires SUPABASE_URL and SUPABASE_SERVICE_KEY in your .env file.
 *
 * Dependencies (dev only):
 *   npx tsx          — TypeScript executor (installs automatically with npx tsx)
 *   Node 18+         — for built-in fetch
 */

import * as fs from 'fs';
import * as path from 'path';

// ─── Config ───────────────────────────────────────────────────────────────────

const CSV_URL =
  'https://raw.githubusercontent.com/omercotkd/exercises-gifs/main/exercises.csv';
const GIF_BASE =
  'https://raw.githubusercontent.com/omercotkd/exercises-gifs/main/assets/';
const OUTPUT_PATH = path.resolve(__dirname, '../data/exercises.json');

// ─── Types ────────────────────────────────────────────────────────────────────

interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  notes: string;
  instructions: string[];
  gifUrl: string;
  isCustom: false;
}

interface ExercisesFile {
  exercises: Exercise[];
  generatedAt: string;
  count: number;
}

// ─── Coaching Notes ───────────────────────────────────────────────────────────
// These override the generic dataset descriptions.
// Key: exact exercise name (must match CSV name exactly).
// See docs/EXERCISE_DATA.md for the full list with context.

const COACHING_NOTES: Record<string, string> = {
  // ── Push A ──
  'Barbell Bench Press':
    'Wrist wraps recommended. Grip slightly wider than shoulders. Control the eccentric — 2 seconds down, explosive up.',
  'Incline Dumbbell Press':
    '30–45° incline. Full range of motion. Control the descent. Keep shoulder blades retracted throughout.',
  'Cable Chest Fly':
    'Slight forward lean. Slight elbow bend (never straight). Squeeze hard at peak contraction — pause 1 second.',
  'Tricep Rope Pushdown':
    'Full extension at the bottom. Split the rope apart at the end. Elbows fixed — don\'t swing the whole arm.',
  'Lateral Raise':
    'Slight forward lean, slight elbow bend. Lead with your elbows, not your hands. Stop at shoulder height.',
  'Face Pulls':
    'Pull to forehead level, not chin. Externally rotate at the end — thumbs back. Key for shoulder health; never skip.',

  // ── Pull A ──
  'Lat Pulldown':
    'Full stretch at the top — arms overhead, feel the lat lengthen. Slight lean back. Pull to upper chest, not stomach.',
  'Seated Cable Row':
    'Drive elbows back, squeeze shoulder blades hard at the top. Controlled return — don\'t let the weight yank you forward.',
  'Single-Arm Dumbbell Row':
    'Brace the non-working hand on the bench. Drive elbow toward hip, not ceiling. Full range — let the shoulder drop at the bottom.',
  'EZ Bar Curl':
    'EZ bar is wrist-friendly — use it if straight bar hurts. No swinging. Squeeze at the top. Control the negative (3 sec down).',
  'Hammer Curl':
    'Neutral grip throughout — don\'t rotate the wrist. Great for brachialis thickness and forearm size.',
  'Rear Delt Fly':
    'Arms nearly straight — slight soft bend only. Rear delt isolation; go light, feel the squeeze. Don\'t shrug.',

  // ── Legs A ──
  'Barbell Back Squat':
    'Depth: crease of hip below knee. Brace hard before descent. Drive knees out over toes. Stay upright — don\'t lean forward excessively.',
  'Romanian Deadlift':
    'Slight knee bend (not a full bend — this is a hip hinge). Bar close to legs. Feel the hamstring stretch at the bottom.',
  'Leg Press':
    'Feet shoulder-width, mid-platform. Full range of motion — lower until knee is 90°. Don\'t lock out at the top.',
  'Leg Extension':
    '3-second eccentric. Squeeze hard at the top for 1 second before lowering. Controlled movement only.',
  'Standing Calf Raise':
    'Full stretch at the bottom — pause 1 second in the hole. Squeeze hard at the top. Don\'t bounce out of the bottom.',
  'Hip Thrust':
    'Upper back on bench, bar on hip crease (pad it). Drive through heels. Pause and squeeze glutes hard at the top for 1 second.',

  // ── Push B ──
  'Seated DB Overhead Press':
    'Slight forward lean. Full range — lower to ear height. Don\'t lock out at the top excessively; keep tension on the delts.',
  'Seated DB Shoulder Press':
    'Slight forward lean. Full range — lower to ear height. Don\'t lock out at the top excessively.',
  'Incline Barbell Press':
    '45° incline. Elbows at 45° from torso (not flared). Upper chest and front delt emphasis.',
  'Dumbbell Fly':
    'Slight bend in elbows (not arms straight). Feel the stretch at the bottom. Control the descent — this is the most important part.',
  'Dumbbell Bench Press':
    'Full range of motion. Squeeze at the top. Neutral or slight outward angle on the elbows.',
  'EZ Bar Skull Crusher':
    'Lower to forehead (not behind the head). Keep elbows fixed — they shouldn\'t drift forward. Control the weight.',
  'Cable Lateral Raise':
    'Each arm separately. Cable keeps tension at the bottom unlike dumbbells. Slow, controlled movement.',
  'Overhead Cable Extension':
    'Keep elbows tucked close to your head throughout — don\'t let them flare. Full extension at the top.',

  // ── Pull B ──
  'Barbell Row':
    'Overhand grip, ~45° torso angle. Drive elbows toward hips, not upward. Not a deadlift — keep back angle consistent.',
  'Cable Pullover':
    'Rope attachment from high pulley. Keep slight bend in arms. Stretch at the top, squeeze lats at the bottom.',
  'Pull-Up':
    'Full dead hang at the bottom — arms fully extended. Chin clearly over the bar at top. Add weight once you can do 12 clean reps.',
  'Chin-Up':
    'Supinated (underhand) grip. Full dead hang at the bottom. Great for bicep and back combo. Easier than pull-ups for most.',
  'Preacher Curl EZ Bar':
    'No swinging possible — strict form enforced by the pad. 3-second negative. Don\'t fully lock out at the bottom (keep tension).',
  'Incline Dumbbell Curl':
    'Incline creates full stretch of the bicep long head. Full range — arms straight at the bottom.',

  // ── Legs B ──
  'Bulgarian Split Squat':
    'Front foot far enough forward. Keep torso upright. Each leg counted separately. Knee tracks over the toe.',
  'Lying Leg Curl':
    'Full range. Don\'t let hips rise off the pad on the concentric. Slow, controlled return.',
  'Hack Squat':
    'Shoulder-width feet. Full depth — lower than you think. Machine removes balance component; go heavier than back squat.',
  'Seated Leg Curl':
    'Soleus emphasis. Full range. The stretch at the top matters as much as the contraction.',
  'Seated Calf Raise':
    'Soleus (lower calf) emphasis. Full stretch at the bottom — pause 1 second. Different feel than standing calf raises.',
  'Cable Crunch':
    'Kneeling or standing. Curl the spine — don\'t just pull with arms. Exhale sharply at the contraction.',

  // ── Additional common exercises ──
  'Deadlift':
    'Brace hard. Drive through heels. Keep bar close to body — it should drag up your shins. Lock out at the top, don\'t hyperextend.',
  'Close Grip Bench Press':
    'Hands shoulder-width apart. Elbows tucked at 45°. Tricep dominant pressing movement.',
  'Tricep Dips':
    'Lean slightly forward for chest emphasis, stay upright for tricep emphasis. Full range.',
  'Barbell Overhead Press':
    'Strict form — no leg drive. Full lockout overhead. Bar travels in a straight line; move head back slightly.',
  'Arnold Press':
    'Start with palms facing you, rotate outward as you press up. Hits all three delt heads.',
  'Barbell Curl':
    'Strict form — no body swing. Supinate fully at the top. Control the negative.',
  'Concentration Curl':
    'Each arm. Elbow braced on inner thigh. Supinate fully at the top for peak contraction.',
  'Spider Curl':
    'Lean over incline bench, arms hanging straight down. Strict range — no momentum.',
  'Goblet Squat':
    'Hold dumbbell at chest. Great for warming up squat pattern. Keep chest up and knees out.',
  'Walking Lunges':
    'Controlled steps. Keep torso upright. Each leg counted separately. Knee nearly touches floor.',
  'Good Morning':
    'Hip hinge. Keep back neutral and bowed slightly. Light to moderate weight only — this is a hamstring stretch, not a strength movement.',
  'Nordic Hamstring Curl':
    'Very advanced. Eccentric focus — lower as slowly as possible. Use assistance (band or partner) on the concentric.',
  'Cable Pull-Through':
    'Hinge at hips. Rope between legs. Squeeze glutes hard at the top.',
  'Glute Bridge':
    'Flat on ground. Drive through heels. Squeeze glutes at the top. Easier than hip thrust — good warm-up movement.',
  'Cable Kickback':
    'Each leg. Keep upper body stable. Squeeze the glute at full extension.',
  'T-Bar Row':
    'Chest against pad. Lower to full extension, pull to chest. Full range of motion.',
  'Straight Arm Pulldown':
    'Keep arms straight throughout. Squeeze lats at the bottom. This is a lat isolation — not a row.',
  'Lat Pulldown Close Grip':
    'V-bar attachment. Full stretch at the top with arms overhead. Pull to upper chest.',
  'Front Raise':
    'Raise to eye level only. Control the descent. Avoid using momentum.',
  'Upright Row':
    'Wide grip to target lateral delts (not narrow, which strains rotator cuffs). Pull to chest height.',
  'Barbell Shrug':
    'Shrug straight up — don\'t roll the shoulders. Hold at the top for 1 second.',
  'Dumbbell Shrug':
    'Full range. Squeeze at top. Can superset both sides.',
  'Farmer Walk':
    'Heavy weight. Walk with purpose — deliberate steps. Great for grip, traps, and conditioning.',
  'Wrist Curl':
    'Forearms resting on thighs. Full range of flexion and extension. Slow and controlled.',
  'Reverse Curl':
    'Overhand grip. Great for brachioradialis and forearm development.',
  'Ab Wheel Rollout':
    'Keep core braced throughout. Go only as far out as you can return without your lower back arching.',
  'Plank':
    'Body in a straight line from head to heels. Brace core as if about to be punched. Don\'t hold breath.',
  'Hanging Leg Raise':
    'Control the swing. Full range — legs parallel or higher. Slow the return.',
  'Decline Sit-Up':
    'Controlled movement. Cross arms on chest or behind head. Add weight plate for progression.',
  'Crunch':
    'Curl shoulders off the floor — don\'t pull the neck. Keep lower back pressed into the floor.',
  'Russian Twist':
    'Control the rotation. Keep feet elevated. Rotate the torso, not just the arms.',
  'Woodchop':
    'Rotate through the core, not the arms. Both high-to-low and low-to-high variations are effective.',
  'Pec Dec':
    'Squeeze at peak contraction — pause 1 second. Constant tension. Don\'t let weight stack touch between reps.',
  'Dips':
    'Lean forward for chest emphasis, stay upright for tricep emphasis. Full range of motion.',
  'Machine Chest Press':
    'Good for controlled burnout sets. Control the negative. Adjust seat so handles align with nipple height.',
};

// ─── CSV Parser ───────────────────────────────────────────────────────────────
// Handles quoted fields and commas within values.

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) throw new Error('CSV appears empty or malformed');

  const headers = splitCSVLine(lines[0]).map(h => h.trim().toLowerCase().replace(/^"/, '').replace(/"$/, ''));

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = splitCSVLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] ?? '').trim().replace(/^"/, '').replace(/"$/, '').trim();
    });
    rows.push(row);
  }
  return rows;
}

function splitCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped double quote
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
}

// ─── Muscle Group Normalizer ──────────────────────────────────────────────────
// Maps CSV bodypart/target values to our canonical MuscleGroup values.

const MUSCLE_GROUP_MAP: Record<string, string> = {
  // CSV → canonical
  chest:        'Chest',
  back:         'Back',
  shoulders:    'Shoulders',
  'upper arms': 'Arms',
  'lower arms': 'Forearms',
  'upper legs': 'Quads',
  'lower legs': 'Calves',
  waist:        'Abs',
  neck:         'Traps',
  cardio:       'Other',
  // Target muscle variations
  'triceps':             'Triceps',
  'biceps':              'Biceps',
  'pectorals':           'Chest',
  'lats':                'Back',
  'traps':               'Traps',
  'deltoids':            'Shoulders',
  'abs':                 'Abs',
  'quads':               'Quads',
  'quadriceps':          'Quads',
  'hamstrings':          'Hamstrings',
  'glutes':              'Glutes',
  'calves':              'Calves',
  'forearms':            'Forearms',
};

function normalizeMuscleGroup(raw: string): string {
  const lower = raw.toLowerCase().trim();
  return MUSCLE_GROUP_MAP[lower] ?? capitalize(lower);
}

// ─── Equipment Normalizer ─────────────────────────────────────────────────────

const EQUIPMENT_MAP: Record<string, string> = {
  barbell:      'barbell',
  dumbbell:     'dumbbell',
  cable:        'cable',
  machine:      'machine',
  'body weight': 'bodyweight',
  'body_weight': 'bodyweight',
  bodyweight:   'bodyweight',
  assisted:     'machine',
  band:         'other',
  'ez barbell': 'barbell',
  'smith machine': 'machine',
  kettlebell:   'dumbbell',
  'medicine ball': 'other',
  'stability ball': 'other',
  'roller':     'other',
  leverage:     'machine',
  sled:         'other',
  skierg:       'machine',
  'trap bar':   'barbell',
};

function normalizeEquipment(raw: string): string {
  const lower = raw.toLowerCase().trim();
  return EQUIPMENT_MAP[lower] ?? 'other';
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('SetForge — Exercise Data Pipeline');
  console.log('─────────────────────────────────────\n');

  // 1. Fetch CSV
  console.log(`📥  Fetching exercise CSV from GitHub...`);
  console.log(`    ${CSV_URL}\n`);

  const response = await fetch(CSV_URL);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: Failed to fetch CSV. Check your network connection.`);
  }
  const csvText = await response.text();
  console.log(`✅  Downloaded ${(csvText.length / 1024).toFixed(1)} KB`);

  // 2. Parse CSV
  console.log('🔍  Parsing CSV...');
  const rows = parseCSV(csvText);
  console.log(`    Found ${rows.length} rows`);

  // Show CSV headers for debugging
  if (rows.length > 0) {
    console.log(`    Headers: ${Object.keys(rows[0]).join(', ')}`);
  }

  // Preview first 3 rows
  console.log('\n    Preview (first 3 rows):');
  rows.slice(0, 3).forEach(row => {
    const display = Object.entries(row)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(', ');
    console.log(`    → ${display}`);
  });
  console.log();

  // 3. Map rows to Exercise type
  console.log('⚙️   Mapping to Exercise type...');
  const exercises: Exercise[] = [];
  // Build case-insensitive coaching notes lookup
  const coachingNotesLower: Record<string, string> = {};
  for (const [key, value] of Object.entries(COACHING_NOTES)) {
    coachingNotesLower[key.toLowerCase()] = value;
  }

  let skipped = 0;

  for (const row of rows) {
    // Require at least id and name
    const id = row.id ?? row.exerciseid ?? row['exercise id'] ?? '';
    const name = row.name ?? row.title ?? '';
    if (!id || !name) {
      skipped++;
      continue;
    }

    // Best-effort muscle group from available columns
    const rawMuscle =
      row.bodypart      ??
      row.muscle_group  ??
      row.musclegroup   ??
      row.target        ??
      '';

    // Best-effort equipment from available columns
    const rawEquip =
      row.equipment    ??
      row.equipmenttype ??
      '';

    // Secondary muscles — handle both single column and split columns (secondarymuscles/0, /1, etc.)
    const rawSecondary =
      row.secondarymuscles ??
      row.secondary_muscles ??
      row.synergists ??
      '';
    let secondaryMuscles: string[];
    if (rawSecondary) {
      secondaryMuscles = rawSecondary
        .split(/[,;]/)
        .map((s: string) => normalizeMuscleGroup(s.replace(/[\[\]"']/g, '').trim()))
        .filter(Boolean);
    } else {
      // Collect from split columns: secondarymuscles/0, secondarymuscles/1, ...
      secondaryMuscles = [];
      for (let i = 0; i < 10; i++) {
        const val = row[`secondarymuscles/${i}`];
        if (val && val.trim()) {
          secondaryMuscles.push(normalizeMuscleGroup(val.replace(/[\[\]"']/g, '').trim()));
        }
      }
    }

    // Instructions — handle both single column and split columns (instructions/0, /1, etc.)
    const rawInstructions =
      row.instructions ??
      row.description ??
      '';
    let instructions: string[];
    if (rawInstructions) {
      instructions = rawInstructions
        .split(/\.\s+/)
        .map((s: string) => s.replace(/[\[\]"']/g, '').trim())
        .filter((s: string) => s.length > 3);
    } else {
      // Collect from split columns: instructions/0, instructions/1, ...
      instructions = [];
      for (let i = 0; i < 15; i++) {
        const val = row[`instructions/${i}`];
        if (val && val.trim()) {
          instructions.push(val.replace(/[\[\]"']/g, '').trim());
        }
      }
    }

    exercises.push({
      id,
      name,
      muscleGroup: normalizeMuscleGroup(rawMuscle),
      secondaryMuscles,
      equipment:   normalizeEquipment(rawEquip),
      notes:       coachingNotesLower[name.toLowerCase()] ?? '',
      instructions,
      gifUrl:      `${GIF_BASE}${id}.gif`,
      isCustom:    false,
    });
  }

  console.log(`✅  Mapped ${exercises.length} exercises (${skipped} skipped — missing id or name)`);

  // 4. Stats
  const byMuscle: Record<string, number> = {};
  const byEquip:  Record<string, number> = {};
  let withNotes = 0;

  for (const ex of exercises) {
    byMuscle[ex.muscleGroup] = (byMuscle[ex.muscleGroup] ?? 0) + 1;
    byEquip[ex.equipment]    = (byEquip[ex.equipment] ?? 0) + 1;
    if (ex.notes) withNotes++;
  }

  console.log('\n📊  By muscle group:');
  Object.entries(byMuscle)
    .sort(([, a], [, b]) => b - a)
    .forEach(([muscle, count]) => console.log(`    ${muscle.padEnd(14)} ${count}`));

  console.log('\n🏋️   By equipment:');
  Object.entries(byEquip)
    .sort(([, a], [, b]) => b - a)
    .forEach(([equip, count]) => console.log(`    ${equip.padEnd(14)} ${count}`));

  console.log(`\n📝  Exercises with custom coaching notes: ${withNotes}`);
  console.log(`    (to add more, edit COACHING_NOTES in this script)\n`);

  // 5. Write output
  const outputDir = path.dirname(OUTPUT_PATH);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const outputData: ExercisesFile = {
    exercises,
    generatedAt: new Date().toISOString(),
    count: exercises.length,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(outputData, null, 2), 'utf-8');
  console.log(`✅  Written to: ${OUTPUT_PATH}`);
  console.log(`    File size: ${(fs.statSync(OUTPUT_PATH).size / 1024).toFixed(1)} KB\n`);

  // ─── TODO: PHASE 2 — Supabase Upload ────────────────────────────────────────
  //
  // Prerequisites:
  //   1. npm install @supabase/supabase-js dotenv
  //   2. Create a .env file with:
  //        SUPABASE_URL=https://your-project.supabase.co
  //        SUPABASE_SERVICE_KEY=eyJ...  (service role key, NOT anon key)
  //   3. Create the `exercises` table in Supabase (SQL in docs/DATA_MODEL.md)
  //   4. Create a `exercise-gifs` storage bucket (set to public)
  //
  // Uncomment and run: npx tsx scripts/fetchExercises.ts --upload
  //
  // ─────────────────────────────────────────────────────────────────────────────
  //
  // import 'dotenv/config';
  // import { createClient } from '@supabase/supabase-js';
  //
  // const shouldUpload = process.argv.includes('--upload');
  // if (!shouldUpload) {
  //   console.log('ℹ️  Skipping Supabase upload (pass --upload flag to enable)\n');
  //   return;
  // }
  //
  // const supabaseUrl = process.env.SUPABASE_URL;
  // const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
  // if (!supabaseUrl || !supabaseKey) {
  //   throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env');
  // }
  //
  // const supabase = createClient(supabaseUrl, supabaseKey, {
  //   auth: { persistSession: false },
  // });
  //
  // // Step A: Upload exercise GIFs to Supabase Storage
  // console.log('☁️  Uploading GIFs to Supabase Storage...\n');
  // let gifUploaded = 0;
  // let gifFailed = 0;
  //
  // for (const exercise of exercises) {
  //   process.stdout.write(`\r    ${exercise.name.padEnd(40)} ${gifUploaded + gifFailed + 1}/${exercises.length}`);
  //
  //   const gifResponse = await fetch(exercise.gifUrl);
  //   if (!gifResponse.ok) {
  //     gifFailed++;
  //     continue;
  //   }
  //
  //   const gifBuffer = await gifResponse.arrayBuffer();
  //   const { error } = await supabase.storage
  //     .from('exercise-gifs')
  //     .upload(`${exercise.id}.gif`, gifBuffer, {
  //       contentType: 'image/gif',
  //       upsert: true,
  //     });
  //
  //   if (error) {
  //     gifFailed++;
  //     console.error(`\n    ⚠️  Failed to upload ${exercise.name}:`, error.message);
  //   } else {
  //     gifUploaded++;
  //   }
  // }
  //
  // console.log(`\n✅  GIFs uploaded: ${gifUploaded} / ${exercises.length} (${gifFailed} failed)\n`);
  //
  // // Step B: Get the Supabase Storage public URL pattern
  // const { data: { publicUrl: sampleUrl } } = supabase.storage
  //   .from('exercise-gifs')
  //   .getPublicUrl('sample.gif');
  // const storageBase = sampleUrl.replace('sample.gif', '');
  //
  // // Step C: Upsert exercises to the `exercises` table
  // console.log('📤  Upserting exercises to Supabase...');
  //
  // const BATCH_SIZE = 100;
  // for (let i = 0; i < exercises.length; i += BATCH_SIZE) {
  //   const batch = exercises.slice(i, i + BATCH_SIZE);
  //   const { error } = await supabase
  //     .from('exercises')
  //     .upsert(
  //       batch.map(ex => ({
  //         id:           ex.id,
  //         name:         ex.name,
  //         muscle_group: ex.muscleGroup,
  //         equipment:    ex.equipment,
  //         notes:        ex.notes,
  //         gif_url:      `${storageBase}${ex.id}.gif`,
  //         is_custom:    false,
  //         user_id:      null,
  //       })),
  //       { onConflict: 'id' }
  //     );
  //   if (error) throw new Error(`Supabase upsert failed (batch ${i}): ${error.message}`);
  //   process.stdout.write(`\r    Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(exercises.length / BATCH_SIZE)}`);
  // }
  //
  // console.log(`\n✅  Upserted ${exercises.length} exercises to Supabase\n`);
  //
  // ─────────────────────────────────────────────────────────────────────────────

  console.log('Done. Commit src/data/exercises.json to include in the app bundle.');
}

main().catch(err => {
  console.error('\n❌  Script failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
