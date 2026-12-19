import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { ExercisePicker } from '../components/ExercisePicker';
import { FocusedExercise } from '../components/FocusedExercise';
import { Icon } from '../components/Icon';
import { ReorderList } from '../components/ReorderList';
import { Text } from '../components/Text';
import { Button, Card } from '../components/ui';
import { useI18n } from '../i18n';
import { bestWeightFor, useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { WorkoutExercise, WorkoutSet } from '../types';
import {
  completedSets,
  formatTimer,
  topWeight,
  totalSets,
  workoutVolume,
} from '../utils';
import { WorkoutSummaryScreen } from './WorkoutSummaryScreen';

export function WorkoutScreen({
  onFeedback,
}: {
  onFeedback: (event: 'logged' | 'record' | 'saved') => void;
}) {
  const { state, dispatch, exerciseById } = useStore();
  const { t, exerciseName, primaryTarget, formatKg, ltr } = useI18n();
  const active = state.active!;
  const { exercises } = active;
  const [picker, setPicker] = useState<'add' | 'swap'>();
  const [deleted, setDeleted] = useState<{
    workoutExerciseId: string;
    set: WorkoutSet;
    index: number;
  }>();
  const [reordering, setReordering] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [lastLogged, setLastLogged] = useState<string>();
  const [reviewAt, setReviewAt] = useState<number>();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const insets = useSafeAreaInsets();
  const current =
    exercises.find(e => e.id === selected) ??
    exercises.find(unfinished) ??
    exercises[exercises.length - 1];
  const remaining = exercises.filter(e => e !== current);
  const next = remaining.find(unfinished);
  const last = exercises.find(e =>
    e.sets.some(s => s.id === lastLogged && s.done),
  );
  const done = completedSets(active);
  const total = totalSets(active);
  const nameOf = (e: WorkoutExercise) => {
    const ex = exerciseById(e.exerciseId);
    return ex ? exerciseName(ex) : t('workout.deletedExercise');
  };

  const toTop = () => {
    Keyboard.dismiss();
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const select = (id?: string) => {
    setSelected(id);
    toTop();
  };
  const log = (set: WorkoutSet) => {
    if (state.vibration) Vibration.vibrate(15);
    const best = bestWeightFor(state.history, current.exerciseId);
    const record =
      best > 0 &&
      Number(set.weight) > best &&
      exercises.every(
        e =>
          e.exerciseId !== current.exerciseId ||
          Number(set.weight) > topWeight(e.sets.filter(s => s.done)),
      );
    onFeedback(record ? 'record' : 'logged');
    dispatch({ type: 'logSet', workoutExerciseId: current.id, setId: set.id });
    setLastLogged(set.id);
    const more = current.sets.some(s => s.id !== set.id && !s.done);
    select(more ? current.id : next?.id ?? current.id);
  };
  const undo = (e: WorkoutExercise, setId: string) => {
    dispatch({
      type: 'updateSet',
      workoutExerciseId: e.id,
      setId,
      patch: { done: false },
    });
    if (setId === lastLogged) {
      dispatch({ type: 'stopRest' });
      setLastLogged(undefined);
    }
    select(e.id);
  };
  const finish = () => {
    Keyboard.dismiss();
    if (!done) {
      Alert.alert(t('finish.noSetsTitle'), t('finish.noSetsBody'));
      return;
    }
    setReviewAt(Date.now());
  };
  const discard = () =>
    Alert.alert(t('discard.title'), t('discard.body'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.discard'),
        style: 'destructive',
        onPress: () => dispatch({ type: 'discardWorkout' }),
      },
    ]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
      keyboardVerticalOffset={insets.top}
    >
      <View style={styles.activeTop}>
        <View style={styles.flex}>
          {active.routineId ? (
            <Text
              style={styles.workoutName}
              numberOfLines={1}
              accessibilityRole="header"
            >
              {active.name}
            </Text>
          ) : (
            <TextInput
              value={active.name}
              onChangeText={name => dispatch({ type: 'renameWorkout', name })}
              style={styles.workoutName}
              accessibilityLabel={t('workout.nameA11y')}
              returnKeyType="done"
            />
          )}
          <View style={styles.meta}>
            <Clock startedAt={active.startedAt} />
            <Text style={styles.muted}>
              {ltr(done + '/' + total)} {t('home.sets')} ·{' '}
              {formatKg(workoutVolume(active))}
            </Text>
          </View>
        </View>
        <Button
          title={t('common.finish')}
          onPress={finish}
          variant={done && done === total ? 'primary' : 'secondary'}
        />
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!dragging}
        showsVerticalScrollIndicator={false}
      >
        {deleted && exercises.some(e => e.id === deleted.workoutExerciseId) ? (
          <Button
            title={t('set.restore', { n: deleted.index + 1 })}
            variant="secondary"
            onPress={() => {
              dispatch({ type: 'restoreSet', ...deleted });
              select(deleted.workoutExerciseId);
              setDeleted(undefined);
            }}
          />
        ) : null}
        {current && !reordering ? (
          <FocusedExercise
            key={current.id}
            exercise={current}
            scroll={scroll}
            onLog={log}
            onDelete={(set, index) => {
              setDeleted({ workoutExerciseId: current.id, set, index });
              dispatch({
                type: 'removeSet',
                workoutExerciseId: current.id,
                setId: set.id,
              });
              select(current.id);
            }}
            onSwap={() => setPicker('swap')}
            onUndo={
              last && lastLogged ? () => undo(last, lastLogged) : undefined
            }
            undoName={last && last !== current ? nameOf(last) : undefined}
            onUncheck={id => undo(current, id)}
            onTop={toTop}
          />
        ) : null}
        {!current ? (
          <Card>
            <Text style={styles.emptyTitle}>{t('workout.first')}</Text>
            <Text style={styles.emptyBody}>{t('workout.firstHint')}</Text>
            <Button
              title={t('workout.addExercises')}
              icon="plus"
              onPress={() => setPicker('add')}
            />
          </Card>
        ) : null}
        {current && !state.rest && !reordering ? <RestSetting /> : null}
        {exercises.length > 1 ? (
          <View style={styles.listHead}>
            {next && !reordering ? (
              <Pressable
                style={styles.upNext}
                accessibilityRole="button"
                onPress={() => select(next.id)}
              >
                <ExerciseIcon
                  exercise={exerciseById(next.exerciseId)}
                  size={40}
                />
                <View style={styles.flex}>
                  <Text style={type.kicker}>{t('plan.nextUp')}</Text>
                  <Text style={styles.nextName} numberOfLines={2}>
                    {nameOf(next)}
                  </Text>
                </View>
              </Pressable>
            ) : (
              <Text style={[type.kicker, styles.flex]}>
                {t(reordering ? 'workout.dragHint' : 'workout.exercises')}
              </Text>
            )}
            <Button
              title={reordering ? t('common.done') : t('workout.reorder')}
              icon={reordering ? 'check' : 'grip'}
              variant={reordering ? 'primary' : 'ghost'}
              onPress={() => {
                setReordering(!reordering);
                select();
              }}
            />
          </View>
        ) : null}
        {reordering ? (
          <ReorderList
            items={exercises.map(e => {
              const ex = exerciseById(e.exerciseId);
              return {
                id: e.id,
                title: nameOf(e),
                subtitle: [
                  ex ? primaryTarget(ex) : '',
                  t('workout.setsDone', {
                    done: e.sets.filter(s => s.done).length,
                    count: e.sets.length,
                  }),
                ]
                  .filter(Boolean)
                  .join(' · '),
              };
            })}
            onReorder={ids =>
              dispatch({ type: 'reorderWorkout', workoutExerciseIds: ids })
            }
            onDragChange={setDragging}
          />
        ) : (
          [
            ...remaining.filter(e => e !== next && unfinished(e)),
            ...remaining.filter(e => !unfinished(e)),
          ].map(e => {
            const count = e.sets.filter(s => s.done).length;
            const complete = count > 0 && count === e.sets.length;
            return (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                onPress={() => select(e.id)}
                style={({ pressed }) => [
                  styles.exerciseRow,
                  pressed && styles.pressed,
                ]}
              >
                <ExerciseIcon exercise={exerciseById(e.exerciseId)} size={40} />
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, complete && styles.muted]}>
                    {nameOf(e)}
                  </Text>
                  <Text style={styles.muted}>
                    {t('workout.setsDone', {
                      done: count,
                      count: e.sets.length,
                    })}
                  </Text>
                </View>
                <Icon
                  name={complete ? 'check' : 'next'}
                  color={complete ? colors.accent : colors.muted}
                />
              </Pressable>
            );
          })
        )}
        {current && !reordering ? (
          <Button
            title={t('workout.addExercises')}
            variant="secondary"
            icon="plus"
            onPress={() => setPicker('add')}
            style={styles.add}
          />
        ) : null}
        <Pressable
          onPress={discard}
          accessibilityRole="button"
          style={styles.discard}
        >
          <Text style={styles.muted}>{t('workout.discard')}</Text>
        </Pressable>
      </ScrollView>
      {picker ? (
        <ExercisePicker
          visible
          replacing={
            picker === 'swap' ? exerciseById(current.exerciseId) : undefined
          }
          existingIds={exercises.map(e => e.exerciseId)}
          onClose={() => setPicker(undefined)}
          onPick={ids => {
            if (picker === 'swap') {
              dispatch({
                type: 'swapExercise',
                workoutExerciseId: current.id,
                exerciseId: ids[0],
              });
              if (deleted?.workoutExerciseId === current.id)
                setDeleted(undefined);
              select(current.id);
              return;
            }
            dispatch({ type: 'addToWorkout', exerciseIds: ids });
            if (!current || !unfinished(current)) select();
          }}
        />
      ) : null}
      {reviewAt !== undefined ? (
        <WorkoutSummaryScreen
          workout={active}
          finishedAt={reviewAt}
          onClose={() => setReviewAt(undefined)}
          onSave={() => {
            dispatch({ type: 'finishWorkout', finishedAt: reviewAt });
            onFeedback('saved');
          }}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const unfinished = (e: WorkoutExercise) => e.sets.some(s => !s.done);

function Clock({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <Text style={styles.clock}>{formatTimer(now - startedAt)}</Text>;
}

export function RestSetting() {
  const { state, dispatch } = useStore();
  const { t, ltr } = useI18n();
  const change = (delta: number) =>
    dispatch({ type: 'setRestSeconds', seconds: state.restSeconds + delta });
  return (
    <View style={styles.rest}>
      <View style={styles.flex}>
        <Text style={styles.muted}>{t('workout.restBetween')}</Text>
        <Text style={styles.timer}>
          {formatTimer(state.restSeconds * 1000)}
        </Text>
      </View>
      {[-15, 15].map(delta => (
        <Pressable
          key={delta}
          onPress={() => change(delta)}
          style={styles.adjust}
          accessibilityRole="button"
          accessibilityLabel={t(delta < 0 ? 'rest.less' : 'rest.more')}
        >
          <Text style={styles.rowTitle}>{ltr(delta < 0 ? '−15' : '+15')}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  activeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing(4),
    paddingVertical: 12,
    gap: 10,
  },
  workoutName: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    padding: 0,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },
  clock: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  muted: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  body: { paddingHorizontal: 14, paddingBottom: 24 },
  emptyTitle: { fontSize: 21, fontWeight: '800', color: colors.text },
  emptyBody: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: 6,
    marginBottom: 18,
    color: colors.muted,
  },
  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 4,
    marginBottom: 8,
  },
  upNext: {
    flex: 1,
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    minHeight: 46,
  },
  nextName: { fontSize: 14, fontWeight: '700', color: colors.text },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    marginBottom: 8,
  },
  rowTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  pressed: { opacity: 0.7 },
  rest: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 14,
    gap: 8,
    borderRadius: 18,
    backgroundColor: colors.card,
  },
  timer: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  adjust: {
    backgroundColor: colors.cardAlt,
    minWidth: 48,
    minHeight: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: { marginTop: 10 },
  discard: { padding: 16, alignItems: 'center' },
});
