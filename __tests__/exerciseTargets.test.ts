import body from '../assets/anatomy/body.json';
import { EXERCISE_CATALOG, MUSCLE_TO_GROUP } from '../src/exerciseCatalog';
import { exerciseTargets, muscleMapFor } from '../src/exerciseData';
import { createI18n } from '../src/i18n/core';
import { initialState } from '../src/store';
import type { Exercise } from '../src/types';

const english = createI18n('en', false);
const arabic = createI18n('ar', true);
const bench = initialState.exercises.find(e => e.name === 'Bench Press')!;

test('all catalog and starter exercises have distinct, drawable targets', () => {
  expect(Object.keys(body.muscles).sort()).toEqual(
    Object.keys(MUSCLE_TO_GROUP).sort(),
  );
  for (const [id, name, muscle, primary, secondary] of EXERCISE_CATALOG) {
    const targets = exerciseTargets({ id, name, muscle });
    expect(targets).toMatchObject({ primary, secondary });
    expect(primary.length).toBeGreaterThan(0);
    const all = [...primary, ...secondary];
    expect(new Set(all).size).toBe(all.length);
    for (const m of all) expect(body.muscles[m]).toBeTruthy();
  }
  expect(initialState.exercises.filter(e => !exerciseTargets(e))).toEqual([]);
});

test('starter aliases resolve primary and secondary targets in both languages', () => {
  expect(exerciseTargets(bench)).toMatchObject({
    primary: ['chest'],
    secondary: ['shoulders', 'triceps'],
  });
  const squat = initialState.exercises.find(e => e.name === 'Squat')!;
  expect(english.primaryTarget(squat)).toBe('Quadriceps');
  expect(arabic.primaryTarget(squat)).toBe('عضلات الفخذ الأمامية');
  expect(arabic.targetList(exerciseTargets(bench)!.secondary)).toBe(
    'الأكتاف، الترايسبس',
  );
});

test('search includes primary and supporting muscles in Arabic and English', () => {
  expect(english.matchesSearch(bench, 'triceps')).toBe(true);
  expect(arabic.matchesSearch(bench, 'الصدر')).toBe(true);
  expect(arabic.matchesSearch(bench, 'اكتاف')).toBe(true);
  expect(arabic.matchesSearch(bench, 'triceps')).toBe(true);
  expect(arabic.matchesSearch(bench, 'hamstrings')).toBe(false);
});

test('a custom exercise respects the group selected by the user', () => {
  const custom: Exercise = { id: 'my-id', name: 'Pull ups', muscle: 'Back' };
  expect(english.primaryTarget(custom)).toBe('Lats');
  const different: Exercise = { ...custom, muscle: 'Arms' };
  expect(exerciseTargets(different)).toBeUndefined();
  expect(english.primaryTarget(different)).toBe('Arms');
  expect(english.matchesSearch(different, 'lats')).toBe(false);
  expect(muscleMapFor(different)).toEqual({
    groupOnly: true,
    primary: ['biceps', 'triceps', 'forearms'],
    secondary: [],
  });
  expect(muscleMapFor({ ...custom, muscle: 'Other' })).toBeNull();
  expect(
    exerciseTargets({ ...custom, name: 'My new exercise' }),
  ).toBeUndefined();
});
