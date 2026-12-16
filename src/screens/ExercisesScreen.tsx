import React, { useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import { ExerciseDetail } from '../components/ExerciseDetail';
import { ExerciseForm } from '../components/ExerciseForm';
import { useExerciseFilters } from '../components/ExerciseFilters';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { ExerciseSearch } from '../components/ExerciseSearch';
import { Icon } from '../components/Icon';
import { MusclePicker } from '../components/MusclePicker';
import { Text } from '../components/Text';
import { Button, Header } from '../components/ui';
import type { Muscle } from '../exerciseCatalog';
import { exerciseTargets } from '../exerciseData';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Exercise, MUSCLE_GROUPS } from '../types';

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
});
