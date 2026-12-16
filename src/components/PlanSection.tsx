import React, { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Routine } from '../types';
import { startOfWeek, uid } from '../utils';
import { PlanSetup } from './PlanSetup';
import { RoutineEditor } from './RoutineEditor';
import { Text } from './Text';
import { Button, Card, Header, Pill } from './ui';

/** All training days, including empty days that still need exercises. */
export function PlanSection({
  nextId,
  onStart,
}: {
  nextId?: string;
  onStart: (id: string) => void;
}) {
  const { state, exerciseById } = useStore();
  const { t, exerciseName, formatDate } = useI18n();
  const [setupOpen, setSetupOpen] = useState(false);
  const [editing, setEditing] = useState<{
    routine: Routine;
    isNew: boolean;
  }>();
  const weekStart = startOfWeek(Date.now());

  const lastDone = (id: string) =>
    state.history.find(w => w.routineId === id)?.startedAt;

  const addDay = () =>
    setEditing({
      isNew: true,
      routine: {
        id: uid(),
        name: t('plan.day', { n: state.routines.length + 1 }),
        exercises: [],
      },
    });

  return (
    <View>
      <Header
        kicker={t('plan.daysPerWeek', { count: state.routines.length })}
        title={t('plan.yourPlan')}
        right={
          <Button
            title={t('plan.changeSplit')}
            onPress={() => setSetupOpen(true)}
            variant="secondary"
          />
        }
      />
      <View style={styles.pad}>
        {state.routines.map((r, i) => {
          const done = lastDone(r.id);
          const doneThisWeek = done !== undefined && done >= weekStart;
          const sets = r.exercises.reduce((n, e) => n + e.sets, 0);
          return (
            <Card key={r.id} style={r.id === nextId && styles.next}>
              <View style={styles.titleRow}>
                <Text style={styles.dayNum}>
                  {t('plan.dayNum', { n: i + 1 })}
                </Text>
                {r.id === nextId ? <Pill text={t('plan.nextUp')} /> : null}
                {doneThisWeek ? (
                  <Pill icon="check" tone="gold" text={t('plan.thisWeek')} />
                ) : null}
              </View>
              <Text style={styles.title}>{r.name}</Text>
              <Text style={styles.meta}>
                {[
                  t('count.exercise', { count: r.exercises.length }),
                  t('count.set', { count: sets }),
                  done ? t('plan.last', { date: formatDate(done) }) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {r.exercises.length ? (
                <Text style={styles.exList} numberOfLines={2}>
                  {r.exercises
                    .map(e => {
                      const ex = exerciseById(e.exerciseId);
                      return ex ? exerciseName(ex) : t('workout.deleted');
                    })
                    .join(' · ')}
                </Text>
              ) : null}
              <View style={styles.actions}>
                <Button
                  icon="edit"
                  title={t('common.edit')}
                  accessibilityLabel={t('plan.editDay', { name: r.name })}
                  variant="secondary"
                  onPress={() => setEditing({ routine: r, isNew: false })}
                  style={styles.flex}
                />
                {r.exercises.length > 0 && !state.active ? (
                  <Button
                    icon="play"
                    title={t('common.start')}
                    accessibilityLabel={t('plan.startDay', { name: r.name })}
                    variant={r.id === nextId ? 'primary' : 'secondary'}
                    onPress={() => onStart(r.id)}
                    style={styles.flex}
                  />
                ) : null}
              </View>
            </Card>
          );
        })}
        <Button
          icon="plus"
          title={t('plan.addDay')}
          variant="ghost"
          onPress={addDay}
        />
      </View>

      {setupOpen ? (
        <Modal
          visible
          animationType="slide"
          onRequestClose={() => setSetupOpen(false)}
        >
          <SafeAreaView style={styles.modal}>
            <PlanSetup onClose={() => setSetupOpen(false)} />
          </SafeAreaView>
        </Modal>
      ) : null}
      {editing ? (
        <RoutineEditor
          routine={editing.routine}
          isNew={editing.isNew}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { paddingHorizontal: spacing(4) },
  modal: { flex: 1, backgroundColor: colors.bg },
  next: { borderColor: colors.accent },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing(2),
  },
  dayNum: { ...type.kicker, marginRight: spacing(1) },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: spacing(1),
  },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3, fontWeight: '600' },
  exList: {
    color: colors.text,
    opacity: 0.8,
    fontSize: 13,
    marginTop: spacing(2),
  },
  actions: { flexDirection: 'row', gap: spacing(3), marginTop: spacing(3) },
});
