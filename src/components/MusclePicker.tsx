import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Muscle } from '../exerciseCatalog';
import { MUSCLES } from '../exerciseData';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme';
import { MuscleMap } from './MuscleMap';
import { Text } from './Text';
import { Button } from './ui';

export function MusclePicker({
  initial,
  onPick,
  onClose,
}: {
  initial: Muscle | null;
  onPick: (muscle: Muscle) => void;
  onClose: () => void;
}) {
  const { t, targetName } = useI18n();
  const [selected, setSelected] = useState(initial);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <View style={styles.top}>
          <Text style={styles.title} accessibilityRole="header">
            {t('targets.choose')}
          </Text>
          <Button
            title={t('common.cancel')}
            variant="ghost"
            onPress={onClose}
          />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.help}>{t('targets.help')}</Text>
          <MuscleMap
            primary={selected ? [selected] : []}
            secondary={[]}
            onSelect={setSelected}
          />
          <View style={styles.chips}>
            {MUSCLES.map(m => (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityState={{ selected: m === selected }}
                style={[styles.chip, m === selected && styles.selected]}
                onPress={() => setSelected(m)}
              >
                <Text style={[styles.name, m === selected && styles.active]}>
                  {targetName(m)}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Button
          style={styles.apply}
          title={
            selected
              ? `${t('targets.show')} · ${targetName(selected)}`
              : t('targets.show')
          }
          disabled={!selected}
          onPress={() => selected && onPick(selected)}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing(4),
    paddingVertical: spacing(2),
  },
  title: { flex: 1, fontSize: 23, fontWeight: '800', color: colors.text },
  content: { paddingHorizontal: spacing(4), paddingBottom: spacing(3) },
  help: { fontSize: 14, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) },
  chip: {
    backgroundColor: colors.cardAlt,
    borderRadius: 22,
    paddingHorizontal: spacing(3.5),
    minHeight: 44,
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.accent },
  name: { color: colors.text, fontSize: 14, fontWeight: '600' },
  active: { color: colors.onAccent },
  apply: { margin: spacing(4) },
});
