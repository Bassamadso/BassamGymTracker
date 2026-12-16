import { EXERCISE_CATALOG, Muscle, MUSCLE_TO_GROUP } from './exerciseCatalog';
import type { Exercise } from './types';

export const MUSCLES = Object.keys(MUSCLE_TO_GROUP) as Muscle[];

/** "Pull-up", "Pullups" and "pull ups" all compare equal. */
export const exerciseNameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/s$/, '');

/** Dataset ids for the built-in exercises whose names differ from the dataset's. */
const ALIASES: Record<string, string> = {
  'Bench Press': 'Barbell_Bench_Press_-_Medium_Grip',
  'Chest Fly': 'Dumbbell_Flyes',
  Deadlift: 'Barbell_Deadlift',
  'Barbell Row': 'Bent_Over_Barbell_Row',
  'Lat Pulldown': 'Wide-Grip_Lat_Pulldown',
  Squat: 'Barbell_Squat',
  Lunge: 'Dumbbell_Lunges',
  'Leg Curl': 'Seated_Leg_Curl',
  'Calf Raise': 'Standing_Calf_Raises',
  'Overhead Press': 'Standing_Military_Press',
  'Lateral Raise': 'Side_Lateral_Raise',
  'Tricep Pushdown': 'Triceps_Pushdown',
  'Skull Crusher': 'EZ-Bar_Skullcrusher',
};

const aliasByKey = new Map(
  Object.entries(ALIASES).map(([n, id]) => [exerciseNameKey(n), `db-${id}`]),
);
const catalogByKey = new Map(
  EXERCISE_CATALOG.map(([id, name]) => [exerciseNameKey(name), id]),
);

/** The same catalog match drives both photos and muscle targets. */
export function catalogId(exercise: Pick<Exercise, 'id' | 'name'>) {
  if (exercise.id.startsWith('db-')) return exercise.id;
  const key = exerciseNameKey(exercise.name);
  return aliasByKey.get(key) ?? catalogByKey.get(key);
}

export interface MuscleTargets {
  primary: Muscle[];
  secondary: Muscle[];
}

const targetsById = new Map(
  EXERCISE_CATALOG.map(([id, , group, primary, secondary, equipment]) => [
    id,
    { group, primary, secondary, equipment },
  ]),
);

export function equipmentFor(exercise: Exercise) {
  const id = catalogId(exercise);
  return id ? targetsById.get(id)?.equipment : undefined;
}

export function isAlternative(original: Exercise, candidate: Exercise) {
  if (original.id === candidate.id || original.muscle !== candidate.muscle)
    return false;
  const originalId = catalogId(original);
  if (originalId && originalId === catalogId(candidate)) return false;
  const targets = exerciseTargets(original);
  return (
    !targets ||
    !!exerciseTargets(candidate)?.primary.some(m => targets.primary.includes(m))
  );
}

/** Custom names can match a catalog entry, but respect the user's chosen group. */
export function exerciseTargets(exercise: Exercise): MuscleTargets | undefined {
  const id = catalogId(exercise);
  const targets = id ? targetsById.get(id) : undefined;
  return targets?.group === exercise.muscle ? targets : undefined;
}

/** For unmatched custom exercises the map can show only the selected region. */
export function muscleMapFor(exercise: Exercise) {
  const targets = exerciseTargets(exercise);
  if (targets) return { ...targets, groupOnly: false };
  if (exercise.muscle === 'Other') return null;
  return {
    primary: MUSCLES.filter(m => MUSCLE_TO_GROUP[m] === exercise.muscle),
    secondary: [],
    groupOnly: true,
  };
}
