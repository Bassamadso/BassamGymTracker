import React from 'react';
import { AccessibilityInfo, Image, StyleSheet } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { ExerciseDemo } from '../src/components/ExerciseDemo';
import { EXERCISE_CATALOG } from '../src/exerciseCatalog';
import { exerciseDemo } from '../src/exerciseDemos';
import { exerciseImageUrl } from '../src/exerciseImages';
import { initialState } from '../src/store';
import type { Exercise } from '../src/types';

const bench: Exercise = {
  id: 'default-0',
  name: 'Bench Press',
  muscle: 'Chest',
};
const bike: Exercise = { id: 'db-Air_Bike', name: 'Air Bike', muscle: 'Core' };

test('bundled GIFs cover common lifts and their catalog aliases', () => {
  const demos = EXERCISE_CATALOG.filter(([id, name]) =>
    exerciseDemo({ id, name }),
  );
  expect(demos).toHaveLength(48);
  const starters = initialState.exercises.filter(e =>
    e.id.startsWith('default-'),
  );
  expect(starters.filter(exerciseDemo)).toHaveLength(21);
  expect(exerciseDemo(bench)).toBe(
    exerciseDemo({
      id: 'db-Barbell_Bench_Press_-_Medium_Grip',
      name: 'Barbell Bench Press - Medium Grip',
    }),
  );
  expect(exerciseDemo(bike)).toBeUndefined();
  expect(exerciseImageUrl(bike, 1)).toMatch(/Air_Bike\/1\.jpg$/);
});

describe('exercise preview', () => {
  let screen: ReactTestRenderer;
  const render = async (exercise: Exercise) => {
    await act(async () => {
      screen = create(<ExerciseDemo exercise={exercise} />);
    });
  };
  const photos = () => screen.root.findAllByType(Image);
  const button = (label: string) =>
    screen.root
      .findAll(
        n =>
          n.props.accessibilityRole === 'button' &&
          typeof n.props.onPress === 'function',
      )
      .find(n => n.props.accessibilityLabel === label);
  const press = (label: string) => act(() => button(label)!.props.onPress());
  const visible = (frame: number) =>
    StyleSheet.flatten(photos()[frame].props.style).opacity !== 0;

  afterEach(() => {
    act(() => screen.unmount());
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('plays a local GIF and can switch to a still and back', async () => {
    await render(bench);
    const demo = exerciseDemo(bench)!;
    expect(photos()[0].props.source).toBe(demo.gif);
    press('Pause demo');
    expect(photos()[0].props.source).toBe(demo.poster);
    press('Play demo');
    expect(photos()[0].props.source).toBe(demo.gif);
  });

  test('waits for explicit play when Reduce Motion is on', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValueOnce(true);
    await render(bench);
    expect(photos()[0].props.source).toBe(exerciseDemo(bench)!.poster);
    press('Play demo');
    expect(photos()[0].props.source).toBe(exerciseDemo(bench)!.gif);
  });

  test('waits for both photos and pauses on the visible pose', async () => {
    jest.useFakeTimers();
    await render(bike);
    act(() => photos()[0].props.onLoad());
    expect(button('Pause demo')).toBeUndefined();
    act(() => photos()[1].props.onLoad());
    expect(visible(0)).toBe(true);
    expect(visible(1)).toBe(false);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(visible(0)).toBe(false);
    expect(visible(1)).toBe(true);
    press('Pause demo');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(visible(1)).toBe(true);
    press('Play demo');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(visible(0)).toBe(true);
  });

  test('keeps the surviving photo if a frame fails', async () => {
    await render(bike);
    act(() => photos()[0].props.onError());
    act(() => photos()[1].props.onLoad());
    expect(visible(1)).toBe(true);
    expect(button('Pause demo')).toBeUndefined();
    expect(button('Enlarge demo')).toBeDefined();
  });

  test('does not request nonexistent media', async () => {
    await render({
      id: 'db-Kettlebell_Halo',
      name: 'Kettlebell Halo',
      muscle: 'Shoulders',
    });
    expect(photos()).toHaveLength(0);
    expect(
      screen.root.findAll(
        n =>
          n.props.accessibilityRole === 'button' &&
          typeof n.props.onPress === 'function',
      ),
    ).toHaveLength(0);
  });
});
