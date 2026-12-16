import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, type } from '../theme';
import { Workout } from '../types';
import {
  completedSets,
  startOfWeek,
  weeklyStreak,
  workoutVolume,
} from '../utils';
import { Text } from './Text';
import { Icon } from './Icon';
import { Card } from './ui';
import { WeekStrip } from './WeekStrip';

export function WeeklyProgress({
  history,
  goal,
  showTotals = true,
}: {
  history: Workout[];
  goal: number;
  showTotals?: boolean;
}) {
  const { t, formatKg, formatDuration, ltr } = useI18n();
  const now = Date.now();
  const week = startOfWeek(now);
  const sessions = history.filter(w => w.startedAt >= week);
  const count = sessions.length;
  const streak = weeklyStreak(history, now);
  return (
    <Card>
      <View style={styles.row}>
        <Text style={type.kicker}>{t('home.thisWeek')}</Text>
        {streak > 0 ? (
          <View style={styles.badge}>
            <Icon name="streak" size={16} color={colors.accent} />
            <Text style={styles.streak}>
              {t('home.streak', { count: streak })}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.count}>
        {goal
          ? t('home.goal', { progress: ltr(count + ' / ' + goal) })
          : t('count.session', { count })}
      </Text>
      <WeekStrip sessions={sessions} now={now} />
      {showTotals ? (
        <View style={styles.totals}>
          {[
            [
              t('home.volume'),
              formatKg(sessions.reduce((sum, w) => sum + workoutVolume(w), 0)),
            ],
            [
              t('home.sets'),
              String(sessions.reduce((sum, w) => sum + completedSets(w), 0)),
            ],
            [
              t('workout.time'),
              formatDuration(
                sessions.reduce(
                  (sum, w) => sum + (w.finishedAt ?? w.startedAt) - w.startedAt,
                  0,
                ),
              ),
            ],
          ].map(([label, value]) => (
            <View style={styles.item} key={label}>
              <Text style={styles.meta}>{label}</Text>
              <Text style={styles.value} adjustsFontSizeToFit numberOfLines={1}>
                {value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  streak: { fontWeight: '700', fontSize: 13, color: colors.accent },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  count: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '800',
    marginTop: 5,
    marginBottom: 15,
  },
  totals: {
    flexDirection: 'row',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 16,
    gap: 6,
  },
  item: { flex: 1 },
  meta: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
});
