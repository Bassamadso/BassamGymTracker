import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { equipmentFor } from '../exerciseData';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Exercise, Workout } from '../types';
import { e1rm } from '../utils';
import { ExerciseDemo } from './ExerciseDemo';
import { Icon } from './Icon';
import { ExerciseMuscles } from './MuscleMap';
import { Text } from './Text';
import { TrendChart } from './TrendChart';
import { Button, Card, Empty, StatTile } from './ui';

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

export function ExerciseDetail({
  exercise,
  onClose,
  onTrain,
}: {
  exercise: Exercise;
  onClose: () => void;
  onTrain?: () => void;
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
            {state.active && onTrain ? (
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
  section: {
    marginTop: spacing(5),
    marginBottom: spacing(2),
    paddingHorizontal: spacing(5),
  },
  pressed: { opacity: 0.7 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  target: { color: colors.accent, fontWeight: '600' },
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
