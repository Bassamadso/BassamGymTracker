import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, type } from '../theme';
import { Workout } from '../types';
import { weeklyTotals } from '../utils';
import { Text } from './Text';
import { TrendChart } from './TrendChart';
import { Card } from './ui';

const metrics = {
  volume: 'home.volume',
  sets: 'home.sets',
  workouts: 'history.workouts',
} as const;

export function HistoryChart({ history }: { history: Workout[] }) {
  const { t, formatDateShort, formatKg, ltr } = useI18n();
  const weeks = weeklyTotals(history, Date.now());
  const [metric, setMetric] = useState<keyof typeof metrics>(
    weeks.some(w => w.volume > 0) ? 'volume' : 'sets',
  );
  return (
    <Card style={styles.card}>
      <View style={styles.tabs}>
        {(['volume', 'sets', 'workouts'] as const).map(key => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: metric === key }}
            style={[styles.tab, key === metric && styles.active]}
            onPress={() => setMetric(key)}
          >
            <Text style={[styles.label, key === metric && styles.highlight]}>
              {t(metrics[key])}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={type.kicker}>{t('history.trend')}</Text>
      <TrendChart
        bars
        metric={t(metrics[metric])}
        readings={weeks.map((week, i) => ({
          date: week.start,
          value: week[metric],
          display:
            metric === 'volume' ? formatKg(week.volume) : String(week[metric]),
          caption:
            i === weeks.length - 1
              ? t('home.thisWeek')
              : t('history.weekOf', { date: ltr(formatDateShort(week.start)) }),
        }))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    padding: 3,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    borderRadius: 10,
  },
  active: { backgroundColor: colors.card },
  label: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  highlight: { color: colors.accent, fontWeight: '800' },
});
