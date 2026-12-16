import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import { formatTimer } from '../utils';
import { Text } from './Text';

/** Dedicated countdown shown between sets. Vibrates when time is up. */
export function RestTimer({
  endsAt,
  total,
  onChange,
  onDone,
}: {
  endsAt: number;
  total: number;
  onChange: (endsAt: number) => void;
  onDone: () => void;
}) {
  const { t, ltr } = useI18n();
  const [now, setNow] = useState(Date.now());
  const left = endsAt - now;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left <= 0) {
      // Don't buzz for a timer that ran out long ago (e.g. app was closed)
      if (left > -5000) Vibration.vibrate([0, 250, 120, 250]);
      onDone();
    }
  }, [left, onDone]);

  const progress = Math.max(0, Math.min(1, left / (total * 1000)));

  return (
    <View style={styles.wrap}>
      <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('rest.less')}
          style={styles.adj}
          onPress={() => onChange(endsAt - 15000)}
        >
          <Text style={styles.adjText}>{ltr('−15')}</Text>
        </Pressable>
        <View style={styles.center}>
          <Text style={styles.label}>{t('rest.label')}</Text>
          <Text style={styles.time}>{formatTimer(left + 999)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('rest.more')}
          style={styles.adj}
          onPress={() => onChange(endsAt + 15000)}
        >
          <Text style={styles.adjText}>{ltr('+15')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.skip}
          onPress={onDone}
        >
          <Text style={styles.skipText}>{t('rest.skip')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing(3.5),
    marginVertical: spacing(2),
    backgroundColor: colors.cardAlt,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.accentSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing(2),
    gap: spacing(2),
  },
  center: { flex: 1, alignItems: 'center' },
  label: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  time: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  adj: {
    backgroundColor: colors.card,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing(3),
  },
  adjText: { color: colors.text, fontWeight: '800' },
  skip: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing(3.5),
  },
  skipText: { color: colors.onAccent, fontWeight: '900' },
});
