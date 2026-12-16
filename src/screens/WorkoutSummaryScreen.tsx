import React from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { MuscleMap, TargetRow, secondaryColor } from '../components/MuscleMap';
import { Text } from '../components/Text';
import { Button, Card } from '../components/ui';
import { WeeklyProgress } from '../components/WeeklyProgress';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, type } from '../theme';
import { Workout } from '../types';
import {
  completedSets,
  finishedWorkout,
  formatTimer,
  totalSets,
} from '../utils';
import { summarizeWorkout } from '../workoutSummary';

export function WorkoutSummaryScreen({
  workout,
  finishedAt,
  onClose,
  onSave,
}: {
  workout: Workout;
  finishedAt: number;
  onClose: () => void;
  onSave: () => void;
}) {
  const { state, exerciseById } = useStore();
  const {
    t,
    formatDate,
    formatKg,
    exerciseName,
    muscleName,
    targetList,
    ltr,
    weight,
  } = useI18n();
  const finished = finishedWorkout(workout, finishedAt);
  const done = completedSets(finished);
  const total = totalSets(workout);
  const skipped = total - done;
  const { volume, delta, previous, records, muscles, groups } =
    summarizeWorkout(finished, state.history, exerciseById);
  const { primary, secondary } = muscles;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.kicker}>{t('summary.title')}</Text>
          <Text accessibilityRole="header" style={styles.title}>
            {workout.name || t('summary.unnamed')}
          </Text>
          <Text style={styles.subtitle}>
            {formatDate(workout.startedAt)} ·{' '}
            {t('count.exercise', { count: finished.exercises.length })}
          </Text>
          <Card>
            <Text style={type.kicker}>{t('home.volume')}</Text>
            <Text style={styles.volume}>{formatKg(volume)}</Text>
            {previous && delta !== undefined ? (
              <Text style={styles.comparison}>
                <Text style={delta > 0 ? styles.gain : styles.normal}>
                  {delta === 0
                    ? t('summary.same')
                    : ltr((delta > 0 ? '+' : '−') + formatKg(Math.abs(delta)))}
                </Text>{' '}
                {t('summary.compared', {
                  date: formatDate(previous.startedAt),
                })}
              </Text>
            ) : null}
            <View style={styles.stats}>
              <View style={styles.flex}>
                <Text style={type.kicker}>{t('workout.time')}</Text>
                <Text style={styles.stat}>
                  {formatTimer(finishedAt - workout.startedAt)}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={type.kicker}>{t('home.sets')}</Text>
                <Text style={styles.stat}>{ltr(done + ' / ' + total)}</Text>
              </View>
            </View>
          </Card>
          {records.length > 0 ? (
            <Card style={styles.records}>
              <Text style={styles.recordTitle}>{t('summary.records')}</Text>
              {records.map(record => {
                const ex = exerciseById(record.id);
                return (
                  <View key={record.id} style={styles.row}>
                    <ExerciseIcon exercise={ex} size={42} />
                    <View style={styles.flex}>
                      <Text style={styles.name}>
                        {ex ? exerciseName(ex) : t('workout.deletedExercise')}
                      </Text>
                      <Text style={styles.best}>
                        {t('summary.record', {
                          weight: weight(record.weight),
                          previous: weight(record.previous),
                        })}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          ) : null}
          <WeeklyProgress
            goal={state.routines.length}
            history={[finished, ...state.history]}
            showTotals={false}
          />
          {primary.length || groups.length ? (
            <Card>
              <Text style={styles.name}>{t('summary.muscles')}</Text>
              {primary.length > 0 ? (
                <MuscleMap primary={primary} secondary={secondary} />
              ) : null}
              <View style={styles.legend}>
                {primary.length > 0 ? (
                  <TargetRow
                    label={t('targets.primary')}
                    value={targetList(primary)}
                    color={colors.accent}
                  />
                ) : null}
                {secondary.length > 0 ? (
                  <TargetRow
                    label={t('targets.secondary')}
                    value={targetList(secondary)}
                    color={secondaryColor}
                  />
                ) : null}
                {groups.length > 0 ? (
                  <TargetRow
                    label={t('targets.group')}
                    value={groups.map(muscleName).join(' · ')}
                    color={colors.muted}
                  />
                ) : null}
              </View>
            </Card>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          {skipped > 0 ? (
            <Text style={styles.skipped}>
              {t('finish.skipped', { count: skipped })}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              title={t('finish.keepGoing')}
              onPress={onClose}
              variant="secondary"
              style={styles.flex}
            />
            <Button
              title={t('summary.save')}
              onPress={onSave}
              style={styles.flex}
            />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  body: { padding: 16 },
  kicker: { ...type.kicker, color: colors.accent, marginBottom: 4 },
  title: { ...type.display },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 18,
  },
  volume: { ...type.number, fontSize: 35, marginTop: 4 },
  gain: { color: colors.accent, fontWeight: '800' },
  normal: { color: colors.text, fontWeight: '700' },
  comparison: { color: colors.muted, fontSize: 14, marginTop: 5 },
  stats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: { ...type.number, fontSize: 21, marginTop: 4 },
  records: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  recordTitle: { color: colors.gold, fontSize: 18, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  best: { color: colors.gold, fontWeight: '600', marginTop: 3 },
  legend: { gap: 10, marginTop: 8 },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  skipped: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.gold,
    marginBottom: 10,
  },
  actions: { flexDirection: 'row', gap: 8 },
});
