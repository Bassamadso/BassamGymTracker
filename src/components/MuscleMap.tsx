import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import body from '../../assets/anatomy/body.json';
import type { Muscle } from '../exerciseCatalog';
import { muscleMapFor, MUSCLES, MuscleTargets } from '../exerciseData';
import { useI18n } from '../i18n';
import { colors, spacing, type } from '../theme';
import type { Exercise } from '../types';
import { Text } from './Text';

const primaryColor = colors.accent;
export const secondaryColor = '#6CC9FF';
const inactiveColor = '#51515C';

/** MuscleMap outlines by Melih Colpan. The MIT notice ships inside body.json. */
export function MuscleMap({
  primary,
  secondary,
  onSelect,
}: MuscleTargets & { onSelect?: (muscle: Muscle) => void }) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const maxWidth = Math.min(306, Math.max(210, height * 0.36));
  return (
    <View
      style={[styles.map, { maxWidth }]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.figures}>
        <Svg width="100%" height="100%" viewBox={body.viewBox}>
          <Path d={body.outline} fill="#393940" />
          <Path d={body.unassigned} fill={inactiveColor} />
          {MUSCLES.map(m => (
            <Path
              key={m}
              d={body.muscles[m]}
              onPress={onSelect ? () => onSelect(m) : undefined}
              fill={
                primary.includes(m)
                  ? primaryColor
                  : secondary.includes(m)
                  ? secondaryColor
                  : inactiveColor
              }
            />
          ))}
        </Svg>
      </View>
      <View style={styles.captions}>
        <Text style={[type.kicker, styles.caption]}>{t('targets.front')}</Text>
        <Text style={[type.kicker, styles.caption]}>{t('targets.back')}</Text>
      </View>
    </View>
  );
}

export function TargetRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.row} accessible>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function ExerciseMuscles({ exercise }: { exercise: Exercise }) {
  const { t, muscleName, targetList } = useI18n();
  const map = muscleMapFor(exercise);
  if (!map) return null;
  const { primary, secondary, groupOnly } = map;

  return (
    <View style={styles.panel}>
      <Text style={styles.heading} accessibilityRole="header">
        {t('targets.title')}
      </Text>
      <MuscleMap primary={primary} secondary={secondary} />
      <View style={styles.legend}>
        <TargetRow
          label={t(groupOnly ? 'targets.group' : 'targets.primary')}
          value={groupOnly ? muscleName(exercise.muscle) : targetList(primary)}
          color={primaryColor}
        />
        {secondary.length > 0 ? (
          <TargetRow
            label={t('targets.secondary')}
            value={targetList(secondary)}
            color={secondaryColor}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.card,
    padding: spacing(4),
    borderRadius: 20,
    marginBottom: spacing(3),
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  heading: { color: colors.text, fontSize: 18, fontWeight: '800' },
  map: {
    alignSelf: 'center',
    width: '100%',
    marginVertical: spacing(4),
  },
  figures: { width: '100%', aspectRatio: 1445 / 1280 },
  // The two figures share fixed SVG coordinates in both languages.
  captions: { flexDirection: 'row', direction: 'ltr', marginTop: spacing(1) },
  caption: { flex: 1, textAlign: 'center' },
  legend: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing(3.5),
    gap: spacing(3),
  },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: spacing(2) },
  dot: { width: 9, height: 9, borderRadius: 5 },
  label: { fontWeight: '700', fontSize: 14, width: '30%' },
  value: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
    fontWeight: '600',
  },
});
