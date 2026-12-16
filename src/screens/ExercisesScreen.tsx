import React, { useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrendChart } from '../components/TrendChart';
import { ExerciseDemo } from '../components/ExerciseDemo';
import { ExerciseForm } from '../components/ExerciseForm';
import { useExerciseFilters } from '../components/ExerciseFilters';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { ExerciseSearch } from '../components/ExerciseSearch';
import { Icon } from '../components/Icon';
import { ExerciseMuscles } from '../components/MuscleMap';
import { MusclePicker } from '../components/MusclePicker';
import { Text } from '../components/Text';
import { Button, Card, Empty, Header, StatTile } from '../components/ui';
import type { Muscle } from '../exerciseCatalog';
import { equipmentFor, exerciseTargets } from '../exerciseData';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Exercise, MUSCLE_GROUPS, Workout } from '../types';
import { e1rm } from '../utils';

interface Session {
  date: number;
  top: number; // heaviest weight that day
  e1rm: number;
  sets: { weight: string; reps: string }[];
}

/** Every session of an exercise, oldest first. */
function sessionsFor(history: Workout[], exerciseId: string): Session[] {
  const out: Session[] = [];
  for (const w of history) {
    for (const e of w.exercises) {
      if (e.exerciseId !== exerciseId) continue;
      let top = 0;
      let best1rm = 0;
      for (const s of e.sets) {
        const wt = parseFloat(s.weight) || 0;
        top = Math.max(top, wt);
        best1rm = Math.max(best1rm, e1rm(wt, parseInt(s.reps, 10) || 0));
      }
      out.push({ date: w.startedAt, top, e1rm: best1rm, sets: e.sets });
    }
  }
  return out.reverse();
}

export function ExercisesScreen({ onTrain }: { onTrain: () => void }) {
  const { state, dispatch } = useStore();
  const { t, exerciseName, muscleName, primaryTarget, targetName, weight } =
    useI18n();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Exercise | null>(null);
  const [pickingMuscle, setPickingMuscle] = useState(false);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const { controls, matches, scope, reset } = useExerciseFilters(query);

  const sections = useMemo(() => {
    if (!muscle && scope)
      return matches.length
        ? [{ title: t(`discovery.${scope}`), data: matches }]
        : [];
    const groups = muscle
      ? (['primary', 'secondary'] as const).map(role => ({
          title: t(`targets.${role}`),
          data: matches.filter(e =>
            exerciseTargets(e)?.[role].includes(muscle),
          ),
        }))
      : MUSCLE_GROUPS.map(m => ({
          title: muscleName(m),
          data: matches.filter(e => e.muscle === m),
        }));
    return groups.filter(s => s.data.length > 0);
  }, [matches, scope, muscle, muscleName, t]);

  const summary = useMemo(() => {
    const map: Record<string, { top: number; sessions: number }> = {};
    for (const w of state.history) {
      for (const e of w.exercises) {
        const entry = (map[e.exerciseId] ??= { top: 0, sessions: 0 });
        entry.sessions++;
        for (const s of e.sets) {
          entry.top = Math.max(entry.top, parseFloat(s.weight) || 0);
        }
      }
    }
    return map;
  }, [state.history]);

  const confirmDelete = (e: Exercise) =>
    Alert.alert(
      t('library.deleteTitle'),
      t('library.deleteBody', { name: exerciseName(e) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => dispatch({ type: 'deleteExercise', id: e.id }),
        },
      ],
    );

  if (creating) {
    return (
      <ExerciseForm
        onCancel={() => setCreating(false)}
        onCreated={e => {
          setCreating(false);
          setMuscle(null);
          reset();
          setQuery(e.name);
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      <Header
        kicker={t('count.movement', {
          count: sections.reduce(
            (sum, section) => sum + section.data.length,
            0,
          ),
        })}
        title={t('library.title')}
        right={
          <Button
            title={t('library.new')}
            icon="plus"
            onPress={() => {
              Keyboard.dismiss();
              setCreating(true);
            }}
          />
        }
      />
      <View style={styles.pad}>
        <View style={styles.searchRow}>
          <View style={styles.flex}>
            <ExerciseSearch query={query} onChange={setQuery} />
          </View>
          <Button
            title={t('targets.filter')}
            icon="filter"
            style={styles.filterButton}
            variant="secondary"
            onPress={() => {
              Keyboard.dismiss();
              setPickingMuscle(true);
            }}
          />
        </View>
        {controls}
        {muscle ? (
          <Pressable
            style={styles.filter}
            accessibilityRole="button"
            accessibilityLabel={t('targets.clear')}
            onPress={() => setMuscle(null)}
          >
            <Text style={styles.target}>{targetName(muscle)}</Text>
            <Icon name="close" size={16} color={colors.accent} />
          </Pressable>
        ) : null}
      </View>
      <SectionList
        key={muscle ?? 'all'}
        sections={sections}
        keyExtractor={e => e.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text style={[type.kicker, styles.section]}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const s = summary[item.id];
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                setOpen(item);
              }}
              onLongPress={() => confirmDelete(item)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <ExerciseIcon exercise={item} size={52} />
              <View style={styles.flex}>
                <Text style={styles.name}>{exerciseName(item)}</Text>
                <Text style={styles.meta}>
                  <Text style={styles.target}>{primaryTarget(item)}</Text>
                  {' · '}
                  {s
                    ? t('count.session', { count: s.sessions })
                    : t('library.notLogged')}
                </Text>
              </View>
              {s && s.top > 0 ? (
                <View style={styles.best}>
                  <Text style={styles.bestValue}>{weight(s.top)}</Text>
                  <Text style={styles.bestUnit}>{t('library.bestUnit')}</Text>
                </View>
              ) : null}
              <Icon
                name={state.favorites.includes(item.id) ? 'star' : 'next'}
                size={17}
                color={
                  state.favorites.includes(item.id) ? colors.gold : colors.muted
                }
              />
            </Pressable>
          );
        }}
        ListFooterComponent={
          <Text style={styles.hint}>
            {t(sections.length ? 'library.hint' : 'library.noMatches')}
          </Text>
        }
      />
      {pickingMuscle ? (
        <MusclePicker
          initial={muscle}
          onClose={() => setPickingMuscle(false)}
          onPick={m => {
            setMuscle(m);
            setPickingMuscle(false);
          }}
        />
      ) : null}
      {open ? (
        <ExerciseDetail
          exercise={open}
          onClose={() => setOpen(null)}
          onTrain={onTrain}
        />
      ) : null}
    </View>
  );
}

function ExerciseDetail({
  exercise,
  onClose,
  onTrain,
}: {
  exercise: Exercise;
  onClose: () => void;
  onTrain: () => void;
}) {
  const { state, dispatch } = useStore();
  const favorite = state.favorites.includes(exercise.id);
  const equipment = equipmentFor(exercise);
  const added = state.active?.exercises.some(e => e.exerciseId === exercise.id);
  const { t, exerciseName, muscleName, formatDate, ltr, weight, unitLabel } =
    useI18n();
  const sessions = useMemo(
    () => sessionsFor(state.history, exercise.id),
    [state.history, exercise.id],
  );
  const recent = sessions.slice(-10);
  const best = Math.max(0, ...sessions.map(s => s.top));
  const best1rm = Math.max(0, ...sessions.map(s => s.e1rm));
  const first = sessions[0]?.top ?? 0;
  const gain = best - first;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <View style={styles.detailBar}>
          <Text style={[type.kicker, styles.flex]}>
            {muscleName(exercise.muscle)}
          </Text>
          <Button title={t('common.close')} variant="ghost" onPress={onClose} />
        </View>
        <ScrollView
          contentContainerStyle={[styles.pad, styles.list, styles.details]}
        >
          <View style={styles.hero}>
            <View style={styles.titleRow}>
              <View style={styles.flex}>
                <Text style={styles.detailName} accessibilityRole="header">
                  {exerciseName(exercise)}
                </Text>
                {equipment ? (
                  <View style={styles.equipment}>
                    <Icon name="train" color={colors.accent} size={16} />
                    <Text style={[styles.target, styles.flex]}>
                      {t(`equipment.${equipment}`)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(
                  favorite ? 'discovery.unfavorite' : 'discovery.favorite',
                )}
                accessibilityState={{ selected: favorite }}
                style={({ pressed }) => [
                  styles.favorite,
                  favorite && styles.saved,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  dispatch({ type: 'toggleFavorite', id: exercise.id })
                }
              >
                <Icon
                  name="star"
                  size={22}
                  color={favorite ? colors.gold : colors.text}
                />
              </Pressable>
            </View>
            <View style={styles.preview}>
              <ExerciseDemo exercise={exercise} />
            </View>
            {state.active ? (
              <Button
                icon={added ? 'check' : 'plus'}
                disabled={added}
                title={t(added ? 'picker.alreadyAdded' : 'discovery.add')}
                onPress={() => {
                  dispatch({
                    type: 'addToWorkout',
                    exerciseIds: [exercise.id],
                  });
                  onClose();
                  onTrain();
                }}
              />
            ) : null}
          </View>
          <ExerciseMuscles exercise={exercise} />
          {sessions.length === 0 ? (
            <Empty
              title={t('library.noDataTitle')}
              subtitle={t('library.noDataBody')}
            />
          ) : (
            <>
              <View style={styles.tiles}>
                <StatTile
                  label={t('library.best')}
                  value={`${weight(best)}`}
                  unit={unitLabel}
                />
                <StatTile
                  label={t('library.e1rm')}
                  value={`${Math.round(weight(best1rm))}`}
                  unit={unitLabel}
                />
                <StatTile
                  label={t('library.progress')}
                  value={ltr(`${gain >= 0 ? '+' : ''}${weight(gain)}`)}
                  unit={unitLabel}
                />
              </View>
              <Card>
                <Text style={[type.kicker, { marginBottom: spacing(4) }]}>
                  {t('library.topWeight')}
                </Text>
                <TrendChart
                  metric={t('history.top')}
                  readings={recent.map(s => ({
                    date: s.date,
                    value: s.top,
                    display: `${weight(s.top)} ${unitLabel}`,
                  }))}
                />
              </Card>
              <Text style={[type.kicker, styles.section]}>
                {t('library.recent')}
              </Text>
              {[...sessions]
                .reverse()
                .slice(0, 8)
                .map((s, i) => (
                  <Card key={i}>
                    <View style={styles.sessionHead}>
                      <Text style={styles.name}>{formatDate(s.date)}</Text>
                      <Text style={styles.meta}>
                        {t('library.top', { weight: weight(s.top) })}
                      </Text>
                    </View>
                    <Text style={styles.sessionSets}>
                      {s.sets
                        .map(x =>
                          ltr(`${weight(Number(x.weight))}×${x.reps || 0}`),
                        )
                        .join('   ')}
                    </Text>
                  </Card>
                ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  list: { paddingBottom: spacing(10) },
  pad: { paddingHorizontal: spacing(4) },
  searchRow: { flexDirection: 'row', gap: spacing(2) },
  filterButton: { paddingHorizontal: 12 },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(2.5),
    backgroundColor: colors.accentSoft,
    marginTop: spacing(3),
    borderRadius: 20,
  },
  section: {
    marginTop: spacing(5),
    marginBottom: spacing(2),
    paddingHorizontal: spacing(5),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing(3),
    marginBottom: spacing(2),
    marginHorizontal: spacing(4),
  },
  pressed: { opacity: 0.7 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  target: { color: colors.accent, fontWeight: '600' },
  best: { alignItems: 'flex-end' },
  bestValue: { color: colors.accent, fontSize: 18, fontWeight: '900' },
  bestUnit: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing(4),
  },
  detailBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingStart: spacing(5),
    paddingEnd: spacing(1),
    paddingVertical: spacing(2),
  },
  details: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  hero: { gap: spacing(4), marginBottom: spacing(4) },
  titleRow: { flexDirection: 'row', gap: spacing(3) },
  detailName: { ...type.display, fontSize: 28 },
  equipment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(1.5),
    marginTop: spacing(2),
  },
  favorite: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardAlt,
  },
  saved: { backgroundColor: colors.goldSoft },
  preview: { alignItems: 'center' },
  tiles: { flexDirection: 'row', gap: spacing(2.5), marginBottom: spacing(3) },
  sessionHead: { flexDirection: 'row', justifyContent: 'space-between' },
  sessionSets: {
    color: colors.text,
    marginTop: spacing(2),
    fontVariant: ['tabular-nums'],
    opacity: 0.85,
  },
});
