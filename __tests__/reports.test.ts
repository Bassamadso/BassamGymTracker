import { read, utils } from '@e965/xlsx';
import { createI18n } from '../src/i18n/core';
import {
  csvText,
  reportHtml,
  reportSheets,
  selectReport,
  workbookBase64,
} from '../src/reports';
import type { Workout } from '../src/types';

const workout: Workout = {
  id: '0001',
  name: '=1,"<b>"\nDay',
  startedAt: new Date(2026, 0, 2, 23, 55).getTime(),
  finishedAt: new Date(2026, 0, 3, 0, 5).getTime(),
  routineId: 'r',
  exercises: [
    {
      id: 'w1',
      exerciseId: 'default-0',
      sets: [
        { id: 's1', done: true, weight: '4.5359237', reps: '8' },
        { id: 's2', done: false, weight: '7', reps: '6' },
      ],
    },
  ],
};
const state = {
  exercises: [
    {
      id: 'default-0',
      name: 'Bench Press',
      muscle: 'Chest' as const,
      archived: true,
    },
  ],
  history: [
    workout,
    { ...workout, id: 'old', startedAt: new Date(2026, 0, 1, 23).getTime() },
  ],
  weighIns: { '2026-01-02': 80.125, '2026-01-03': 81 },
  routines: [
    {
      id: 'r',
      name: 'صدر',
      exercises: [{ id: 'e1', exerciseId: 'default-0', sets: 3, reps: '8-10' }],
    },
    { id: 'empty', name: 'Rest', exercises: [] },
  ],
};
const range = { from: '2026-01-02', to: '2026-01-02' };

test('Excel round-trips IDs, dates, completed sets, raw kg and current plan including empty days', () => {
  const data = selectReport(state, 'all', range);
  const book = read(workbookBase64(reportSheets(data, true)), {
    type: 'base64',
  });
  const rows = (name: string) => utils.sheet_to_json(book.Sheets[name]);
  expect(rows('Workouts')).toEqual([
    expect.objectContaining({
      workout_id: '0001',
      workout: workout.name,
      routine_id: 'r',
      date: range.from,
      started_at_utc: new Date(workout.startedAt).toISOString(),
      exercise_id: 'default-0',
      archived: 1,
      set_id: 's1',
      weight_kg: '4.5359237',
      reps: '8',
    }),
  ]);
  expect(rows('BodyWeight')).toEqual([{ date: range.from, weight_kg: 80.125 }]);
  expect(rows('WeeklyPlan')).toMatchObject([
    { day: 'صدر', exercise_id: 'default-0', target_reps: '8-10', day_order: 1 },
    { routine_id: 'empty', day_order: 2 },
  ]);
  expect(rows('Metadata')).toMatchObject([
    { version: 1, history_from: range.from, history_to: range.to },
  ]);
});

test('CSV quotes multiline fields, escapes formulas and excludes unselected reports', () => {
  const sheets = reportSheets(selectReport(state, 'workouts', range), false);
  expect(sheets).toHaveLength(1);
  expect(csvText(sheets[0])).toContain(`"'=1,""<b>""\nDay"`);
  expect(
    reportSheets(
      selectReport(state, 'body', {
        ...range,
        from: '2025-01-01',
        to: '2025-12-31',
      }),
      true,
    ),
  ).toEqual([]);
});

test('Arabic PDF uses localized exercise names and pounds without interpreting user text as HTML', () => {
  const html = reportHtml(
    selectReport(state, 'workouts', range),
    createI18n('ar', true, 'lb'),
  );
  expect(html).toContain('dir="rtl"');
  expect(html).toContain('ضغط البنش');
  expect(html).toContain('&lt;b&gt;');
  expect(html).toContain('<bdi>10</bdi>');
  expect(html).not.toContain('4.5359237');
});

test.each(['en', 'ar'] as const)(
  'embeds the app logo and name in every %s PDF report',
  lang => {
    for (const kind of ['all', 'workouts', 'body', 'plan'] as const) {
      const html = reportHtml(
        selectReport(state, kind, range),
        createI18n(lang, lang === 'ar'),
      );
      const header = html.split('</header>')[0];
      expect(header).toContain('<svg');
      expect(header).toContain('<path');
      expect(header).toContain('<strong>ADSO</strong>');
      expect(header).toContain('GymTracker');
    }
  },
);
