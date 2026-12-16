import { exerciseTargets, MuscleTargets } from './exerciseData';
import { Exercise, MuscleGroup, Workout } from './types';
import { topWeight, workoutVolume } from './utils';

/** Compare the same plan day, or the same movements for freely composed workouts. */
export function previousSession(workout: Workout, history: Workout[]) {
  if (workout.routineId)
    return history.find(w => w.routineId === workout.routineId);
  const ids = (w: Workout) => w.exercises.map(e => e.exerciseId).sort();
  const current = ids(workout);
  return history.find(
    w =>
      w.exercises.length === current.length &&
      ids(w).every((id, i) => id === current[i]),
  );
}

/** Expects the same filtered workout that will be saved. */
export function summarizeWorkout(
  workout: Workout,
  history: Workout[],
  exerciseById: (id: string) => Exercise | undefined,
) {
  const previous = previousSession(workout, history);
  const volume = workoutVolume(workout);
  const delta = previous ? volume - workoutVolume(previous) : undefined;
  const muscles: MuscleTargets = { primary: [], secondary: [] };
  const groups = new Set<MuscleGroup>();
  const bests = new Map<string, number>();
  for (const w of history) {
    for (const e of w.exercises) {
      const best = Math.max(bests.get(e.exerciseId) ?? 0, topWeight(e.sets));
      bests.set(e.exerciseId, best);
    }
  }
  const records: { id: string; weight: number; previous: number }[] = [];
  for (const e of workout.exercises) {
    const exercise = exerciseById(e.exerciseId);
    const targets = exercise && exerciseTargets(exercise);
    if (targets) {
      muscles.primary.push(...targets.primary);
      muscles.secondary.push(...targets.secondary);
    } else if (exercise) {
      // A custom exercise provides a region, not specific target muscles.
      groups.add(exercise.muscle);
    }
    const best = bests.get(e.exerciseId) ?? 0;
    const weight = topWeight(e.sets);
    if (best > 0 && weight > best)
      records.push({ id: e.exerciseId, weight, previous: best });
  }
  muscles.primary = [...new Set(muscles.primary)];
  muscles.secondary = [...new Set(muscles.secondary)].filter(
    m => !muscles.primary.includes(m),
  );
  return { volume, previous, delta, records, muscles, groups: [...groups] };
}
