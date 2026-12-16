import { utils, write } from '@e965/xlsx';
import type { I18n } from './i18n/core';
import { reportLogo } from './reportLogo';
import type { State } from './store';
import { completedExercises, dateKey, workoutVolume } from './utils';

export type Report = 'all' | 'workouts' | 'body' | 'plan';
export type DateRange = { from: string; to: string };
export type Sheet = {
  name: string;
  columns: string[];
  rows: (string | number)[][];
};

export function selectReport(
  state: Pick<State, 'history' | 'weighIns' | 'routines' | 'exercises'>,
  report: Report,
  range?: DateRange,
) {
  const includes = (kind: Report) => report === 'all' || report === kind;
  const within = (date: string) =>
    !range || (range.from <= date && date <= range.to);
  const workouts = includes('workouts')
    ? state.history
        .filter(w => within(dateKey(w.startedAt)))
        .map(w => ({
          ...w,
          exercises: completedExercises(w),
        }))
        .filter(w => w.exercises.length)
    : [];
  const weights = includes('body')
    ? Object.keys(state.weighIns)
        .filter(within)
        .sort()
        .map(date => ({ date, kg: state.weighIns[date] }))
    : [];
  const plan = includes('plan') ? state.routines : [];
  const exercises = new Map(state.exercises.map(e => [e.id, e]));
  return {
    workouts,
    weights,
    plan,
    exercises,
    range: report === 'plan' ? undefined : range,
  };
}

type Data = ReturnType<typeof selectReport>;

export function reportSheets(
  { workouts, weights, plan, exercises, range }: Data,
  excel: boolean,
) {
  const sheets: Sheet[] = [];
  const details = (id: string) => {
    const e = exercises.get(id);
    return [id, e?.name ?? '', e?.muscle ?? '', Number(!!e?.archived)];
  };
  const exerciseColumns = ['exercise_id', 'exercise', 'muscle', 'archived'];
  if (workouts.length) {
    sheets.push({
      name: 'Workouts',
      columns: [
        'date',
        'workout',
        'workout_id',
        'started_at_utc',
        'finished_at_utc',
        'routine_id',
        'exercise_order',
        'workout_exercise_id',
        ...exerciseColumns,
        'target_reps',
        'set_order',
        'set_id',
        'weight_kg',
        'reps',
      ],
      rows: workouts.flatMap(w =>
        w.exercises.flatMap((e, i) =>
          e.sets.map((s, j) => [
            dateKey(w.startedAt),
            w.name,
            w.id,
            new Date(w.startedAt).toISOString(),
            w.finishedAt == null ? '' : new Date(w.finishedAt).toISOString(),
            w.routineId ?? '',
            i + 1,
            e.id,
            ...details(e.exerciseId),
            e.targetReps ?? '',
            j + 1,
            s.id,
            s.weight,
            s.reps,
          ]),
        ),
      ),
    });
  }
  if (weights.length) {
    sheets.push({
      name: 'BodyWeight',
      columns: ['date', 'weight_kg'],
      rows: weights.map(w => [w.date, w.kg]),
    });
  }
  if (plan.length) {
    sheets.push({
      name: 'WeeklyPlan',
      columns: [
        'day_order',
        'day',
        'routine_id',
        'exercise_order',
        'routine_exercise_id',
        ...exerciseColumns,
        'sets',
        'target_reps',
      ],
      rows: plan.flatMap((day, i) => {
        const prefix = [i + 1, day.name, day.id];
        if (!day.exercises.length)
          return [[...prefix, '', '', '', '', '', '', '', '']];
        return day.exercises.map((e, j) => [
          ...prefix,
          j + 1,
          e.id,
          ...details(e.exerciseId),
          e.sets,
          e.reps,
        ]);
      }),
    });
  }
  if (excel && sheets.length) {
    sheets.push({
      name: 'Metadata',
      columns: ['schema', 'version', 'history_from', 'history_to'],
      rows: [['GymTracker', 1, range?.from ?? '', range?.to ?? '']],
    });
  }
  return sheets;
}

export function workbookBase64(sheets: Sheet[]): string {
  const book = utils.book_new();
  for (const { name, columns, rows } of sheets) {
    const sheet = utils.aoa_to_sheet([columns, ...rows]);
    sheet['!cols'] = columns.map(c => ({ wch: c.endsWith('_utc') ? 28 : 20 }));
    if (sheet['!ref']) sheet['!autofilter'] = { ref: sheet['!ref'] };
    utils.book_append_sheet(book, sheet, name);
  }
  return write(book, { type: 'base64', bookType: 'xlsx', compression: true });
}

export function csvText({ columns, rows }: Sheet) {
  const quote = (value: string | number) => {
    const text = String(value);
    const prefix = /^[\t\r\n]|^\s*[=+@-]/.test(text) ? "'" : '';
    return `"${prefix}${text.replace(/"/g, '""')}"`;
  };
  return (
    '\uFEFF' +
    [columns, ...rows].map(row => row.map(quote).join(',')).join('\r\n')
  );
}

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function reportHtml(
  { workouts, weights, plan, exercises, range }: Data,
  i18n: I18n,
) {
  const { t, weight, exerciseName, lang, formatKg } = i18n;
  const name = (id: string) => {
    const exercise = exercises.get(id);
    return exercise ? exerciseName(exercise) : t('workout.deletedExercise');
  };
  const table = (columns: string[], rows: (string | number)[][]) =>
    `<table><thead><tr>${columns
      .map(c => `<th>${escapeHtml(c)}</th>`)
      .join('')}</tr></thead>
    <tbody>${rows
      .map(
        row =>
          `<tr>${row
            .map(c => `<td><bdi>${escapeHtml(c)}</bdi></td>`)
            .join('')}</tr>`,
      )
      .join('')}</tbody></table>`;
  const sections: string[] = [];
  if (workouts.length) {
    const volume = workouts.reduce((sum, w) => sum + workoutVolume(w), 0);
    sections.push(
      `<h2>${t('history.workouts')} · ${workouts.length} &nbsp; / &nbsp; ${t(
        'history.lifted',
      )} · ${formatKg(volume)}</h2>`,
    );
    for (const w of workouts) {
      sections.push(
        `<h3><bdi>${escapeHtml(w.name)}</bdi> · <bdi>${dateKey(
          w.startedAt,
        )}</bdi></h3>`,
        table(
          [t('export.exercise'), '#', t('set.weight'), t('set.reps')],
          w.exercises.flatMap(e =>
            e.sets.map((s, i) => [
              name(e.exerciseId),
              i + 1,
              s.weight ? weight(Number(s.weight)) : '—',
              s.reps,
            ]),
          ),
        ),
      );
    }
  }
  if (weights.length) {
    sections.push(
      `<h2>${t('history.body')} · ${weights.length}</h2>`,
      table(
        [t('export.date'), t('set.weight')],
        weights.map(w => [w.date, weight(w.kg)]),
      ),
    );
  }
  if (plan.length) {
    sections.push(`<h2>${t('plan.weekly')}</h2>`);
    plan.forEach((day, i) => {
      sections.push(
        `<h3>${t('plan.day', { n: i + 1 })} · <bdi>${escapeHtml(
          day.name,
        )}</bdi></h3>`,
        table(
          [t('export.exercise'), t('editor.sets'), t('editor.targetReps')],
          day.exercises.map(e => [name(e.exerciseId), e.sets, e.reps]),
        ),
      );
    });
  }
  const period = range
    ? `<bdi>${range.from} — ${range.to}</bdi>`
    : t('export.allTime');
  return `<!doctype html><html lang="${lang}" dir="${
    lang === 'ar' ? 'rtl' : 'ltr'
  }">
  <head><meta charset="utf-8"><style>
    @page { margin: 14mm } * { -webkit-print-color-adjust: exact; }
    body { font: 14px sans-serif; color: #17181b; margin: 20px; overflow-wrap: anywhere }
    header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; break-inside: avoid; background: #17181b; color: white; padding: 22px 26px; border-radius: 14px; border-bottom: 5px solid #c6ff3d }
    .brand { display: flex; align-items: center; gap: 12px; color: #d7d9de; font-size: 13px }
    .brand svg { width: 64px; height: 64px }
    .brand strong { display: block; color: #c6ff3d; letter-spacing: 3px; font-size: 24px }
    h1 { margin: 0 0 6px; font-size: 26px }
    h2,h3 { break-after: avoid; page-break-after: avoid } h2 { background: #c6ff3d; padding: 12px; border-radius: 8px; font-size: 18px }
    table { width: 100%; border-collapse: collapse; margin-bottom: 22px }
    th,td { text-align: start; padding: 9px } th { background: #27292d; color: white }
    tr:nth-child(even) { background: #f0f3ed } tr { page-break-inside: avoid }
  </style></head><body><header>
    <div><h1>${t('export.report')}</h1>
    ${workouts.length || weights.length ? period : t('plan.weekly')}</div>
    <div class="brand" dir="ltr">${reportLogo}<div><strong>ADSO</strong>GymTracker</div></div>
  </header>${sections.join('')}</body></html>`;
}
