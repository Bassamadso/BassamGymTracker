import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Alert, Linking, NativeModules, Vibration } from 'react-native';
import Renderer, { act } from 'react-test-renderer';
import App from '../App';
import { MuscleMap } from '../src/components/MuscleMap';
import { createI18n } from '../src/i18n/core';
import { buildPlan, estimatedMinutes, SPLITS } from '../src/plans';
import { initialState, reducer } from '../src/store';
import { Workout } from '../src/types';
import { startOfWeek, weeklyStreak, weeklyTotals } from '../src/utils';
import { summarizeWorkout } from '../src/workoutSummary';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const { t } = createI18n('en', false);
const routines = buildPlan(SPLITS[0], initialState.exercises, t);
const bench = routines[0].exercises[0];
const shortPlan = [
  {
    ...routines[0],
    exercises: [{ ...bench, sets: 2 }, routines[0].exercises[1]],
  },
  routines[1],
];
const session = (startedAt: number, weight = '60'): Workout => ({
  id: String(startedAt),
  name: 'Push',
  routineId: shortPlan[0].id,
  startedAt,
  finishedAt: startedAt + 60000,
  exercises: [
    {
      id: 'bench' + startedAt,
      exerciseId: bench.exerciseId,
      sets: [{ id: 's' + startedAt, weight, reps: '6', done: true }],
    },
  ],
});

test('weekly totals include empty weeks and split sessions at local Monday midnight', () => {
  const monday = new Date(2026, 0, 5).getTime();
  const workout = session(monday);
  workout.exercises[0].sets.push({
    id: 'skipped',
    weight: '100',
    reps: '5',
    done: false,
  });
  const weeks = weeklyTotals(
    [
      session(monday + 1, '50'),
      workout,
      session(monday - 1),
      session(new Date(2025, 9, 1).getTime()),
    ],
    monday + 60001,
  );
  expect(weeks).toHaveLength(8);
  expect(weeks.slice(0, 6).every(w => w.workouts === 0)).toBe(true);
  expect(weeks[6]).toMatchObject({ workouts: 1, sets: 1, volume: 360 });
  expect(weeks[7]).toEqual({
    start: monday,
    workouts: 2,
    sets: 2,
    volume: 660,
  });
});

describe('training flow', () => {
  let ui: Renderer.ReactTestRenderer;
  const start = async (history: Workout[] = [], plan = shortPlan) => {
    await AsyncStorage.setItem(
      'gymtracker:v1',
      JSON.stringify({ routines: plan, history }),
    );
    await act(async () => {
      ui = Renderer.create(<App />);
    });
  };
  const page = () =>
    ui.root
      .findAll(node => typeof node.type === 'string')
      .flatMap(node => node.children.filter(child => typeof child === 'string'))
      .join(' ');
  const press = async (label: string) => {
    const node = ui.root.find(
      n =>
        typeof n.props.onPress === 'function' &&
        (n.props.accessibilityLabel === label ||
          n.findAll(child => child.props.children === label).length > 0),
    );
    await act(async () => node.props.onPress());
  };
  const input = (key: string) =>
    ui.root.find(
      n =>
        n.props.accessibilityLabel === key &&
        typeof n.props.onChangeText === 'function',
    );
  const enter = async (label: string, value: string) => {
    await act(async () => input(label).props.onChangeText(value));
  };
  beforeEach(() => AsyncStorage.clear());

  test('weigh-ins can be backfilled, corrected and removed without workouts', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(new Date(2026, 0, 7, 12).getTime());
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await start();
    await press('History');
    await press('Body weight');
    await press('Log weight');
    await enter('Weight (kg)', '0');
    await press('Save');
    expect(alert).toHaveBeenCalledWith('Enter a valid weight');
    await enter('Weight (kg)', '٧١٫٥');
    await press('Save');
    await press('Log weight');
    const { formatDate } = createI18n('en', false);
    const monday = formatDate(new Date(2026, 0, 5).getTime());
    await press(`${monday} 2026`);
    await enter('Weight (kg)', '70');
    await press('Save');
    await press('Weekly average');
    expect(page()).toContain('70.75 kg');
    expect(page()).toContain('+1.5');
    await press(monday);
    await enter('Weight (kg)', '71');
    await press('Save');
    expect(page()).toContain('71.25 kg');
    await press(monday);
    await press('Delete');
    await act(async () => alert.mock.calls[1][2]?.[1].onPress?.());
    expect(page()).not.toContain('71.25 kg');
    expect(page()).toContain('71.5 kg');
  });

  test('calendar groups local dates and exercise charts combine repeated movements per workout', async () => {
    const jan = new Date(2026, 0, 1).getTime();
    const latest = session(jan);
    latest.exercises.push({ ...session(jan + 1, '20').exercises[0] });
    await start([latest, { ...session(jan - 1), name: 'December session' }]);
    await press('History');
    await press('Calendar');
    expect(page()).not.toContain('December session');
    await press('Previous month');
    const { formatDate } = createI18n('en', false);
    await press(`${formatDate(jan - 1)} 2025`);
    expect(page()).toContain('December session');
    await press('Exercises');
    await press('Volume');
    expect(page()).toContain('2 sessions');
    expect(page()).toContain('480');
    await press(`${formatDate(jan - 1)}, Volume: 360 kg`);
    expect(page()).toContain('360 kg');
    await press('Reps');
    expect(
      ui.root.findByProps({
        accessibilityLabel: `${formatDate(jan - 1)}, Reps: 6`,
      }).props.accessibilityState.selected,
    ).toBe(true);
    await press(`${formatDate(jan)}, Reps: 12`);
    expect(page()).toContain('12');
  });

  test('history inspects a previous week and opens the filtered record workout', async () => {
    const monday = startOfWeek(Date.now());
    const previous = monday - 1;
    const { formatDateShort } = createI18n('en', false);
    await start([
      { ...session(monday, '50'), name: 'Latest' },
      { ...session(previous, '70'), name: 'Record day' },
      { ...session(previous - 100000, '60'), name: 'Baseline' },
    ]);
    await press('History');
    const week = `Week of ${formatDateShort(startOfWeek(previous))}`;
    await press(`${week}, Volume: 780 kg`);
    expect(page()).toContain(week);
    await press('Sets');
    expect(
      ui.root.findByProps({ accessibilityLabel: `${week}, Sets: 2` }).props
        .accessibilityState.selected,
    ).toBe(true);
    await press('PRs only');
    expect(page()).not.toContain('Latest');
    await press('Record day');
    expect(page()).toContain('70');
    await press('Close');
    await press('PRs only');
    expect(page()).toContain('Latest');
  });
  afterEach(() => {
    jest.restoreAllMocks();
    return act(() => ui.unmount());
  });

  test('pound entry keeps decimals and converts the same workout back to kg', async () => {
    await start();
    await press('START PUSH');
    await press('Settings');
    await press('lb');
    await press('Start');
    await enter('Set 1 weight in pounds', '100.');
    expect(input('Set 1 weight in pounds').props.value).toBe('100.');
    await press('Log set 1');
    expect(page()).toContain('600 lb');
    await press('Settings');
    await press('kg');
    await press('Start');
    expect(input('Set 2 weight in kilograms').props.value).toBe('45.359');
    expect(page()).toContain('272 kg');
  });

  test('undo restores a deleted set with its entered weight and position', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await start();
    await press('START PUSH');
    await enter('Set 1 weight in kilograms', '42.5');
    await press('All sets');
    await press('Set 1. Tap to remove');
    await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
    expect(page()).toContain('Set 1 of 1');
    await press('Undo deletion of set 1');
    expect(page()).toContain('Set 1 of 2');
    expect(input('Set 1 weight in kilograms').props.value).toBe('42.5');
  });

  test('favorites, equipment and recent filters work together when adding from Library', async () => {
    await start([session(Date.now() - 100000)]);
    await press('START PULL');
    await press('Library');
    await press('Recently used');
    await press('Barbell');
    await press('Bench Press');
    await press('Add to favorites');
    expect(
      ui.root.findByProps({ accessibilityLabel: 'Remove from favorites' }).props
        .accessibilityState.selected,
    ).toBe(true);
    await press('Close');
    await press('Favorites');
    await press('Bench Press');
    await press('Add to workout');
    expect(
      ui.root.findByProps({ accessibilityLabel: 'Start' }).props
        .accessibilityState.selected,
    ).toBe(true);
    await press('Library');
    expect(
      ui.root.findByProps({ accessibilityLabel: 'Library' }).props
        .accessibilityState.selected,
    ).toBe(true);
    const row = ui.root.find(
      n =>
        typeof n.props.onPress === 'function' &&
        typeof n.props.onLongPress === 'function' &&
        n.findAll(c => c.props.children === 'Bench Press').length > 0,
    );
    await act(async () => row.props.onPress());
    expect(page()).toContain('already added');
  });

  test('swapping an unstarted lift keeps its prescription but not its weight', async () => {
    await start();
    await press('START PUSH');
    await enter('Set 1 weight in kilograms', '60');
    await press('Swap exercise');
    await press('Dumbbell');
    await act(async () =>
      ui.root
        .find(n => n.props.placeholder === 'Exercise or muscle')
        .props.onChangeText('Chest Fly'),
    );
    await press('Chest Fly');
    await press('Done');
    expect(page()).toContain('Chest Fly');
    expect(page()).toContain('Set 1 of 2');
    expect(input('Set 1 weight in kilograms').props.value).toBe('');
  });

  test('logging carries values forward, advances, and can undo across exercises', async () => {
    await start();
    expect(page()).toContain('About 10 min');
    expect(page()).not.toContain('This week');
    await press('START PUSH');
    await enter('Set 1 weight in kilograms', '٦٠');
    await press('Increase weight by 2.5 kg');
    await press('Increase reps');
    await press('Log set 1');
    expect(input('Set 2 weight in kilograms').props.value).toBe('62.5');
    expect(input('Set 2 reps').props.value).toBe('7');
    expect(page()).toContain('Skip');
    expect(ui.root.findByProps({ title: 'Log set 2' }).props.disabled).toBe(
      true,
    );
    await press('Skip');
    expect(ui.root.findByProps({ title: 'Log set 2' }).props.disabled).toBe(
      false,
    );
    await press('Log set 2');
    expect(page()).toContain('Set 1 of 3');
    await press('History');
    await press('Start');
    await press('Undo · Bench Press');
    expect(page()).toContain('Set 2 of 2');
    expect(page()).not.toContain('Skip');
    await press('Finish');
    expect(page()).toContain('4 unlogged sets');
    expect(ui.root.findByType(MuscleMap).props.primary).toEqual(['chest']);
    await press('Keep going');
    await press('Log set 2');
    await press('Finish');
    await press('Save workout');
    expect(page()).toContain('START PULL');
    expect(page()).toContain('1 / 2 workouts');
    await press('History');
    expect(page()).toContain('875 kg');
    expect(page()).not.toContain('Incline Dumbbell Press');
  });

  test('edits do not create sets, restart rest, or affect saved records until confirmed', async () => {
    const pull = {
      ...session(10000),
      routineId: shortPlan[1].id,
      name: 'Pull',
      exercises: [],
    };
    await start([pull, session(9000)]);
    await press('START PUSH');
    await press('Log set 1');
    await press('Skip');
    await press('All sets');
    await press('Edit set 1');
    await enter('Set 1 weight in kilograms', '70');
    await press('Cancel');
    await press('All sets');
    await press('Edit set 1');
    expect(input('Set 1 weight in kilograms').props.value).toBe('60');
    await enter('Set 1 weight in kilograms', '65');
    await press('Save');
    expect(page()).not.toContain('Skip');
    expect(input('Set 2 weight in kilograms').props.value).toBe('65');
    await press('Finish');
    expect(page()).toContain('New personal records');
    expect(page()).toContain('65 kg · Previous best 60 kg');
    expect(page()).toContain('+30 kg');
    await press('Keep going');
    expect(page()).toContain('Set 2 of 2');
  });

  test('rejects empty and zero weights when logging or correcting a set', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await start();
    await press('START PUSH');
    for (const weight of ['', '0', '٠٫٠']) {
      await enter('Set 1 weight in kilograms', weight);
      await press('Log set 1');
      expect(alert).toHaveBeenLastCalledWith(
        'Enter a weight greater than zero',
      );
      expect(page()).not.toContain('Skip');
    }
    await enter('Set 1 weight in kilograms', '2.5');
    await press('Log set 1');
    await press('All sets');
    await press('Edit set 1');
    await enter('Set 1 weight in kilograms', '0');
    alert.mockClear();
    await press('Save');
    expect(alert).toHaveBeenCalledWith('Enter a weight greater than zero');
    expect(page()).toContain('Save');
  });

  test('lock-screen timers follow rest adjustments, skip, undo and save', async () => {
    const sync = NativeModules.WorkoutTimer.sync as jest.Mock;
    const dates = () => sync.mock.calls.at(-1)?.slice(0, 2);
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now);
    await start();
    expect(dates()).toEqual([0, 0]);
    await press('START PUSH');
    expect(dates()).toEqual([now, 0]);
    expect(sync.mock.calls.at(-1)?.[2]).toBe('Let’s get moving!');
    await press('Increase weight by 2.5 kg');
    await press('Log set 1');
    expect(sync).toHaveBeenLastCalledWith(
      now,
      now + 90000,
      'Every rep counts!',
      'Nice set! Rest up',
      'Rest’s over. You’ve got this!',
      expect.objectContaining({ logged: 1, floating: true }),
    );
    await press('Add 15 seconds');
    expect(dates()).toEqual([now, now + 105000]);
    await press('Subtract 15 seconds');
    expect(dates()).toEqual([now, now + 90000]);
    await press('Undo');
    expect(dates()).toEqual([now, 0]);
    await press('Log set 1');
    await press('Skip');
    expect(dates()).toEqual([now, 0]);
    await press('Finish');
    await press('Save workout');
    expect(dates()).toEqual([0, 0]);
    expect(page()).toContain('You did it! Workout saved.');
    expect(sync.mock.calls.at(-1)?.[5].floating).toBe(false);
  });

  test('mini timer setup opens Android settings only on request', async () => {
    const open = NativeModules.WorkoutTimer.openOverlaySettings as jest.Mock;
    open.mockClear();
    await start();
    await press('Settings');
    expect(open).not.toHaveBeenCalled();
    await press('Set up mini timer');
    expect(open).toHaveBeenCalledTimes(1);
  });

  test('mini timer gestures replace setup once overlay access is granted', async () => {
    NativeModules.WorkoutTimer.canDrawOverlays.mockResolvedValueOnce(true);
    await start();
    await press('Settings');
    expect(page()).toContain('Tap the timer to return to your workout');
    expect(page()).toContain('release when it turns red');
    expect(page()).not.toContain('Set up mini timer');
  });

  test('a mini timer tap returns to the active workout from another tab', async () => {
    const listen = jest.mocked(Linking.addEventListener);
    listen.mockClear();
    await start();
    await press('START PUSH');
    await press('Settings');
    expect(page()).toContain('Resume workout');
    const [event, onUrl] = listen.mock.calls[0];
    expect(event).toBe('url');
    await act(async () => {
      onUrl({ url: 'gymtracker://workout' });
    });
    expect(page()).not.toContain('Resume workout');
    expect(page()).toContain('Log set 1');
  });

  test('floating progress tracks set edits and can be disabled without losing rest', async () => {
    const sync = NativeModules.WorkoutTimer.sync as jest.Mock;
    const progress = () => sync.mock.calls.at(-1)?.[5];
    await start([], [{ ...shortPlan[0], exercises: [{ ...bench, sets: 2 }] }]);
    expect(progress().floating).toBe(false);
    await press('START PUSH');
    expect(progress()).toMatchObject({ logged: 0, total: 2, floating: true });
    await press('Increase weight by 2.5 kg');
    await press('Log set 1');
    expect(progress()).toMatchObject({ logged: 1, total: 2 });
    const deadline = sync.mock.calls.at(-1)?.[1];
    await press('Settings');
    const toggle = () =>
      ui.root.findByProps({ accessibilityLabel: 'Floating workout timer' });
    expect(toggle().props.value).toBe(true);
    await act(async () => toggle().props.onValueChange(false));
    expect(page()).not.toContain('Set up mini timer');
    expect(progress().floating).toBe(false);
    expect(sync.mock.calls.at(-1)?.[1]).toBe(deadline);
    await act(async () => toggle().props.onValueChange(true));
    await press('Start');
    await press('Undo');
    expect(progress()).toMatchObject({ logged: 0, total: 2, floating: true });
    await press('Add set');
    expect(progress()).toMatchObject({ logged: 0, total: 3 });
  });

  test('encouragement follows the remaining sets, including after undo', async () => {
    const sync = NativeModules.WorkoutTimer.sync as jest.Mock;
    const messages = () => sync.mock.calls.at(-1)?.slice(2, 5);
    await start([], [{ ...shortPlan[0], exercises: [{ ...bench, sets: 2 }] }]);
    await press('START PUSH');
    await press('Increase weight by 2.5 kg');
    await press('Log set 1');
    expect(messages()).toEqual([
      'One set to go!',
      'Nice set! Rest up',
      'Rest’s over. Let’s finish strong!',
    ]);
    await press('Skip');
    await press('Log set 2');
    expect(messages()).toEqual([
      'Great work! All sets done',
      'Rest up. You earned it!',
      'Rest’s over. Great work today!',
    ]);
    await press('Undo');
    expect(messages()?.[0]).toBe('One set to go!');
  });

  test('a heavier set celebrates a personal best only once at that weight', async () => {
    await start([session(Date.now() - 86400000)], [shortPlan[0]]);
    await press('START PUSH');
    await enter('Set 1 weight in kilograms', '65');
    await press('Log set 1');
    expect(page()).toContain('New personal best!');
    await press('Skip');
    expect(page()).not.toContain('New personal best!');
    expect(page()).not.toContain('Ready for your next set?');
    await enter('Set 2 weight in kilograms', '65');
    await press('Log set 2');
    expect(page()).not.toContain('New personal best!');
    expect(page()).toContain('Another set down. Nice work!');
  });

  test('turning off vibration keeps the visual prompts and timer active', async () => {
    const buzz = jest.spyOn(Vibration, 'vibrate').mockClear();
    await start();
    await press('Settings');
    const toggle = () =>
      ui.root.findByProps({ accessibilityLabel: 'Workout vibration' });
    expect(toggle().props.value).toBe(true);
    await act(async () => toggle().props.onValueChange(false));
    expect(toggle().props.value).toBe(false);
    await press('Start');
    await press('START PUSH');
    await press('Increase weight by 2.5 kg');
    jest.useFakeTimers();
    try {
      await press('Log set 1');
      expect(page()).toContain('Great set! Keep it up!');
      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(page()).toContain('Catch your breath. You earned it.');
      await act(async () => {
        jest.advanceTimersByTime(86000);
      });
      expect(page()).toContain('Ready for your next set?');
      expect(buzz).not.toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(page()).not.toContain('Ready for your next set?');
    } finally {
      jest.useRealTimers();
    }
  });

  test('logging unlocks automatically when rest ends', async () => {
    const buzz = jest.spyOn(Vibration, 'vibrate').mockClear();
    await start();
    await press('START PUSH');
    await press('Increase weight by 2.5 kg');
    jest.useFakeTimers();
    try {
      await press('Log set 1');
      const disabled = () =>
        ui.root.findByProps({ title: 'Log set 2' }).props.disabled;
      expect(disabled()).toBe(true);
      await act(async () => {
        jest.advanceTimersByTime(90000);
      });
      expect(disabled()).toBe(false);
      expect(buzz.mock.calls).toEqual([[15], [[0, 250, 120, 250]]]);
      expect(NativeModules.WorkoutTimer.sync).toHaveBeenLastCalledWith(
        expect.any(Number),
        0,
        'Every rep counts!',
        'Nice set! Rest up',
        'Rest’s over. You’ve got this!',
        expect.objectContaining({ logged: 1, floating: true }),
      );
    } finally {
      jest.useRealTimers();
    }
  });

  test('requires positive reps and at least one logged set', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await start();
    await press('START PUSH');
    await enter('Set 1 reps', '0');
    await press('Log set 1');
    expect(alert).toHaveBeenLastCalledWith(
      'How many reps?',
      expect.any(String),
    );
    await press('Finish');
    expect(alert).toHaveBeenLastCalledWith(
      'No completed sets',
      expect.any(String),
    );
    expect(page()).not.toContain('Save workout');
  });

  test('Arabic supports logging and saving via the translated review', async () => {
    await AsyncStorage.setItem('gymtracker:lang', 'ar');
    await start();
    await press('ابدأ Push');
    await enter('وزن المجموعة 1 بالكيلوجرام', '٦٠');
    await press('سجّل المجموعة 1');
    expect(NativeModules.WorkoutTimer.sync).toHaveBeenLastCalledWith(
      expect.any(Number),
      expect.any(Number),
      'كل تكرار يقرّبك من هدفك!',
      'أحسنت! خذ وقتك للراحة',
      'انتهت الراحة. أنت قدّها!',
      expect.objectContaining({
        setsLabel: 'المجموعات',
        restLabel: 'راحة',
        workoutLabel: 'تمرين',
      }),
    );
    await press('إنهاء');
    expect(page()).toContain('ملخص التمرين');
    expect(page()).toContain('العضلات التي درّبتها');
    await press('حفظ التمرين');
    expect(page()).toContain('ابدأ Pull');
  });
});

test('one streak week per calendar week, with the current week still open', () => {
  const day = (date: number) => new Date(2026, 0, date, 12).getTime();
  const history = [5, 4, 3, -4, -18].map(date => session(day(date)));
  expect(weeklyStreak(history, day(12))).toBe(3);
  expect(weeklyStreak(history, day(19))).toBe(0);
  expect(weeklyStreak([session(day(13)), ...history], day(13))).toBe(4);
  expect(weeklyStreak([], day(13))).toBe(0);
});

test('estimated duration responds to programmed sets and rest length', () => {
  expect(estimatedMinutes(routines[0], 90)).toBe(40);
  expect(estimatedMinutes(routines[0], 30)).toBe(25);
});

test('the store rejects invalid loads and repeated logs while resting', () => {
  const state = reducer(
    { ...initialState, routines },
    { type: 'startRoutine', id: routines[0].id },
  );
  const exercise = state.active!.exercises[0];
  const first = { workoutExerciseId: exercise.id, setId: exercise.sets[0].id };
  const log = { type: 'logSet' as const, ...first };
  const prepare = (weight: string) =>
    reducer(state, {
      type: 'updateSet',
      ...first,
      patch: { weight, reps: '6' },
    });
  for (const weight of ['', '0', '-1', 'Infinity', '.']) {
    const invalid = prepare(weight);
    expect(reducer(invalid, log)).toBe(invalid);
  }
  const resting = reducer(prepare('60'), log);
  expect(resting.rest).toBeTruthy();
  const next = { ...log, setId: exercise.sets[1].id };
  expect(reducer(resting, next)).toBe(resting);
  const ready = reducer(resting, { type: 'stopRest' });
  expect(reducer(ready, next).active!.exercises[0].sets[1].done).toBe(true);
});

test('history and pre-entered values take priority over copied sets', () => {
  const prior = session(1000);
  prior.exercises[0].sets.push({
    id: 's2',
    weight: '45',
    reps: '12',
    done: true,
  });
  const state = reducer(
    { ...initialState, routines, history: [prior] },
    { type: 'startRoutine', id: routines[0].id },
  );
  const [e] = state.active!.exercises;
  const log = {
    type: 'logSet' as const,
    workoutExerciseId: e.id,
    setId: e.sets[0].id,
  };
  const logged = reducer(state, log);
  expect(logged.active!.exercises[0].sets[1]).toMatchObject({
    weight: '45',
    reps: '12',
    done: false,
  });
  expect(reducer(logged, log)).toBe(logged);
  const updated = reducer(
    { ...state, history: [] },
    {
      type: 'updateSet',
      workoutExerciseId: e.id,
      setId: e.sets[1].id,
      patch: { weight: '80' },
    },
  );
  expect(reducer(updated, log).active!.exercises[0].sets[1].weight).toBe('80');
});

test('summary compares the matching session, checks lifetime records and removes overlapping secondary targets', () => {
  const find = (id: string) => initialState.exercises.find(ex => ex.id === id);
  const workout = session(5000, '70');
  workout.exercises.push({
    ...workout.exercises[0],
    id: 'press',
    exerciseId: 'default-15',
  });
  const recent = { ...session(4000, '90'), routineId: 'another' };
  const previous = session(3000, '60');
  const result = summarizeWorkout(workout, [recent, previous], find);
  expect(result.previous).toBe(previous);
  expect(result.records).toHaveLength(0);
  expect(result.muscles.primary).toEqual(['chest', 'shoulders']);
  expect(result.muscles.secondary).not.toContain('shoulders');
  expect(result.muscles.secondary.filter(m => m === 'triceps')).toHaveLength(1);
  const custom = { ...workout, routineId: undefined };
  expect(summarizeWorkout(custom, [recent], find).delta).toBeUndefined();
  const match = { ...custom, exercises: [...custom.exercises].reverse() };
  expect(summarizeWorkout(custom, [recent, match], find).delta).toBe(0);
});
