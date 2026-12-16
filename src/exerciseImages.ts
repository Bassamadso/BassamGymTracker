import { WITHOUT_PHOTOS } from './exerciseCatalog';
import { catalogId } from './exerciseData';
import { Exercise } from './types';

// The catalog's start and finish photos are hosted by free-exercise-db.
// Pin the paths to a commit so later renames don't break them.
const IMAGE_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/exercises';

/**
 * Photo of an exercise, or null when we have none (custom exercises, a few
 * dataset entries) — callers then show a placeholder instead.
 */
export function exerciseImageUrl(
  exercise: Pick<Exercise, 'id' | 'name'> | null | undefined,
  frame: 0 | 1 = 0,
): string | null {
  if (!exercise) return null;
  const id = catalogId(exercise);
  if (!id || WITHOUT_PHOTOS.has(id)) return null;
  return `${IMAGE_BASE}/${encodeURIComponent(id.slice(3))}/${frame}.jpg`;
}
