import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { Icon } from '../components/Icon';
import { Text } from '../components/Text';
import { HistoryChart } from '../components/HistoryChart';
import { dateKey, HistoryCalendar } from '../components/HistoryCalendar';
import { WeightHistory } from '../components/WeightHistory';
import { ExerciseProgress } from '../components/ExerciseProgress';
import { Button, Card, Header, Pill, StatTile } from '../components/ui';
import { useI18n } from '../i18n';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { Workout } from '../types';
import { completedSets, prCounts, workoutVolume } from '../utils';

export function HistoryScreen({ onTrain }: { onTrain: () => void }) {
  const { t } = useI18n();
  const tabs = ['workouts', 'calendar', 'body', 'exercises'] as const;
  const [tab, setTab] = useState<(typeof tabs)[number]>('workouts');
  return (
    <View style={styles.root}>
      <Header kicker={t('history.kicker')} title={t('history.title')} />
      <View style={styles.tabs}>
        {tabs.map(key => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: key === tab }}
            style={[styles.tab, tab === key && styles.selected]}
            onPress={() => setTab(key)}
          >
            <Text
              numberOfLines={2}
              adjustsFontSizeToFit
              style={[styles.tabText, tab === key && styles.highlight]}
            >
              {t(`history.${key}`)}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'body' ? (
        <WeightHistory />
      ) : tab === 'exercises' ? (
        <ExerciseProgress />
      ) : (
        <WorkoutHistory
          key={tab}
          calendar={tab === 'calendar'}
          onTrain={onTrain}
        />
      )}
    </View>
  );
}

function WorkoutHistory({
  calendar,
  onTrain,
}: {
  calendar: boolean;
  onTrain: () => void;
}) {
  const { state } = useStore();
  const { t, formatKg, formatDate } = useI18n();
  const [selected, setSelected] = useState(
    state.history[0]?.startedAt ?? Date.now(),
  );
  const days = useMemo(() => {
    const map = new Map<string, Workout[]>();
    if (calendar)
      for (const workout of state.history) {
        const key = dateKey(workout.startedAt);
        const day = map.get(key);
        if (day) day.push(workout);
        else map.set(key, [workout]);
      }
    return map;
  }, [calendar, state.history]);
  const [open, setOpen] = useState<Workout | null>(null);
  const [prOnly, setPrOnly] = useState(false);
  const total = useMemo(
    () => state.history.reduce((n, w) => n + workoutVolume(w), 0),
    [state.history],
  );
  const prs = useMemo(() => prCounts(state.history), [state.history]);
  const records = useMemo(
    () => state.history.filter(w => prs[w.id] > 0),
    [state.history, prs],
  );

  return (
    <View style={styles.root}>
      <FlatList
        data={
          calendar
            ? days.get(dateKey(selected)) ?? []
            : prOnly && records.length
            ? records
            : state.history
        }
        keyExtractor={w => w.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          calendar ? (
            <View style={styles.pad}>
              <HistoryCalendar
                selected={selected}
                marked={new Set(days.keys())}
                onSelect={setSelected}
              />
              <Text style={[type.section, styles.dateTitle]}>
                {formatDate(selected)}
              </Text>
            </View>
          ) : state.history.length ? (
            <View style={styles.pad}>
              <View style={styles.tiles}>
                <StatTile
                  label={t('history.workouts')}
                  value={String(state.history.length)}
                />
                <StatTile label={t('history.lifted')} value={formatKg(total)} />
                <StatTile
                  label={t('history.prs')}
                  value={String(
                    Object.values(prs).reduce((sum, count) => sum + count, 0),
                  )}
                />
              </View>
              <HistoryChart history={state.history} />
              <View style={styles.recent}>
                <Text accessibilityRole="header" style={type.section}>
                  {t('history.recent')}
                </Text>
                {records.length ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: prOnly }}
                    onPress={() => setPrOnly(!prOnly)}
                    style={[styles.filter, prOnly && styles.filterOn]}
                  >
                    <Text style={styles.filterText}>{t('history.prOnly')}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          calendar ? (
            <Text style={styles.emptyBody}>{t('history.noDay')}</Text>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Icon name="history" size={40} color={colors.accent} />
              </View>
              <Text style={type.section}>{t('history.emptyTitle')}</Text>
              <Text style={styles.emptyBody}>{t('history.emptyBody')}</Text>
              {!state.active ? (
                <Button
                  title={t('history.train')}
                  icon="train"
                  onPress={onTrain}
                />
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(item)}
            style={styles.pad}
          >
            <WorkoutSummary workout={item} prs={prs[item.id] ?? 0} />
          </Pressable>
        )}
      />
      {open ? (
        <WorkoutDetail
          workout={open}
          prs={prs[open.id] ?? 0}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </View>
  );
}

function WorkoutSummary({ workout, prs }: { workout: Workout; prs: number }) {
  const { exerciseById } = useStore();
  const { t, exerciseName, formatDuration, formatKg, monthShort } = useI18n();
  const d = new Date(workout.startedAt);
  return (
    <Card style={styles.summary}>
      <View style={styles.dateBlock}>
        <Text style={styles.dateDay}>{d.getDate()}</Text>
        <Text style={styles.dateMonth}>
          {monthShort(workout.startedAt).toUpperCase()}
        </Text>
      </View>
      <View style={styles.flex}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {workout.name || t('summary.unnamed')}
          </Text>
          {prs > 0 ? (
            <Pill icon="trophy" tone="gold" text={String(prs)} />
          ) : null}
        </View>
        <Text style={styles.meta}>
          {[
            formatDuration(
              (workout.finishedAt ?? workout.startedAt) - workout.startedAt,
            ),
            t('count.set', { count: completedSets(workout) }),
            formatKg(workoutVolume(workout)),
          ].join('  ·  ')}
        </Text>
        <Text style={styles.exList} numberOfLines={2}>
          {workout.exercises
            .map(e => {
              const ex = exerciseById(e.exerciseId);
              return ex ? exerciseName(ex) : t('workout.deleted');
            })
            .join(' · ')}
        </Text>
      </View>
      <Icon name="next" size={16} color={colors.muted} />
    </Card>
  );
}

function WorkoutDetail({
  workout,
  prs,
  onClose,
}: {
  workout: Workout;
  prs: number;
  onClose: () => void;
}) {
  const { dispatch, exerciseById } = useStore();
  const { t, exerciseName, formatDate, formatDuration, formatKg, weight } =
    useI18n();

  const del = () =>
    Alert.alert(t('history.deleteTitle'), t('history.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          onClose();
          dispatch({ type: 'deleteWorkout', id: workout.id });
        },
      },
    ]);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <Header
          kicker={formatDate(workout.startedAt)}
          title={workout.name || t('summary.unnamed')}
          right={
            <Button
              title={t('common.close')}
              variant="ghost"
              onPress={onClose}
            />
          }
        />
        <ScrollView contentContainerStyle={[styles.pad, styles.list]}>
          <View style={[styles.tiles, { marginBottom: spacing(4) }]}>
            <StatTile
              label={t('workout.time')}
              value={formatDuration(
                (workout.finishedAt ?? workout.startedAt) - workout.startedAt,
              )}
            />
            <StatTile
              label={t('home.volume')}
              value={formatKg(workoutVolume(workout))}
            />
            <StatTile label={t('history.prs')} value={String(prs)} />
          </View>
          {workout.exercises.map(e => {
            const top = Math.max(...e.sets.map(s => parseFloat(s.weight) || 0));
            const ex = exerciseById(e.exerciseId);
            return (
              <Card key={e.id}>
                <View style={styles.exHead}>
                  <ExerciseIcon exercise={ex} size={40} />
                  <Text style={[styles.exName, styles.flex]}>
                    {ex ? exerciseName(ex) : t('workout.deletedExercise')}
                  </Text>
                </View>
                {e.sets.map((s, i) => {
                  const isTop = (parseFloat(s.weight) || 0) === top && top > 0;
                  return (
                    <View key={s.id} style={styles.setRow}>
                      <Text style={styles.setNum}>{i + 1}</Text>
                      <Text style={[styles.setText, isTop && styles.setTop]}>
                        {t('set.line', {
                          weight: weight(Number(s.weight)),
                          reps: s.reps || 0,
                        })}
                      </Text>
                    </View>
                  );
                })}
              </Card>
            );
          })}
          <Button
            title={t('history.deleteButton')}
            variant="danger"
            onPress={del}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 3,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 11,
  },
  tabText: {
    color: colors.muted,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  selected: { backgroundColor: colors.accentSoft },
  highlight: { color: colors.accent },
  dateTitle: { marginVertical: 12 },
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  list: { paddingBottom: spacing(10) },
  exHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(3),
    marginBottom: spacing(1),
  },
  pad: { paddingHorizontal: spacing(4) },
  tiles: { flexDirection: 'row', gap: spacing(2.5), marginBottom: spacing(4) },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    marginTop: 6,
  },
  filter: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.cardAlt,
  },
  filterOn: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderWidth: 1,
  },
  filterText: { color: colors.gold, fontWeight: '700', fontSize: 13 },
  empty: {
    alignItems: 'center',
    paddingHorizontal: spacing(8),
    paddingVertical: spacing(10),
    gap: 12,
  },
  emptyBody: {
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 10,
  },
  emptyIcon: {
    backgroundColor: colors.accentSoft,
    borderRadius: 40,
    padding: 18,
    marginBottom: 8,
  },
  summary: { flexDirection: 'row', gap: spacing(3), alignItems: 'center' },
  dateBlock: {
    width: 54,
    minHeight: 58,
    borderRadius: 14,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { color: colors.text, fontSize: 22, fontWeight: '900' },
  dateMonth: { ...type.kicker, fontSize: 10, color: colors.accent },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing(2) },
  title: { color: colors.text, fontSize: 17, fontWeight: '800', flexShrink: 1 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3, fontWeight: '600' },
  exList: {
    color: colors.text,
    opacity: 0.8,
    fontSize: 13,
    marginTop: spacing(2),
  },
  exName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: spacing(2),
  },
  setRow: { flexDirection: 'row', paddingVertical: spacing(1.5) },
  setNum: { color: colors.muted, width: 28, fontWeight: '900' },
  setText: { color: colors.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  setTop: { color: colors.accent, fontWeight: '800' },
});
