import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, type } from '../theme';
import { Workout } from '../types';
import { setVolume } from '../utils';
import { TrendChart } from './TrendChart';
import { ExerciseSearch } from './ExerciseSearch';
import { Text } from './Text';
import { Card } from './ui';

const metrics = {
  top: 'history.top',
  volume: 'home.volume',
  reps: 'set.reps',
} as const;

type Point = { date: number; top: number; volume: number; reps: number };

function exerciseSeries(history: Workout[]) {
  const series = new Map<string, Point[]>();
  for (const w of history) {
    const sessions = new Map<string, Point>();
    for (const e of w.exercises) {
      for (const s of e.sets) {
        if (!s.done) continue;
        const point = sessions.get(e.exerciseId) ?? {
          date: w.startedAt,
          top: 0,
          volume: 0,
          reps: 0,
        };
        point.top = Math.max(point.top, parseFloat(s.weight) || 0);
        point.volume += setVolume(s);
        point.reps += parseInt(s.reps, 10) || 0;
        sessions.set(e.exerciseId, point);
      }
    }
    for (const [id, point] of sessions) {
      const points = series.get(id);
      if (points) points.push(point);
      else series.set(id, [point]);
    }
  }
  return Array.from(series, ([id, points]) => ({
    id,
    points: points.slice(0, 7).reverse(),
    count: points.length,
  }));
}

export function ExerciseProgress() {
  const { state, exerciseById } = useStore();
  const { t, exerciseName, matchesSearch, weight, unitLabel } = useI18n();
  const [query, setQuery] = useState('');
  const [metric, setMetric] = useState<keyof typeof metrics>('top');
  const series = useMemo(() => exerciseSeries(state.history), [state.history]);
  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={series.filter(({ id }) => {
        const exercise = exerciseById(id);
        return !query || (exercise && matchesSearch(exercise, query));
      })}
      keyExtractor={item => item.id}
      ListHeaderComponent={
        <>
          <ExerciseSearch query={query} onChange={setQuery} />
          <View style={styles.tabs}>
            {(['top', 'volume', 'reps'] as const).map(key => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: key === metric }}
                style={styles.tab}
                onPress={() => setMetric(key)}
              >
                <Text
                  style={[styles.label, key === metric && styles.highlight]}
                >
                  {t(metrics[key])}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      }
      ListEmptyComponent={
        <Text style={styles.label}>
          {t(series.length ? 'library.noMatches' : 'history.emptyTitle')}
        </Text>
      }
      renderItem={({ item }) => {
        const exercise = exerciseById(item.id);
        return (
          <Card style={styles.card}>
            <Text style={type.section}>
              {exercise ? exerciseName(exercise) : t('workout.deletedExercise')}
            </Text>
            <Text style={styles.label}>
              {t('count.session', { count: item.count })} · {t(metrics[metric])}
            </Text>
            <TrendChart
              metric={t(metrics[metric])}
              readings={item.points.map(p => ({
                date: p.date,
                value: p[metric],
                display:
                  metric === 'reps'
                    ? String(p.reps)
                    : `${Number(weight(p[metric]).toFixed(2))} ${unitLabel}`,
              }))}
            />
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  tabs: { flexDirection: 'row', marginVertical: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  label: { color: colors.muted, fontWeight: '600' },
  highlight: { color: colors.accent },
  card: { gap: 12 },
});
