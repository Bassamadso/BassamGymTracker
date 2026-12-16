import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, type } from '../theme';
import { Card } from './ui';
import { Text } from './Text';
import { dateKey } from '../utils';

export { dateKey };

export function HistoryCalendar({
  selected,
  onSelect,
  marked,
}: {
  selected: number;
  onSelect: (ts: number) => void;
  marked: Set<string>;
}) {
  const { t, monthShort, dayInitials, formatDate, isRTL } = useI18n();
  const date = new Date(selected);
  const year = date.getFullYear();
  const month = date.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const now = Date.now();
  const arrow = (step: number) => {
    const target = new Date(year, month + step, 1).getTime();
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(
          step < 0 ? 'history.prevMonth' : 'history.nextMonth',
        )}
        disabled={target > now}
        onPress={() => onSelect(target)}
        style={styles.arrow}
      >
        <Text style={[type.number, target > now && styles.dim]}>
          {step < 0 !== isRTL ? '‹' : '›'}
        </Text>
      </Pressable>
    );
  };
  return (
    <Card>
      <View style={styles.head}>
        {arrow(-1)}
        <Text style={type.section}>
          {monthShort(selected)} {year}
        </Text>
        {arrow(1)}
      </View>
      <View style={styles.grid}>
        {dayInitials.map((letter, i) => (
          <Text key={i} style={[styles.cell, styles.label]}>
            {letter}
          </Text>
        ))}
        {Array.from({ length: offset + days }, (_, i) => {
          const day = i - offset + 1;
          if (day < 1) return <View key={i} style={styles.cell} />;
          const ts = new Date(year, month, day).getTime();
          const active = day === date.getDate();
          const logged = marked.has(dateKey(ts));
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`${formatDate(ts)} ${year}`}
              accessibilityState={{ selected: active, disabled: ts > now }}
              disabled={ts > now}
              onPress={() => onSelect(ts)}
              style={[styles.cell, styles.day, active && styles.active]}
            >
              <Text
                style={[
                  styles.number,
                  ts > now && styles.dim,
                  active && styles.selected,
                ]}
              >
                {day}
              </Text>
              {logged && <View style={[styles.dot, active && styles.dark]} />}
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    height: 44,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell: { width: '14.2857%' },
  day: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  label: { color: colors.muted, textAlign: 'center', paddingVertical: 6 },
  number: { color: colors.text, fontWeight: '700' },
  dim: { color: colors.muted, opacity: 0.45 },
  active: { backgroundColor: colors.accent },
  selected: { color: colors.onAccent },
  dot: {
    position: 'absolute',
    bottom: 4,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  dark: { backgroundColor: colors.onAccent },
});
