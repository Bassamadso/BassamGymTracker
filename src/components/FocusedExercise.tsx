import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { muscleMapFor } from '../exerciseData';
import { useI18n } from '../i18n';
import { topOfRange } from '../plans';
import { bestWeightFor, lastSetsFor, useStore } from '../store';
import { colors, type } from '../theme';
import { WorkoutExercise, WorkoutSet } from '../types';
import { isValidSetWeight, sanitizeReps, sanitizeWeight } from '../utils';
import { ExerciseDemo } from './ExerciseDemo';
import { Icon } from './Icon';
import { ExerciseMuscles } from './MuscleMap';
import { Text } from './Text';
import { Button, Card, Pill } from './ui';

interface Props {
  exercise: WorkoutExercise;
  scroll: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  onLog: (set: WorkoutSet) => void;
  onDelete: (set: WorkoutSet, index: number) => void;
  onSwap: () => void;
  onUndo?: () => void;
  undoName?: string;
  onUncheck: (id: string) => void;
  onTop: () => void;
}

export function FocusedExercise({
  exercise: we,
  scroll,
  onLog,
  onDelete,
  onSwap,
  onUndo,
  undoName,
  onUncheck,
  onTop,
}: Props) {
  const { state, dispatch, exerciseById } = useStore();
  const { t, exerciseName, primaryTarget, ltr, weight } = useI18n();
  const [showMuscles, setShowMuscles] = useState(false);
  const [showSets, setShowSets] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [draft, setDraft] = useState<WorkoutSet>();
  const exercise = exerciseById(we.exerciseId);
  const hasMap = !!exercise && !!muscleMapFor(exercise);
  const name = exercise ? exerciseName(exercise) : t('workout.deletedExercise');
  const previous = lastSetsFor(state.history, we.exerciseId);
  const best = bestWeightFor(state.history, we.exerciseId);
  const done = we.sets.filter(s => s.done);
  const set =
    we.sets.find(s => !s.done && s.id === selectedId) ??
    we.sets.find(s => !s.done);
  const idx = set ? we.sets.indexOf(set) : -1;
  const draftIndex = draft ? we.sets.findIndex(s => s.id === draft.id) : -1;
  const prev = previous[idx];
  const last = done[done.length - 1];
  const isPR = best > 0 && done.some(s => Number(s.weight) > best);
  const details = [
    we.targetReps
      ? t('exercise.target', {
          range: ltr(we.sets.length + ' × ' + we.targetReps),
        })
      : '',
    best > 0 && !isPR ? t('exercise.best', { weight: weight(best) }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const target = we.targetReps ? topOfRange(we.targetReps) : 0;
  const lastTop = Math.max(0, ...previous.map(p => Number(p.weight) || 0));
  const readyToProgress =
    target > 0 &&
    lastTop > 0 &&
    previous.length >= we.sets.length &&
    previous.every(p => Number(p.reps) >= target);
  const update = (patch: Partial<WorkoutSet>) => {
    if (!set) return;
    dispatch({
      type: 'updateSet',
      workoutExerciseId: we.id,
      setId: set.id,
      patch,
    });
  };
  const submit = (value: WorkoutSet) => {
    if (!value.done && state.rest) return;
    if (
      !(Number(value.reps) > 0) ||
      !Number.isSafeInteger(Number(value.reps))
    ) {
      Alert.alert(t('set.repsTitle'), t('set.repsBody'));
      return;
    }
    if (!isValidSetWeight(value.weight)) {
      Alert.alert(t('set.positiveWeight'));
      return;
    }
    if (value.done) {
      dispatch({
        type: 'updateSet',
        workoutExerciseId: we.id,
        setId: value.id,
        patch: { weight: value.weight, reps: value.reps },
      });
      setDraft(undefined);
      onTop();
    } else {
      onLog(value);
    }
    setSelectedId(undefined);
    setShowSets(false);
    setShowMuscles(false);
  };
  const remove = () =>
    Alert.alert(t('removeExercise.title'), name, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.remove'),
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'removeFromWorkout', workoutExerciseId: we.id });
          onTop();
        },
      },
    ]);
  const removeSet = (s: WorkoutSet, i: number) =>
    Alert.alert(t('set.removeTitle', { n: i + 1 }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.remove'),
        style: 'destructive',
        onPress: () => onDelete(s, i),
      },
    ]);
  const add = () => {
    dispatch({ type: 'addSet', workoutExerciseId: we.id });
    setShowSets(false);
    onTop();
  };
  const line = (s: WorkoutSet) =>
    t('set.line', { weight: weight(Number(s.weight)), reps: s.reps || 0 });

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        {exercise ? <ExerciseDemo exercise={exercise} thumbnail /> : null}
        <Pressable
          style={styles.flex}
          disabled={!hasMap}
          onPress={() => setShowMuscles(!showMuscles)}
          accessibilityRole={hasMap ? 'button' : undefined}
          accessibilityState={hasMap ? { expanded: showMuscles } : undefined}
          accessibilityHint={hasMap ? t('targets.toggle', { name }) : undefined}
        >
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.meta}>
            {exercise ? (
              <Text style={hasMap && styles.link}>
                {primaryTarget(exercise)}
              </Text>
            ) : null}
            {exercise && details ? ' · ' : ''}
            {details}
          </Text>
        </Pressable>
        {exercise && !done.length ? (
          <Pressable
            accessibilityRole="button"
            style={styles.remove}
            accessibilityLabel={t('discovery.swap')}
            onPress={onSwap}
          >
            <Icon name="swap" color={colors.accent} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={remove}
          style={styles.remove}
          accessibilityRole="button"
          accessibilityLabel={t('exercise.removeA11y', { name })}
        >
          <Icon name="close" color={colors.muted} />
        </Pressable>
      </View>
      {showMuscles && exercise ? <ExerciseMuscles exercise={exercise} /> : null}
      {readyToProgress && !done.length ? (
        <Text style={styles.hint}>
          {t('exercise.hint', {
            target,
            weight: Number((weight(lastTop) + 2.5).toFixed(3)),
          })}
        </Text>
      ) : null}
      {we.sets.length > 0 ? (
        <View style={styles.progress}>
          {we.sets.map(s => (
            <View
              key={s.id}
              style={[styles.segment, s.done && styles.filled]}
            />
          ))}
        </View>
      ) : null}
      {set ? (
        <>
          <View style={styles.setHead}>
            <Text style={styles.current} accessibilityLiveRegion="polite">
              {t('set.position', { n: idx + 1, total: we.sets.length })}
            </Text>
            {prev ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={6}
                accessibilityLabel={t('set.usePrevious', {
                  weight: weight(Number(prev.weight)),
                  reps: prev.reps,
                })}
                onPress={() => update({ weight: prev.weight, reps: prev.reps })}
              >
                <Text style={styles.previous}>
                  {t('set.previous', { line: line(prev) })}
                </Text>
              </Pressable>
            ) : last ? (
              <Text style={styles.previous}>
                {t('set.last', { line: line(last) })}
              </Text>
            ) : null}
          </View>
          <EntryFields
            key={set.id}
            set={set}
            index={idx}
            update={update}
            scroll={scroll}
          />
          <Button
            title={t('set.log', { n: idx + 1 })}
            disabled={!!state.rest}
            onPress={() => submit(set)}
            style={styles.log}
          />
        </>
      ) : (
        <View style={styles.complete}>
          {done.length ? (
            <Text style={styles.current}>
              {t('workout.setsDone', {
                done: done.length,
                count: we.sets.length,
              })}
            </Text>
          ) : null}
          <Button
            icon="plus"
            variant="secondary"
            title={t('set.add')}
            onPress={add}
          />
        </View>
      )}
      {isPR ? (
        <View style={styles.pr}>
          <Pill icon="trophy" tone="gold" text={t('set.pr')} />
        </View>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          style={styles.toggle}
          onPress={() => setShowSets(!showSets)}
          accessibilityRole="button"
          accessibilityLabel={t('set.all')}
          accessibilityState={{ expanded: showSets }}
        >
          <View style={styles.row}>
            <Text style={styles.toggleText}>{t('set.all')}</Text>
            <Icon
              name={showSets ? 'up' : 'down'}
              color={colors.muted}
              size={16}
            />
          </View>
        </Pressable>
        {onUndo ? (
          <Pressable
            accessibilityRole="button"
            style={styles.toggle}
            onPress={onUndo}
          >
            <Text style={styles.link}>
              {undoName
                ? t('set.undoNamed', { name: undoName })
                : t('set.undo')}
            </Text>
          </Pressable>
        ) : set ? (
          <Pressable
            accessibilityRole="button"
            style={styles.toggle}
            onPress={add}
            accessibilityLabel={t('exercise.addSetA11y', { name })}
          >
            <View style={styles.row}>
              <Icon name="plus" size={16} color={colors.accent} />
              <Text style={styles.link}>{t('set.add')}</Text>
            </View>
          </Pressable>
        ) : null}
      </View>
      {showSets ? (
        <View style={styles.table}>
          <View style={styles.row}>
            <Text style={[type.kicker, styles.number]}>{t('set.colSet')}</Text>
            <Text style={[type.kicker, styles.flex]}>{t('set.colPrev')}</Text>
            <Text style={[type.kicker, styles.flex]}>{t('set.today')}</Text>
            <View style={styles.remove} />
          </View>
          {we.sets.map((s, i) => (
            <View key={s.id} style={styles.row}>
              <Pressable
                style={styles.number}
                accessibilityRole="button"
                accessibilityLabel={
                  s.done
                    ? t('set.uncheck', { n: i + 1 })
                    : t('set.edit', { n: i + 1 })
                }
                onPress={() => {
                  setSelectedId(s.id);
                  setShowSets(false);
                  if (s.done) onUncheck(s.id);
                  else onTop();
                }}
              >
                {s.done ? (
                  <Icon name="check" size={14} color={colors.accent} />
                ) : null}
                <Text style={s.done ? styles.current : styles.previous}>
                  {i + 1}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.row, styles.flex]}
                accessibilityRole="button"
                accessibilityLabel={t('set.edit', { n: i + 1 })}
                onPress={() => {
                  if (s.done) setDraft(s);
                  else setSelectedId(s.id);
                  setShowSets(false);
                  onTop();
                }}
              >
                <Text style={[styles.previous, styles.flex]}>
                  {previous[i] ? line(previous[i]) : '—'}
                </Text>
                <Text
                  style={[s.done ? styles.link : styles.previous, styles.flex]}
                >
                  {s.reps ? line(s) : '—'}
                </Text>
              </Pressable>
              <Pressable
                style={styles.remove}
                accessibilityRole="button"
                onPress={() => removeSet(s, i)}
                accessibilityLabel={t('set.removeA11y', { n: i + 1 })}
              >
                <Icon name="close" color={colors.muted} />
              </Pressable>
            </View>
          ))}
          {onUndo && set ? (
            <Button
              title={t('set.add')}
              icon="plus"
              variant="secondary"
              onPress={add}
              style={styles.add}
            />
          ) : null}
        </View>
      ) : null}
      {draft ? (
        <Modal
          transparent
          visible
          animationType="fade"
          onRequestClose={() => setDraft(undefined)}
        >
          <KeyboardAvoidingView style={styles.overlay} behavior="padding">
            <Card>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.editTitle}>
                {t('set.edit', {
                  n: draftIndex + 1,
                })}
              </Text>
              <EntryFields
                set={draft}
                index={draftIndex}
                update={patch => setDraft({ ...draft, ...patch })}
              />
              <View style={styles.editActions}>
                <Button
                  style={styles.flex}
                  title={t('common.cancel')}
                  variant="secondary"
                  onPress={() => setDraft(undefined)}
                />
                <Button
                  style={styles.flex}
                  title={t('common.save')}
                  onPress={() => submit(draft)}
                />
              </View>
            </Card>
          </KeyboardAvoidingView>
        </Modal>
      ) : null}
    </Card>
  );
}

function EntryFields({
  set,
  index,
  update,
  scroll,
}: {
  set: WorkoutSet;
  index: number;
  update: (patch: Partial<WorkoutSet>) => void;
  scroll?: Props['scroll'];
}) {
  const { t, weight: displayWeight, inputKg } = useI18n();
  const { state } = useStore();
  const [typed, setTyped] = useState<{
    value: string;
    kg: string;
    unit: 'kg' | 'lb';
  }>();
  const shownWeight =
    typed?.unit === state.unit && typed.kg === set.weight
      ? typed.value
      : !set.weight || set.weight === '.'
      ? set.weight
      : String(displayWeight(Number(set.weight)));
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 355 || fontScale > 1.15;
  const fields = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useRef(false);
  // Edge-to-edge Android windows can stay full height behind the keyboard.
  // Position both inputs and the action together, even with a muscle map open.
  useEffect(() => {
    if (!scroll) return;
    const sub = Keyboard.addListener('keyboardDidShow', event => {
      if (!focused.current) return;
      const content = scroll.current?.getInnerViewRef();
      if (!content) return;
      fields.current?.measureInWindow((_left, top, _width, height) => {
        // Leave space for the Log button without moving an already visible form.
        const overlap = top + height + 76 - event.endCoordinates.screenY;
        if (overlap <= 0) return;
        fields.current?.measureLayout(content, (_x, y) => {
          scroll.current?.scrollTo({ y: Math.max(0, y - 40), animated: true });
        });
      });
    });
    return () => sub.remove();
  }, [scroll]);
  return (
    <View
      ref={fields}
      collapsable={false}
      style={[styles.fields, compact && styles.stack]}
    >
      {(['weight', 'reps'] as const).map(field => {
        const weight = field === 'weight';
        const step = weight ? 2.5 : 1;
        const shown = weight ? shownWeight : set.reps;
        const change = (text: string) => {
          if (!weight) return update({ reps: sanitizeReps(text) });
          const value = sanitizeWeight(text);
          const kg = inputKg(value);
          setTyped({ value, kg, unit: state.unit });
          update({ weight: kg });
        };
        const adjust = (sign: number) => {
          const value = (parseFloat(shown) || 0) + sign * step;
          change(String(Math.max(weight ? 0 : 1, Number(value.toFixed(3)))));
        };
        return (
          <View key={field} style={compact ? styles.row : styles.flex}>
            <Text style={[styles.label, compact && styles.sideLabel]}>
              {t(weight ? 'set.weight' : 'set.reps')}
            </Text>
            <View style={[styles.stepper, compact && styles.flex]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(weight ? 'set.lighter' : 'set.fewer')}
                style={styles.step}
                onPress={() => adjust(-1)}
              >
                <Icon name="minus" />
              </Pressable>
              <TextInput
                value={shown}
                onChangeText={change}
                keyboardType={weight ? 'decimal-pad' : 'number-pad'}
                style={[styles.input, shown.length >= 4 && styles.small]}
                selectTextOnFocus
                placeholder="0"
                onFocus={() => {
                  focused.current = true;
                }}
                onBlur={() => {
                  focused.current = false;
                }}
                accessibilityLabel={t(
                  weight
                    ? state.unit === 'lb'
                      ? 'set.poundsA11y'
                      : 'set.weightA11y'
                    : 'set.repsA11y',
                  { n: index + 1 },
                )}
                returnKeyType="done"
                placeholderTextColor={colors.muted}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(weight ? 'set.heavier' : 'set.more')}
                style={styles.step}
                onPress={() => adjust(1)}
              >
                <Icon name="plus" />
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  editTitle: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 5,
    marginBottom: 15,
  },
  editActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  card: {
    paddingHorizontal: 13,
    paddingTop: 14,
    paddingBottom: 2,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  name: {
    fontSize: 19,
    letterSpacing: -0.4,
    fontWeight: '800',
    color: colors.text,
  },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  link: { color: colors.accent, fontWeight: '700' },
  remove: {
    width: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progress: { flexDirection: 'row', gap: 4, marginBottom: 12 },
  segment: {
    flex: 1,
    height: 5,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  filled: { backgroundColor: colors.accent },
  setHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  current: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  previous: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  fields: { flexDirection: 'row', gap: 10 },
  stack: { flexDirection: 'column', gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  label: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.muted,
    marginBottom: 6,
    fontWeight: '700',
  },
  sideLabel: { textAlign: 'auto', width: '34%', marginBottom: 0 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    minHeight: 52,
  },
  step: {
    width: 44,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    padding: 0,
    minHeight: 46,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    fontSize: 22,
    color: colors.text,
    fontWeight: '800',
  },
  small: { fontSize: 16 },
  log: { minHeight: 52, borderRadius: 15, marginTop: 14 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  toggle: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 2 },
  toggleText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  complete: { gap: 10 },
  table: { borderTopColor: colors.border, borderTopWidth: 1 },
  number: { width: 48, justifyContent: 'center', minHeight: 44 },
  pr: { marginTop: 10 },
  add: { marginBottom: 12 },
  hint: {
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    fontWeight: '600',
    fontSize: 13,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
});
