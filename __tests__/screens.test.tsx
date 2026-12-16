import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveDocuments } from '@react-native-documents/picker';
import BlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { Icon } from '../src/components/Icon';
import { MuscleMap } from '../src/components/MuscleMap';
import { createI18n } from '../src/i18n/core';
import { buildPlan, SPLITS } from '../src/plans';
import { initialState } from '../src/store';

const { t } = createI18n('en', false);

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const textOf = (r: ReactTestRenderer.ReactTestRenderer) =>
  JSON.stringify(r.toJSON());

let r!: ReactTestRenderer.ReactTestRenderer;
const render = async () => {
  await ReactTestRenderer.act(async () => {
    r = ReactTestRenderer.create(<App />);
  });
  return r;
};

beforeEach(() => AsyncStorage.clear());
afterEach(() => ReactTestRenderer.act(() => r.unmount()));

test('the center Start tab opens by default and invites the user to set up a plan', async () => {
  await render();
  const tabs = r.root.findAll(node => node.props.accessibilityRole === 'tab', {
    deep: false,
  });
  expect(tabs).toHaveLength(5);
  const start = tabs[Math.floor(tabs.length / 2)];
  expect(start.props).toMatchObject({
    accessibilityLabel: 'Start',
    accessibilityState: { selected: true },
  });
  expect(start.findByType(Icon).props.name).toBe('playOutline');
  expect(textOf(r)).toContain('Plan your training week');
});

function tap(label: string) {
  const button = r.root.find(
    n =>
      typeof n.props.onPress === 'function' &&
      (n.props.accessibilityLabel === label ||
        n.findAll(c => c.props.children === label).length > 0),
  );
  return ReactTestRenderer.act(async () => button.props.onPress());
}

function expectSelectedTab(label: string) {
  const tab = r.root.find(
    n =>
      n.props.accessibilityRole === 'tab' &&
      n.props.accessibilityLabel === label,
  );
  expect(tab.props.accessibilityState.selected).toBe(true);
}

test('Settings previews the plan before saving Excel or sharing the generated PDF', async () => {
  const routines = buildPlan(SPLITS[0], initialState.exercises, t);
  await AsyncStorage.setItem('gymtracker:v1', JSON.stringify({ routines }));
  await render();
  await tap('Settings');
  await tap('Export data');
  await tap('Weekly plan');
  await tap('Preview');
  expect(
    r.root.findAllByProps({ children: 'routine_exercise_id' }).length,
  ).toBeGreaterThan(0);
  expect(BlobUtil.fs.writeFile).toHaveBeenCalledWith(
    expect.stringMatching(/\.xlsx$/),
    expect.stringMatching(/^UEs/),
    'base64',
  );
  await tap('Save');
  expect(saveDocuments).toHaveBeenCalledWith(
    expect.objectContaining({
      sourceUris: [expect.stringMatching(/^file:\/\/\/cache\/.*\.xlsx$/)],
    }),
  );
  await tap('Close');
  await tap('PDF');
  await tap('Preview');
  expect(
    r.root.findAll(n => n.props.source?.uri === 'file:///cache/report.pdf'),
  ).toHaveLength(1);
  await tap('Share');
  expect(Share.open).toHaveBeenCalledWith(
    expect.objectContaining({
      url: 'file:///cache/report.pdf',
      type: 'application/pdf',
    }),
  );
});

test('plan setup returns to Start and choosing another day updates the workout', async () => {
  await render();
  await tap('Plan your training week');
  expectSelectedTab('Plan');
  await tap('6 days per week');
  await tap('USE THIS PLAN');
  expectSelectedTab('Start');
  const days = r.root
    .findByProps({ horizontal: true })
    .findAll(node => node.props.accessibilityRole === 'button', {
      deep: false,
    });
  expect(days).toHaveLength(6);
  await tap('Legs B');
  expect(days[5].props.accessibilityState.selected).toBe(true);
  expect(textOf(r)).toContain('START LEGS B');
  await tap('START LEGS B');
  expect(textOf(r)).toContain('Leg Press');
  expect(textOf(r)).toContain('Target 4 × 8-10');
});

test('starting from Plan keeps the live session safe when revisiting Plan', async () => {
  const routines = buildPlan(SPLITS[0], initialState.exercises, t);
  await AsyncStorage.setItem('gymtracker:v1', JSON.stringify({ routines }));
  await render();
  await tap('Plan');
  await tap('Start Push');
  expectSelectedTab('Start');
  await tap('Increase weight by 2.5 kg');
  await tap('Log set 1');
  await tap('Plan');
  expectSelectedTab('Plan');
  expect(
    r.root.findAll(
      n =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel?.startsWith('Start '),
    ),
  ).toHaveLength(0);
  await tap('Resume workout');
  expectSelectedTab('Start');
  expect(textOf(r)).toContain('Skip');
  expect(
    r.root.findByProps({ accessibilityLabel: 'Set 2 weight in kilograms' })
      .props.value,
  ).toBe('2.5');
});

test('long pressing a picker row previews library details without changing selection', async () => {
  await render();
  await tap('START WORKOUT');
  await tap('Add exercises');
  const row = () =>
    r.root.findAll(
      n => n.props.accessibilityRole === 'checkbox' && n.props.onLongPress,
    )[0];
  await ReactTestRenderer.act(async () => row().props.onLongPress());
  expect(r.root.findByProps({ children: 'No sessions yet' })).toBeDefined();
  expect(r.root.findAllByProps({ title: 'Add to workout' })).toHaveLength(0);
  await tap('Close');
  expect(row().props.accessibilityState.checked).toBe(false);
  await ReactTestRenderer.act(async () => row().props.onPress());
  await ReactTestRenderer.act(async () => row().props.onLongPress());
  await tap('Close');
  expect(row().props.accessibilityState.checked).toBe(true);
  await tap('Add (1)');
  expect(textOf(r)).toContain('Set 1 of 1');
});

test('creating a movement in the picker keeps it selected and clears conflicting filters', async () => {
  await render();
  await tap('START WORKOUT');
  await tap('Add exercises');
  await tap('Favorites');
  await tap('Create new exercise');
  await ReactTestRenderer.act(async () =>
    r.root
      .findByProps({ placeholder: 'Exercise name' })
      .props.onChangeText('My row'),
  );
  await tap('Back');
  await tap('Save');
  expect(
    r.root.findByProps({ placeholder: 'Exercise or muscle' }).props.value,
  ).toBe('My row');
  await tap('Clear search');
  await tap('Add (1)');
  expect(textOf(r)).toContain('My row');
  expect(textOf(r)).toContain('Set 1 of 1');
});

test('filtering by a supporting muscle opens details before any sessions', async () => {
  await render();
  await tap('Library');
  await ReactTestRenderer.act(async () =>
    r.root
      .find(n => n.props.placeholder === 'Exercise or muscle')
      .props.onChangeText('barbell bench press - medium grip'),
  );
  await tap('Muscles');
  await tap('Triceps');
  expect(r.root.findByType(MuscleMap).props.primary).toEqual(['triceps']);
  await tap('Show exercises · Triceps');
  expect(r.root.findByProps({ children: 'Secondary' })).toBeDefined();
  await tap('Barbell Bench Press - Medium Grip');
  expect(
    r.root.findByProps({ accessibilityLabel: 'Pause demo' }),
  ).toBeDefined();
  expect(r.root.findByType(MuscleMap).props).toMatchObject({
    primary: ['chest'],
    secondary: ['shoulders', 'triceps'],
  });
  expect(r.root.findByProps({ children: 'Shoulders, Triceps' })).toBeDefined();
  expect(r.root.findByProps({ children: 'No sessions yet' })).toBeDefined();
  await tap('Close');
  expect(r.root.findAllByType(MuscleMap)).toHaveLength(0);
});

test('home shows the plan days and starts the next one', async () => {
  const routines = buildPlan(SPLITS[0], initialState.exercises, t);
  await AsyncStorage.setItem('gymtracker:v1', JSON.stringify({ routines }));
  await render();
  const json = textOf(r);
  expect(json).toContain('START PUSH');
  expect(json).toContain('NEXT UP');
  expect(json).toContain('Legs');

  const start = r.root.find(
    n =>
      n.props.accessibilityRole === 'button' &&
      typeof n.props.onPress === 'function' &&
      n.findAll(c => c.props.children === 'START PUSH').length > 0,
  );
  await ReactTestRenderer.act(async () => start.props.onPress());
  expect(textOf(r)).toContain('Bench Press');
  expect(textOf(r)).toContain('Target 4 × 6-8');
});

describe('a started plan day', () => {
  const press = (label: string) =>
    r.root.find(
      n =>
        n.props.accessibilityRole === 'button' &&
        typeof n.props.onPress === 'function' &&
        n.findAll(c => c.props.children === label).length > 0,
    );

  const startPush = async () => {
    const routines = buildPlan(SPLITS[0], initialState.exercises, t);
    await AsyncStorage.setItem('gymtracker:v1', JSON.stringify({ routines }));
    await render();
    await ReactTestRenderer.act(async () =>
      press('START PUSH').props.onPress(),
    );
  };

  test('shows its name as text that cannot be edited', async () => {
    await startPush();
    expect(textOf(r)).toContain('"Push"');
    expect(
      r.root.findAll(n => n.props.accessibilityLabel === 'Workout name'),
    ).toHaveLength(0);
  });

  test('the exercise header toggles the muscle map while logging sets', async () => {
    await startPush();
    const toggle = () =>
      ReactTestRenderer.act(async () => press('Bench Press').props.onPress());
    await toggle();
    expect(r.root.findByType(MuscleMap).props.primary).toEqual(['chest']);
    expect(textOf(r)).toContain('Set 1 weight');
    await toggle();
    expect(r.root.findAllByType(MuscleMap)).toHaveLength(0);
    expect(textOf(r)).toContain('Target 4 × 6-8');
  });

  test('a workout thumbnail opens a demo without changing the sets', async () => {
    await startPush();
    const preview = r.root.find(
      n =>
        n.props.accessibilityLabel === 'View exercise demo for Bench Press' &&
        typeof n.props.onPress === 'function',
    );
    expect(textOf(r)).not.toContain('Pause demo');
    await ReactTestRenderer.act(async () => preview.props.onPress());
    expect(textOf(r)).toContain('Pause demo');
    await ReactTestRenderer.act(async () => press('Close').props.onPress());
    expect(textOf(r)).not.toContain('Pause demo');
    expect(textOf(r)).toContain('Target 4 × 6-8');
  });

  test('an empty workout can still be renamed', async () => {
    await render();
    await ReactTestRenderer.act(async () =>
      press('START WORKOUT').props.onPress(),
    );
    expect(
      r.root.findAll(n => n.props.accessibilityLabel === 'Workout name').length,
    ).toBeGreaterThan(0);
  });

  test('exercises can be reordered and the new order is kept', async () => {
    await startPush();
    const firstIndex = (s: string) => textOf(r).indexOf(s);
    // Plan order: Bench Press, then Incline Dumbbell Press
    expect(firstIndex('Bench Press')).toBeLessThan(
      firstIndex('Incline Dumbbell Press'),
    );

    await ReactTestRenderer.act(async () => press('Reorder').props.onPress());
    expect(
      r.root.findAll(n => n.props.testID?.startsWith('drag-handle-')).length,
    ).toBeGreaterThan(0);
    // Set inputs are hidden while reordering
    expect(textOf(r)).not.toContain('Set 1 weight');

    // Same action a screen reader uses to move a row down
    const row = r.root.find(
      n =>
        typeof n.props.onAccessibilityAction === 'function' &&
        String(n.props.accessibilityLabel).startsWith('Bench Press'),
    );
    await ReactTestRenderer.act(async () =>
      row.props.onAccessibilityAction({
        nativeEvent: { actionName: 'moveDown' },
      }),
    );
    expect(firstIndex('Incline Dumbbell Press')).toBeLessThan(
      firstIndex('Bench Press'),
    );

    // Leaving reorder mode shows the exercises in the new order
    await ReactTestRenderer.act(async () => press('Done').props.onPress());
    expect(textOf(r)).toContain('Set 1 weight');
    expect(firstIndex('Incline Dumbbell Press')).toBeLessThan(
      firstIndex('Bench Press'),
    );
  });
});

describe('day editor', () => {
  const buttons = (label: string) =>
    r.root.findAll(
      n =>
        n.props.accessibilityRole === 'button' &&
        typeof n.props.onPress === 'function' &&
        n.findAll(c => c.props.children === label).length > 0,
    );

  const handles = () =>
    r.root.findAll(
      n =>
        typeof n.props.onAccessibilityAction === 'function' &&
        String(n.props.accessibilityLabel).startsWith('Reorder '),
    );

  /** Exercise names in the editor, top to bottom. */
  const editorOrder = () =>
    Array.from(
      new Set(
        handles().map(
          n => /^Reorder (.*)\. Drag/.exec(n.props.accessibilityLabel)![1],
        ),
      ),
    );

  const handle = (name: string) =>
    handles().find(n =>
      n.props.accessibilityLabel.startsWith(`Reorder ${name}.`),
    )!;

  const move = (name: string, actionName: 'moveUp' | 'moveDown') =>
    ReactTestRenderer.act(async () =>
      handle(name).props.onAccessibilityAction({ nativeEvent: { actionName } }),
    );

  const openPushEditor = async () => {
    const routines = buildPlan(SPLITS[0], initialState.exercises, t);
    await AsyncStorage.setItem('gymtracker:v1', JSON.stringify({ routines }));
    await render();
    // First "Edit" on the home screen belongs to the Push day
    await ReactTestRenderer.act(async () => buttons('Edit')[0].props.onPress());
  };

  const PUSH = [
    'Bench Press',
    'Incline Dumbbell Press',
    'Overhead Press',
    'Lateral Raise',
    'Tricep Pushdown',
  ];

  test('has a drag handle on every exercise instead of move-up buttons', async () => {
    await openPushEditor();
    expect(editorOrder()).toEqual(PUSH);
    // The touch handlers that start a drag live on the handle
    expect(handles()[0].props.onStartShouldSetResponder).toBeDefined();
    expect(
      r.root.findAll(n =>
        String(n.props.accessibilityLabel).startsWith('Move '),
      ),
    ).toHaveLength(0);
  });

  test('moving an exercise changes the saved order', async () => {
    await openPushEditor();
    await move('Bench Press', 'moveDown');
    expect(editorOrder()).toEqual([
      'Incline Dumbbell Press',
      'Bench Press',
      ...PUSH.slice(2),
    ]);

    // Saving returns home, where the plan lists the new order
    await ReactTestRenderer.act(async () => buttons('Save')[0].props.onPress());
    expect(handles()).toHaveLength(0);
    expect(textOf(r)).toContain(
      'Incline Dumbbell Press · Bench Press · Overhead Press',
    );
  });

  test('cancelling discards the new order', async () => {
    await openPushEditor();
    await move('Bench Press', 'moveDown');
    await ReactTestRenderer.act(async () =>
      buttons('Cancel')[0].props.onPress(),
    );
    expect(handles()).toHaveLength(0);
    expect(textOf(r)).toContain(
      'Bench Press · Incline Dumbbell Press · Overhead Press',
    );
  });

  test('the first exercise cannot move up and the last cannot move down', async () => {
    await openPushEditor();
    await move('Bench Press', 'moveUp');
    await move('Tricep Pushdown', 'moveDown');
    expect(editorOrder()).toEqual(PUSH);
  });

  test('an exercise can travel several slots through repeated moves', async () => {
    await openPushEditor();
    await move('Tricep Pushdown', 'moveUp');
    await move('Tricep Pushdown', 'moveUp');
    await move('Tricep Pushdown', 'moveUp');
    expect(editorOrder()).toEqual([
      'Bench Press',
      'Tricep Pushdown',
      'Incline Dumbbell Press',
      'Overhead Press',
      'Lateral Raise',
    ]);
  });
});
