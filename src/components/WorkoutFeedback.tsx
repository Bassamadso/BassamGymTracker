import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { useI18n } from '../i18n';
import { colors } from '../theme';
import type { useWorkoutTimer } from '../useWorkoutTimer';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export type FeedbackEvent = 'logged' | 'record' | 'ready' | 'saved';
type Phase = FeedbackEvent | 'rest';

const icons: Record<Phase, IconName> = {
  logged: 'check',
  record: 'trophy',
  rest: 'time',
  ready: 'bolt',
  saved: 'streak',
};

export function WorkoutFeedback({
  event,
  timer: { logged, finished, lastSet, alert },
}: {
  event: Phase;
  timer: ReturnType<typeof useWorkoutTimer>;
}) {
  const { t } = useI18n();
  const scale = useRef(new Animated.Value(1)).current;
  const banner = event === 'ready' || event === 'saved';
  const record = event === 'record';
  const color = banner ? colors.onAccent : record ? colors.gold : colors.accent;
  const messages = {
    logged: finished
      ? t('timer.complete')
      : t(logged % 2 ? 'feedback.logged' : 'feedback.momentum'),
    record: t('feedback.record'),
    rest: finished
      ? t('timer.finalRest')
      : t(logged % 2 ? 'feedback.recover' : 'feedback.breathe'),
    ready:
      finished || lastSet || logged % 2 === 0 ? alert : t('feedback.ready'),
    saved: t('feedback.saved'),
  };

  useEffect(() => {
    let current = true;
    scale.setValue(1);
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!current || reduced || event === 'rest') return;
      scale.setValue(record ? 0.45 : 0.85);
      Animated.spring(scale, {
        toValue: 1,
        speed: 18,
        bounciness: record ? 16 : 6,
        useNativeDriver: true,
      }).start();
    });
    return () => {
      current = false;
      scale.stopAnimation();
    };
  }, [event, record, scale]);

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.row, banner && styles.banner, { transform: [{ scale }] }]}
    >
      <Icon name={icons[event]} color={color} size={record ? 23 : 18} />
      <Text style={[styles.message, { color }]}>{messages[event]}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 7,
  },
  banner: {
    backgroundColor: colors.accent,
    paddingBottom: 14,
    paddingTop: 14,
    marginVertical: 8,
    marginHorizontal: 14,
    borderRadius: 16,
  },
  message: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
});
