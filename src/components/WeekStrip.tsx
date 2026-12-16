import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import { Workout } from '../types';
import { startOfWeek } from '../utils';
import { Icon } from './Icon';
import { Text } from './Text';

/** Monday to Sunday, using local calendar dates across clock changes. */
export function WeekStrip({
  sessions,
  now,
}: {
  sessions: Workout[];
  now: number;
}) {
  const { t, dayInitials, formatDate } = useI18n();
  const weekStart = startOfWeek(now);
  const weekday = (ts: number) => (new Date(ts).getDay() + 6) % 7;
  const todayIdx = weekday(now);
  const trained = new Set(sessions.map(w => weekday(w.startedAt)));

  return (
    <View style={styles.row}>
      {dayInitials.map((d, i) => {
        const date = new Date(weekStart);
        date.setDate(date.getDate() + i);
        const on = trained.has(i);
        const today = i === todayIdx;
        return (
          <View
            key={i}
            style={styles.col}
            accessible
            accessibilityLabel={[
              formatDate(date.getTime()),
              today && t('set.today'),
              on && t('home.trained'),
            ]
              .filter(Boolean)
              .join(' · ')}
          >
            <Text style={[styles.day, today && styles.dayToday]}>{d}</Text>
            <View
              style={[
                styles.dot,
                on && styles.dotOn,
                today && !on && styles.dotToday,
              ]}
            >
              {on ? (
                <Icon name="check" color={colors.onAccent} size={19} />
              ) : (
                <Text
                  style={[styles.date, today && styles.dayToday]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {date.getDate()}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { alignItems: 'center', flex: 1, gap: spacing(1.5) },
  dot: {
    width: '90%',
    maxWidth: 34,
    aspectRatio: 1,
    borderRadius: 17,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: colors.accent },
  dotToday: { borderWidth: 2, borderColor: colors.accent },
  date: { color: colors.text, fontSize: 14, fontWeight: '700' },
  day: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  dayToday: { color: colors.accent },
});
